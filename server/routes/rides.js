/**
 * Rides Routes
 * Handles ride requests, management, and real-time updates
 */

const express = require('express');
const Ride = require('../models/Ride');
const User = require('../models/User');
const RideType = require('../models/RideType');
const {auth} = require('../middleware/auth');
const { validateRideRequest } = require('../utils/validation');
const { calculateDistance, calculateFare } = require('../utils/pricingUtils');

const router = express.Router();

/**
 * @route   POST /api/rides/request
 * @desc    Create a new ride request
 * @access  Private (Riders only)
 */
router.post('/request', auth, async (req, res) => {
  try {
    // Check if user is a rider
    if (req.user.role !== 'rider') {
      return res.status(403).json({
        status: 'error',
        message: 'Only riders can request rides'
      });
    }

    // Normalize coords and rideType before validation
    const normalizeCoords = (loc) => {
      if (!loc || !loc.coordinates) return loc;
      const c = loc.coordinates;
      const latitude = typeof c.latitude === 'number' ? c.latitude : c.lat;
      const longitude = typeof c.longitude === 'number' ? c.longitude : c.lng;
      return { ...loc, coordinates: { latitude, longitude } };
    };
    if (req.body) {
      req.body.pickupLocation = normalizeCoords(req.body.pickupLocation);
      req.body.destination = normalizeCoords(req.body.destination);
      if (!req.body.rideType && req.body.rideTypeId) req.body.rideType = req.body.rideTypeId;
    }

    // Validate input
    const { error } = validateRideRequest(req.body);
    if (error) {
      return res.status(400).json({
        status: 'error',
        message: error.details[0].message
      });
    }

    const { pickupLocation, destination, notes } = req.body;
    const rideType = req.body.rideType || req.body.rideTypeId;

    // Verify ride type exists (by id or by name)
    let rideTypeDoc = null;
    try {
      rideTypeDoc = await RideType.findById(rideType);
    } catch (e) {
      // ignore cast error
    }
    if (!rideTypeDoc) {
      rideTypeDoc = await RideType.findOne({ name: new RegExp(`^${rideType}$`, 'i') });
    }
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
    console.error('Create ride request error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/rides/available
 * @desc    Get available ride requests for drivers
 * @access  Private (Drivers only)
 */
router.get('/available', auth, async (req, res) => {
  try {
    // Check if user is a driver
    if (req.user.role !== 'driver') {
      return res.status(403).json({
        status: 'error',
        message: 'Only drivers can view available rides'
      });
    }

    // Get available rides
    const rides = await Ride.find({ status: 'requested' })
      .populate('rider', 'firstName lastName phone')
      .populate('rideType', 'name basePrice pricePerKm')
      .sort({ requestedAt: -1 })
      .limit(20);

    res.status(200).json({
      status: 'success',
      data: {
        rides: rides.map(ride => ({
          _id: ride._id,
          pickupLocation: ride.pickupLocation,
          destination: ride.destination,
          estimatedFare: ride.estimatedFare,
          distance: ride.distance,
          requestedAt: ride.requestedAt,
          rider: ride.rider,
          rideType: ride.rideType.name,
          timeSinceRequest: ride.timeSinceRequest
        }))
      }
    });

  } catch (error) {
    console.error('Get available rides error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   POST /api/rides/:rideId/accept
 * @desc    Accept a ride request
 * @access  Private (Drivers only)
 */
router.post('/:rideId/accept', auth, async (req, res) => {
  try {
    // Check if user is a driver
    if (req.user.role !== 'driver') {
      return res.status(403).json({
        status: 'error',
        message: 'Only drivers can accept rides'
      });
    }

    const { rideId } = req.params;
    const { notes } = req.body;

    // Find the ride
    const ride = await Ride.findById(rideId)
      .populate('rider', 'firstName lastName phone')
      .populate('rideType', 'name');

    if (!ride) {
      return res.status(404).json({
        status: 'error',
        message: 'Ride not found'
      });
    }

    // Check if ride is still available
    if (ride.status !== 'requested') {
      return res.status(400).json({
        status: 'error',
        message: 'Ride is no longer available'
      });
    }

    // Check if driver is available
    const driver = await User.findById(req.user.userId);
    if (!driver.driverInfo.isAvailable) {
      return res.status(400).json({
        status: 'error',
        message: 'You must be available to accept rides'
      });
    }

    // Accept the ride
    await ride.acceptRide(req.user.userId, notes);

    // Update driver availability
    driver.driverInfo.isAvailable = false;
    await driver.save();

    // Emit real-time updates
    const io = req.app.get('io');
    io.emit('ride_accepted', {
      rideId: ride._id,
      driverId: req.user.userId,
      riderId: ride.rider._id
    });

    // Notify the specific rider
    io.to(`user_${ride.rider._id}`).emit('ride_accepted_by_driver', {
      rideId: ride._id,
      driverId: req.user.userId,
      driver: {
        _id: driver._id,
        firstName: driver.firstName,
        lastName: driver.lastName,
        phone: driver.phone,
        rating: driver.driverInfo.rating
      }
    });

    res.status(200).json({
      status: 'success',
      message: 'Ride accepted successfully',
      data: {
        ride: {
          _id: ride._id,
          status: ride.status,
          acceptedAt: ride.acceptedAt,
          rider: ride.rider
        }
      }
    });

  } catch (error) {
    console.error('Accept ride error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   POST /api/rides/:rideId/start
 * @desc    Start a ride
 * @access  Private (Drivers only)
 */
router.post('/:rideId/start', auth, async (req, res) => {
  try {
    const { rideId } = req.params;

    const ride = await Ride.findById(rideId);
    if (!ride) {
      return res.status(404).json({
        status: 'error',
        message: 'Ride not found'
      });
    }

    // Check if driver owns this ride
    if (ride.driver.toString() !== req.user.userId) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only start your own rides'
      });
    }

    // Check if ride is in correct status
    if (ride.status !== 'accepted') {
      return res.status(400).json({
        status: 'error',
        message: 'Ride must be accepted before starting'
      });
    }

    // Start the ride
    await ride.startRide();

    // Emit real-time update
    const io = req.app.get('io');
    io.emit('ride_started', {
      rideId: ride._id,
      startedAt: ride.startedAt
    });

    // Notify the rider
    io.to(`user_${ride.rider}`).emit('ride_started_by_driver', {
      rideId: ride._id,
      startedAt: ride.startedAt
    });

    res.status(200).json({
      status: 'success',
      message: 'Ride started successfully',
      data: {
        ride: {
          _id: ride._id,
          status: ride.status,
          startedAt: ride.startedAt
        }
      }
    });

  } catch (error) {
    console.error('Start ride error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   POST /api/rides/:rideId/complete
 * @desc    Complete a ride
 * @access  Private (Drivers only)
 */
router.post('/:rideId/complete', auth, async (req, res) => {
  try {
    const { rideId } = req.params;
    const { actualFare } = req.body;

    const ride = await Ride.findById(rideId);
    if (!ride) {
      return res.status(404).json({
        status: 'error',
        message: 'Ride not found'
      });
    }

    // Check if driver owns this ride
    if (ride.driver.toString() !== req.user.userId) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only complete your own rides'
      });
    }

    // Check if ride is in progress
    if (ride.status !== 'in_progress') {
      return res.status(400).json({
        status: 'error',
        message: 'Ride must be in progress to complete'
      });
    }

    // Complete the ride
    await ride.completeRide(actualFare);

    // Update driver stats
    const driver = await User.findById(req.user.userId);
    driver.driverInfo.totalRides += 1;
    driver.driverInfo.isAvailable = true;
    await driver.save();

    // Emit real-time update
    const io = req.app.get('io');
    io.emit('ride_completed', {
      rideId: ride._id,
      completedAt: ride.completedAt,
      actualFare: ride.actualFare
    });

    // Notify the rider
    io.to(`user_${ride.rider}`).emit('ride_completed_by_driver', {
      rideId: ride._id,
      completedAt: ride.completedAt,
      actualFare: ride.actualFare
    });

    res.status(200).json({
      status: 'success',
      message: 'Ride completed successfully',
      data: {
        ride: {
          _id: ride._id,
          status: ride.status,
          completedAt: ride.completedAt,
          actualFare: ride.actualFare
        }
      }
    });

  } catch (error) {
    console.error('Complete ride error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   POST /api/rides/:rideId/cancel
 * @desc    Cancel a ride
 * @access  Private (Riders and Drivers)
 */
router.post('/:rideId/cancel', auth, async (req, res) => {
  try {
    const { rideId } = req.params;
    const { reason } = req.body;

    const ride = await Ride.findById(rideId);
    if (!ride) {
      return res.status(404).json({
        status: 'error',
        message: 'Ride not found'
      });
    }

    // Check if user is authorized to cancel
    const isRider = ride.rider.toString() === req.user.userId;
    const isDriver = ride.driver && ride.driver.toString() === req.user.userId;

    if (!isRider && !isDriver) {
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

    // If driver cancelled, make them available again
    if (isDriver) {
      const driver = await User.findById(req.user.userId);
      driver.driverInfo.isAvailable = true;
      await driver.save();
    }

    // Emit real-time update
    const io = req.app.get('io');
    io.emit('ride_cancelled', {
      rideId: ride._id,
      cancelledAt: ride.cancelledAt,
      cancelledBy: req.user.role
    });

    // Notify the other party
    const notifyUserId = isRider ? ride.driver : ride.rider;
    if (notifyUserId) {
      io.to(`user_${notifyUserId}`).emit('ride_cancelled_by_user', {
        rideId: ride._id,
        cancelledBy: req.user.role,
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
 * @route   GET /api/rides/my-rides
 * @desc    Get user's ride history
 * @access  Private
 */
router.get('/my-rides', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const skip = (page - 1) * limit;

    // Build query
    const query = {};
    if (req.user.role === 'rider') {
      query.rider = req.user.userId;
    } else {
      query.driver = req.user.userId;
    }

    if (status) {
      query.status = status;
    }

    // Get rides
    const rides = await Ride.find(query)
      .populate(req.user.role === 'rider' ? 'driver' : 'rider', 'firstName lastName phone')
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
          rideType: ride.rideType.name,
          [req.user.role === 'rider' ? 'driver' : 'rider']: ride[req.user.role === 'rider' ? 'driver' : 'rider'],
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
    console.error('Get my rides error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/rides/:rideId
 * @desc    Get specific ride details
 * @access  Private
 */
router.get('/:rideId', auth, async (req, res) => {
  try {
    const { rideId } = req.params;

    const ride = await Ride.findById(rideId)
      .populate('rider', 'firstName lastName phone')
      .populate('driver', 'firstName lastName phone driverInfo')
      .populate('rideType', 'name basePrice pricePerKm');

    if (!ride) {
      return res.status(404).json({
        status: 'error',
        message: 'Ride not found'
      });
    }

    // Check if user is authorized to view this ride
    const isRider = ride.rider._id.toString() === req.user.userId;
    const isDriver = ride.driver && ride.driver._id.toString() === req.user.userId;

    if (!isRider && !isDriver && req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'error',
        message: 'You are not authorized to view this ride'
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        ride: {
          _id: ride._id,
          pickupLocation: ride.pickupLocation,
          destination: ride.destination,
          estimatedFare: ride.estimatedFare,
          actualFare: ride.actualFare,
          distance: ride.distance,
          duration: ride.duration,
          status: ride.status,
          requestedAt: ride.requestedAt,
          acceptedAt: ride.acceptedAt,
          startedAt: ride.startedAt,
          completedAt: ride.completedAt,
          rideType: ride.rideType,
          rider: ride.rider,
          driver: ride.driver,
          notes: ride.notes,
          riderRating: ride.riderRating,
          driverRating: ride.driverRating,
          riderReview: ride.riderReview,
          driverReview: ride.driverReview
        }
      }
    });

  } catch (error) {
    console.error('Get ride details error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   POST /api/rides/:rideId/rate
 * @desc    Rate a completed ride
 * @access  Private
 */
router.post('/:rideId/rate', auth, async (req, res) => {
  try {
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

    // Check if ride is completed
    if (ride.status !== 'completed') {
      return res.status(400).json({
        status: 'error',
        message: 'You can only rate completed rides'
      });
    }

    // Check if user is authorized to rate
    const isRider = ride.rider.toString() === req.user.userId;
    const isDriver = ride.driver && ride.driver.toString() === req.user.userId;

    if (!isRider && !isDriver) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only rate your own rides'
      });
    }

    // Update rating
    if (isRider) {
      ride.driverRating = rating;
      ride.driverReview = review;
    } else {
      ride.riderRating = rating;
      ride.riderReview = review;
    }

    await ride.save();

    // Update user rating if driver was rated
    if (isRider && ride.driver) {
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