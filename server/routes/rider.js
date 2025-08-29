/**
 * Rider Routes
 * Handles rider-specific functionality and management
 */

const express = require('express');
const User = require('../models/User');
const Ride = require('../models/Ride');
const RideType = require('../models/RideType');
const {auth} = require('../middleware/auth');
const { validateRideRequest } = require('../utils/validation');
const { calculateDistance, calculateFare, getFareEstimates } = require('../utils/pricingUtils');

const router = express.Router();

/**
 * @route   GET /api/rider/ride-types
 * @desc    Get available ride types
 * @access  Private (Riders only)
 */
router.get('/ride-types', auth, async (req, res) => {
  try {
    // Check if user is a rider
    if (req.user.role !== 'rider') {
      return res.status(403).json({
        status: 'error',
        message: 'Only riders can access ride types'
      });
    }

    const rideTypes = await RideType.find({ isActive: true })
      .select('name description basePrice pricePerKm capacity icon')
      .sort({ basePrice: 1 });

    res.status(200).json({
      status: 'success',
      data: {
        rideTypes
      }
    });

  } catch (error) {
    console.error('Get ride types error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   POST /api/rider/estimate-fare
 * @desc    Estimate fare for a ride
 * @access  Private (Riders only)
 */
router.post('/estimate-fare', auth, async (req, res) => {
  try {
    // Check if user is a rider
    if (req.user.role !== 'rider') {
      return res.status(403).json({
        status: 'error',
        message: 'Only riders can estimate fares'
      });
    }

    const { pickupLocation, destination } = req.body;

    // Validate locations
    if (!pickupLocation || !destination) {
      return res.status(400).json({
        status: 'error',
        message: 'Pickup and destination locations are required'
      });
    }

    if (!pickupLocation.coordinates || !destination.coordinates) {
      return res.status(400).json({
        status: 'error',
        message: 'Valid coordinates are required for both locations'
      });
    }

    // Calculate distance
    const distance = calculateDistance(
      pickupLocation.coordinates.latitude,
      pickupLocation.coordinates.longitude,
      destination.coordinates.latitude,
      destination.coordinates.longitude
    );

    // Get all active ride types
    const rideTypes = await RideType.find({ isActive: true });

    // Get fare estimates for all ride types
    const fareEstimates = getFareEstimates(rideTypes, distance);

    res.status(200).json({
      status: 'success',
      data: {
        distance: Math.round(distance * 10) / 10,
        fareEstimates,
        estimatedTime: fareEstimates[0]?.estimatedTime || 0
      }
    });

  } catch (error) {
    console.error('Estimate fare error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   POST /api/rider/request-ride
 * @desc    Request a new ride
 * @access  Private (Riders only)
 */
router.post('/request-ride', auth, async (req, res) => {
  try {
    // Check if user is a rider
    if (req.user.role !== 'rider') {
      return res.status(403).json({
        status: 'error',
        message: 'Only riders can request rides'
      });
    }

    // Validate input
    const { error } = validateRideRequest(req.body);
    if (error) {
      return res.status(400).json({
        status: 'error',
        message: error.details[0].message
      });
    }

    const { pickupLocation, destination, rideType, notes } = req.body;

    // Verify ride type exists
    const rideTypeDoc = await RideType.findById(rideType);
    if (!rideTypeDoc) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid ride type'
      });
    }

    // Calculate distance and fare
    const distance = calculateDistance(
      pickupLocation.coordinates.latitude,
      pickupLocation.coordinates.longitude,
      destination.coordinates.latitude,
      destination.coordinates.longitude
    );

    const estimatedFare = calculateFare(distance, rideTypeDoc.basePrice, rideTypeDoc.pricePerKm);

    // Create ride request
    const ride = new Ride({
      rider: req.user.userId,
      pickupLocation,
      destination,
      rideType,
      estimatedFare,
      distance,
      notes
    });

    await ride.save();

    // Populate rider information
    await ride.populate('rider', 'firstName lastName phone');
    await ride.populate('rideType', 'name');

    // Emit real-time update to drivers
    const io = req.app.get('io');
    io.emit('new_ride_request', {
      rideId: ride._id,
      pickupLocation: ride.pickupLocation,
      destination: ride.destination,
      estimatedFare: ride.estimatedFare,
      distance: ride.distance,
      rider: ride.rider,
      rideType: rideTypeDoc.name,
      requestedAt: ride.requestedAt
    });

    res.status(201).json({
      status: 'success',
      message: 'Ride request created successfully',
      data: {
        ride: {
          _id: ride._id,
          pickupLocation: ride.pickupLocation,
          destination: ride.destination,
          estimatedFare: ride.estimatedFare,
          distance: ride.distance,
          status: ride.status,
          requestedAt: ride.requestedAt,
          rideType: rideTypeDoc.name
        }
      }
    });

  } catch (error) {
    console.error('Request ride error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/rider/current-ride
 * @desc    Get rider's current active ride
 * @access  Private (Riders only)
 */
router.get('/current-ride', auth, async (req, res) => {
  try {
    // Check if user is a rider
    if (req.user.role !== 'rider') {
      return res.status(403).json({
        status: 'error',
        message: 'Only riders can access current ride'
      });
    }

    const riderId = req.user.userId;

    // Find current active ride
    const currentRide = await Ride.findOne({
      rider: riderId,
      status: { $in: ['requested', 'accepted', 'in_progress'] }
    })
    .populate('driver', 'firstName lastName phone driverInfo')
    .populate('rideType', 'name')
    .sort({ createdAt: -1 });

    if (!currentRide) {
      return res.status(200).json({
        status: 'success',
        data: {
          currentRide: null
        }
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        currentRide: {
          _id: currentRide._id,
          pickupLocation: currentRide.pickupLocation,
          destination: currentRide.destination,
          estimatedFare: currentRide.estimatedFare,
          distance: currentRide.distance,
          status: currentRide.status,
          requestedAt: currentRide.requestedAt,
          acceptedAt: currentRide.acceptedAt,
          startedAt: currentRide.startedAt,
          driver: currentRide.driver,
          rideType: currentRide.rideType.name,
          notes: currentRide.notes
        }
      }
    });

  } catch (error) {
    console.error('Get current ride error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/rider/ride-history
 * @desc    Get rider's ride history
 * @access  Private (Riders only)
 */
router.get('/ride-history', auth, async (req, res) => {
  try {
    // Check if user is a rider
    if (req.user.role !== 'rider') {
      return res.status(403).json({
        status: 'error',
        message: 'Only riders can access ride history'
      });
    }

    const { page = 1, limit = 10, status } = req.query;
    const skip = (page - 1) * limit;
    const riderId = req.user.userId;

    // Build query
    const query = { rider: riderId };
    if (status) {
      query.status = status;
    }

    // Get rides
    const rides = await Ride.find(query)
      .populate('driver', 'firstName lastName phone driverInfo')
      .populate('rideType', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count
    const total = await Ride.countDocuments(query);

    res.status(200).json({
      status: 'success',
      data: {
        rides: rides.map(ride => ({
          _id: ride._id,
          pickupLocation: ride.pickupLocation,
          destination: ride.destination,
          estimatedFare: ride.estimatedFare,
          actualFare: ride.actualFare,
          distance: ride.distance,
          status: ride.status,
          requestedAt: ride.requestedAt,
          acceptedAt: ride.acceptedAt,
          startedAt: ride.startedAt,
          completedAt: ride.completedAt,
          driver: ride.driver,
          rideType: ride.rideType.name,
          riderRating: ride.riderRating,
          driverRating: ride.driverRating
        })),
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / limit),
          totalRides: total,
          hasNextPage: page * limit < total,
          hasPrevPage: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Get ride history error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/rider/profile
 * @desc    Get rider profile and statistics
 * @access  Private (Riders only)
 */
router.get('/profile', auth, async (req, res) => {
  try {
    // Check if user is a rider
    if (req.user.role !== 'rider') {
      return res.status(403).json({
        status: 'error',
        message: 'Only riders can access rider profile'
      });
    }

    const rider = await User.findById(req.user.userId)
      .select('-password');

    if (!rider) {
      return res.status(404).json({
        status: 'error',
        message: 'Rider not found'
      });
    }

    // Get rider statistics
    const totalRides = await Ride.countDocuments({ 
      rider: rider._id, 
      status: 'completed' 
    });

    const totalSpent = await Ride.aggregate([
      { $match: { rider: rider._id, status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$actualFare' } } }
    ]);

    const averageRating = await Ride.aggregate([
      { $match: { rider: rider._id, riderRating: { $exists: true, $ne: null } } },
      { $group: { _id: null, average: { $avg: '$riderRating' } } }
    ]);

    // Get recent rides
    const recentRides = await Ride.find({ rider: rider._id })
      .populate('driver', 'firstName lastName')
      .populate('rideType', 'name')
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      status: 'success',
      data: {
        rider: {
          _id: rider._id,
          firstName: rider.firstName,
          lastName: rider.lastName,
          email: rider.email,
          phone: rider.phone,
          profileImage: rider.profileImage,
          address: rider.address
        },
        statistics: {
          totalRides,
          totalSpent: totalSpent[0]?.total || 0,
          averageRating: Math.round((averageRating[0]?.average || 0) * 10) / 10
        },
        recentRides: recentRides.map(ride => ({
          _id: ride._id,
          pickupLocation: ride.pickupLocation,
          destination: ride.destination,
          status: ride.status,
          actualFare: ride.actualFare,
          completedAt: ride.completedAt,
          driver: ride.driver,
          rideType: ride.rideType.name
        }))
      }
    });

  } catch (error) {
    console.error('Get rider profile error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   PUT /api/rider/profile
 * @desc    Update rider profile information
 * @access  Private (Riders only)
 */
router.put('/profile', auth, async (req, res) => {
  try {
    // Check if user is a rider
    if (req.user.role !== 'rider') {
      return res.status(403).json({
        status: 'error',
        message: 'Only riders can update rider profile'
      });
    }

    const {
      firstName,
      lastName,
      phone,
      address
    } = req.body;

    // Build update object
    const updateData = {};
    if (firstName) updateData.firstName = firstName;
    if (lastName) updateData.lastName = lastName;
    if (phone) updateData.phone = phone;
    if (address) updateData.address = address;

    const rider = await User.findByIdAndUpdate(
      req.user.userId,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    if (!rider) {
      return res.status(404).json({
        status: 'error',
        message: 'Rider not found'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Profile updated successfully',
      data: {
        rider: {
          _id: rider._id,
          firstName: rider.firstName,
          lastName: rider.lastName,
          email: rider.email,
          phone: rider.phone,
          address: rider.address
        }
      }
    });

  } catch (error) {
    console.error('Update rider profile error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   POST /api/rider/:rideId/cancel
 * @desc    Cancel a ride request
 * @access  Private (Riders only)
 */
router.post('/:rideId/cancel', auth, async (req, res) => {
  try {
    // Check if user is a rider
    if (req.user.role !== 'rider') {
      return res.status(403).json({
        status: 'error',
        message: 'Only riders can cancel rides'
      });
    }

    const { rideId } = req.params;
    const { reason } = req.body;

    const ride = await Ride.findById(rideId);
    if (!ride) {
      return res.status(404).json({
        status: 'error',
        message: 'Ride not found'
      });
    }

    // Check if user owns this ride
    if (ride.rider.toString() !== req.user.userId) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only cancel your own rides'
      });
    }

    // Check if ride can be cancelled
    if (ride.status === 'completed' || ride.status === 'cancelled') {
      return res.status(400).json({
        status: 'error',
        message: 'Ride cannot be cancelled in its current status'
      });
    }

    // Cancel the ride
    await ride.cancelRide(reason);

    // Emit real-time update
    const io = req.app.get('io');
    io.emit('ride_cancelled', {
      rideId: ride._id,
      cancelledAt: ride.cancelledAt,
      cancelledBy: 'rider'
    });

    // Notify driver if ride was accepted
    if (ride.driver) {
      io.to(`user_${ride.driver}`).emit('ride_cancelled_by_user', {
        rideId: ride._id,
        cancelledBy: 'rider',
        reason: ride.cancellationReason
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Ride cancelled successfully',
      data: {
        ride: {
          _id: ride._id,
          status: ride.status,
          cancelledAt: ride.cancelledAt,
          cancellationReason: ride.cancellationReason
        }
      }
    });

  } catch (error) {
    console.error('Cancel ride error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   POST /api/rider/:rideId/rate
 * @desc    Rate a completed ride
 * @access  Private (Riders only)
 */
router.post('/:rideId/rate', auth, async (req, res) => {
  try {
    // Check if user is a rider
    if (req.user.role !== 'rider') {
      return res.status(403).json({
        status: 'error',
        message: 'Only riders can rate rides'
      });
    }

    const { rideId } = req.params;
    const { rating, review } = req.body;

    // Validate rating
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        status: 'error',
        message: 'Rating must be between 1 and 5'
      });
    }

    const ride = await Ride.findById(rideId);
    if (!ride) {
      return res.status(404).json({
        status: 'error',
        message: 'Ride not found'
      });
    }

    // Check if user owns this ride
    if (ride.rider.toString() !== req.user.userId) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only rate your own rides'
      });
    }

    // Check if ride is completed
    if (ride.status !== 'completed') {
      return res.status(400).json({
        status: 'error',
        message: 'You can only rate completed rides'
      });
    }

    // Update rating
    ride.driverRating = rating;
    ride.driverReview = review;
    await ride.save();

    // Update driver's average rating
    if (ride.driver) {
      const driverRides = await Ride.find({
        driver: ride.driver,
        driverRating: { $exists: true, $ne: null }
      });

      const averageRating = driverRides.reduce((sum, r) => sum + r.driverRating, 0) / driverRides.length;

      await User.findByIdAndUpdate(ride.driver, {
        'driverInfo.rating': Math.round(averageRating * 10) / 10
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Rating submitted successfully',
      data: {
        rating,
        review
      }
    });

  } catch (error) {
    console.error('Rate ride error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

module.exports = router;
