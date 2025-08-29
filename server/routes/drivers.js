/**
 * Driver Routes
 * Handles driver-specific functionality and management
 */

const express = require('express');
const User = require('../models/User');
const Ride = require('../models/Ride');
const {auth} = require('../middleware/auth');
const { validateDriverAvailability } = require('../utils/validation');

const router = express.Router();

/**
 * @route   PUT /api/drivers/availability
 * @desc    Update driver availability status
 * @access  Private (Drivers only)
 */
router.put('/availability', auth, async (req, res) => {
  try {
    // Check if user is a driver
    if (req.user.role !== 'driver') {
      return res.status(403).json({
        status: 'error',
        message: 'Only drivers can update availability'
      });
    }

    // Validate input
    const { error } = validateDriverAvailability(req.body);
    if (error) {
      return res.status(400).json({
        status: 'error',
        message: error.details[0].message
      });
    }

    const { isAvailable, currentLocation } = req.body;

    // Update driver availability
    const updateData = {
      'driverInfo.isAvailable': isAvailable
    };

    // Update location if provided
    if (currentLocation) {
      updateData['driverInfo.currentLocation'] = currentLocation;
    }

    const driver = await User.findByIdAndUpdate(
      req.user.userId,
      updateData,
      { new: true }
    ).select('-password');

    if (!driver) {
      return res.status(404).json({
        status: 'error',
        message: 'Driver not found'
      });
    }

    // Emit real-time update
    const io = req.app.get('io');
    io.emit('driver_availability_update', {
      driverId: driver._id,
      isAvailable: driver.driverInfo.isAvailable,
      currentLocation: driver.driverInfo.currentLocation
    });

    res.status(200).json({
      status: 'success',
      message: `Driver is now ${isAvailable ? 'available' : 'unavailable'}`,
      data: {
        driver: {
          _id: driver._id,
          firstName: driver.firstName,
          lastName: driver.lastName,
          isAvailable: driver.driverInfo.isAvailable,
          currentLocation: driver.driverInfo.currentLocation,
          rating: driver.driverInfo.rating,
          totalRides: driver.driverInfo.totalRides
        }
      }
    });

  } catch (error) {
    console.error('Update availability error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   PUT /api/drivers/location
 * @desc    Update driver's current location
 * @access  Private (Drivers only)
 */
router.put('/location', auth, async (req, res) => {
  try {
    // Check if user is a driver
    if (req.user.role !== 'driver') {
      return res.status(403).json({
        status: 'error',
        message: 'Only drivers can update location'
      });
    }

    const { latitude, longitude, address } = req.body;

    // Validate coordinates
    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      return res.status(400).json({
        status: 'error',
        message: 'Valid latitude and longitude are required'
      });
    }

    if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid coordinates'
      });
    }

    // Update driver location
    const driver = await User.findByIdAndUpdate(
      req.user.userId,
      {
        'driverInfo.currentLocation': {
          latitude,
          longitude,
          address: address || ''
        }
      },
      { new: true }
    ).select('-password');

    if (!driver) {
      return res.status(404).json({
        status: 'error',
        message: 'Driver not found'
      });
    }

    // Emit real-time location update
    const io = req.app.get('io');
    io.emit('driver_location_updated', {
      driverId: driver._id,
      location: driver.driverInfo.currentLocation
    });

    res.status(200).json({
      status: 'success',
      message: 'Location updated successfully',
      data: {
        location: driver.driverInfo.currentLocation
      }
    });

  } catch (error) {
    console.error('Update location error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/drivers/profile
 * @desc    Get driver profile and statistics
 * @access  Private (Drivers only)
 */
router.get('/profile', auth, async (req, res) => {
  try {
    // Check if user is a driver
    if (req.user.role !== 'driver') {
      return res.status(403).json({
        status: 'error',
        message: 'Only drivers can access driver profile'
      });
    }

    const driver = await User.findById(req.user.userId)
      .select('-password')
      .populate('vehicleInfo');

    if (!driver) {
      return res.status(404).json({
        status: 'error',
        message: 'Driver not found'
      });
    }

    // Get driver statistics
    const totalRides = await Ride.countDocuments({ 
      driver: driver._id, 
      status: 'completed' 
    });

    const totalEarnings = await Ride.aggregate([
      { $match: { driver: driver._id, status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$actualFare' } } }
    ]);

    const averageRating = await Ride.aggregate([
      { $match: { driver: driver._id, driverRating: { $exists: true, $ne: null } } },
      { $group: { _id: null, average: { $avg: '$driverRating' } } }
    ]);

    // Get recent rides
    const recentRides = await Ride.find({ driver: driver._id })
      .populate('rider', 'firstName lastName')
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      status: 'success',
      data: {
        driver: {
          _id: driver._id,
          firstName: driver.firstName,
          lastName: driver.lastName,
          email: driver.email,
          phone: driver.phone,
          profileImage: driver.profileImage,
          driverInfo: driver.driverInfo,
          address: driver.address
        },
        statistics: {
          totalRides,
          totalEarnings: totalEarnings[0]?.total || 0,
          averageRating: Math.round((averageRating[0]?.average || 0) * 10) / 10,
          isAvailable: driver.driverInfo.isAvailable
        },
        recentRides: recentRides.map(ride => ({
          _id: ride._id,
          pickupLocation: ride.pickupLocation,
          destination: ride.destination,
          status: ride.status,
          actualFare: ride.actualFare,
          completedAt: ride.completedAt,
          rider: ride.rider
        }))
      }
    });

  } catch (error) {
    console.error('Get driver profile error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   PUT /api/drivers/profile
 * @desc    Update driver profile information
 * @access  Private (Drivers only)
 */
router.put('/profile', auth, async (req, res) => {
  try {
    // Check if user is a driver
    if (req.user.role !== 'driver') {
      return res.status(403).json({
        status: 'error',
        message: 'Only drivers can update driver profile'
      });
    }

    const {
      firstName,
      lastName,
      phone,
      address,
      driverInfo
    } = req.body;

    // Build update object
    const updateData = {};
    if (firstName) updateData.firstName = firstName;
    if (lastName) updateData.lastName = lastName;
    if (phone) updateData.phone = phone;
    if (address) updateData.address = address;
    if (driverInfo) {
      if (driverInfo.licenseNumber) updateData['driverInfo.licenseNumber'] = driverInfo.licenseNumber;
      if (driverInfo.vehicleInfo) updateData['driverInfo.vehicleInfo'] = driverInfo.vehicleInfo;
    }

    const driver = await User.findByIdAndUpdate(
      req.user.userId,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    if (!driver) {
      return res.status(404).json({
        status: 'error',
        message: 'Driver not found'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Profile updated successfully',
      data: {
        driver: {
          _id: driver._id,
          firstName: driver.firstName,
          lastName: driver.lastName,
          email: driver.email,
          phone: driver.phone,
          address: driver.address,
          driverInfo: driver.driverInfo
        }
      }
    });

  } catch (error) {
    console.error('Update driver profile error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/drivers/earnings
 * @desc    Get driver earnings statistics
 * @access  Private (Drivers only)
 */
router.get('/earnings', auth, async (req, res) => {
  try {
    // Check if user is a driver
    if (req.user.role !== 'driver') {
      return res.status(403).json({
        status: 'error',
        message: 'Only drivers can access earnings'
      });
    }

    const { period = 'all' } = req.query;
    const driverId = req.user.userId;

    // Build date filter based on period
    let dateFilter = {};
    const now = new Date();
    
    switch (period) {
      case 'today':
        dateFilter = {
          completedAt: {
            $gte: new Date(now.getFullYear(), now.getMonth(), now.getDate())
          }
        };
        break;
      case 'week':
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        dateFilter = { completedAt: { $gte: weekAgo } };
        break;
      case 'month':
        const monthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
        dateFilter = { completedAt: { $gte: monthAgo } };
        break;
      default:
        // 'all' - no date filter
        break;
    }

    // Get earnings statistics
    const earningsStats = await Ride.aggregate([
      {
        $match: {
          driver: driverId,
          status: 'completed',
          ...dateFilter
        }
      },
      {
        $group: {
          _id: null,
          totalRides: { $sum: 1 },
          totalEarnings: { $sum: '$actualFare' },
          averageFare: { $avg: '$actualFare' },
          totalDistance: { $sum: '$distance' }
        }
      }
    ]);

    // Get daily earnings for the last 7 days
    const dailyEarnings = await Ride.aggregate([
      {
        $match: {
          driver: driverId,
          status: 'completed',
          completedAt: {
            $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$completedAt' }
          },
          earnings: { $sum: '$actualFare' },
          rides: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const stats = earningsStats[0] || {
      totalRides: 0,
      totalEarnings: 0,
      averageFare: 0,
      totalDistance: 0
    };

    res.status(200).json({
      status: 'success',
      data: {
        period,
        statistics: {
          totalRides: stats.totalRides,
          totalEarnings: Math.round(stats.totalEarnings * 100) / 100,
          averageFare: Math.round(stats.averageFare * 100) / 100,
          totalDistance: Math.round(stats.totalDistance * 10) / 10
        },
        dailyEarnings: dailyEarnings.map(day => ({
          date: day._id,
          earnings: Math.round(day.earnings * 100) / 100,
          rides: day.rides
        }))
      }
    });

  } catch (error) {
    console.error('Get driver earnings error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/drivers/active-rides
 * @desc    Get driver's active rides
 * @access  Private (Drivers only)
 */
router.get('/active-rides', auth, async (req, res) => {
  try {
    // Check if user is a driver
    if (req.user.role !== 'driver') {
      return res.status(403).json({
        status: 'error',
        message: 'Only drivers can access active rides'
      });
    }

    const driverId = req.user.userId;

    // Get active rides (accepted, in progress)
    const activeRides = await Ride.find({
      driver: driverId,
      status: { $in: ['accepted', 'in_progress'] }
    })
    .populate('rider', 'firstName lastName phone')
    .populate('rideType', 'name')
    .sort({ acceptedAt: -1 });

    res.status(200).json({
      status: 'success',
      data: {
        activeRides: activeRides.map(ride => ({
          _id: ride._id,
          pickupLocation: ride.pickupLocation,
          destination: ride.destination,
          estimatedFare: ride.estimatedFare,
          distance: ride.distance,
          status: ride.status,
          acceptedAt: ride.acceptedAt,
          startedAt: ride.startedAt,
          rider: ride.rider,
          rideType: ride.rideType.name
        }))
      }
    });

  } catch (error) {
    console.error('Get active rides error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/drivers/nearby
 * @desc    Get nearby available drivers (for admin/rider use)
 * @access  Private
 */
router.get('/nearby', auth, async (req, res) => {
  try {
    const { latitude, longitude, radius = 5 } = req.query; // radius in km

    if (!latitude || !longitude) {
      return res.status(400).json({
        status: 'error',
        message: 'Latitude and longitude are required'
      });
    }

    // Find available drivers within radius
    const availableDrivers = await User.find({
      role: 'driver',
      'driverInfo.isAvailable': true,
      'driverInfo.currentLocation': {
        $exists: true,
        $ne: null
      }
    }).select('firstName lastName driverInfo');

    // Filter drivers within radius and calculate distance
    const nearbyDrivers = availableDrivers
      .map(driver => {
        const driverLat = driver.driverInfo.currentLocation.latitude;
        const driverLon = driver.driverInfo.currentLocation.longitude;
        
        // Calculate distance using Haversine formula
        const R = 6371; // Earth's radius in km
        const dLat = (driverLat - latitude) * Math.PI / 180;
        const dLon = (driverLon - longitude) * Math.PI / 180;
        const a = 
          Math.sin(dLat/2) * Math.sin(dLat/2) +
          Math.cos(latitude * Math.PI / 180) * Math.cos(driverLat * Math.PI / 180) * 
          Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        const distance = R * c;

        return {
          driver,
          distance: Math.round(distance * 10) / 10
        };
      })
      .filter(item => item.distance <= radius)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 10); // Limit to 10 nearest drivers

    res.status(200).json({
      status: 'success',
      data: {
        nearbyDrivers: nearbyDrivers.map(item => ({
          _id: item.driver._id,
          firstName: item.driver.firstName,
          lastName: item.driver.lastName,
          rating: item.driver.driverInfo.rating,
          totalRides: item.driver.driverInfo.totalRides,
          currentLocation: item.driver.driverInfo.currentLocation,
          distance: item.distance
        })),
        count: nearbyDrivers.length,
        searchRadius: radius
      }
    });

  } catch (error) {
    console.error('Get nearby drivers error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/drivers/available
 * @desc    Get available drivers (basic list for riders)
 * @access  Public
 */
router.get('/available', async (req, res) => {
  try {
    const drivers = await User.find({
      role: 'driver',
      'driverInfo.isAvailable': true
    }).select('firstName lastName driverInfo');

    res.status(200).json({
      status: 'success',
      data: {
        drivers: drivers.map(d => ({
          _id: d._id,
          name: `${d.firstName} ${d.lastName}`.trim(),
          rating: d.driverInfo?.rating || 0,
          vehicle: d.driverInfo?.vehicleInfo || {},
          isAvailable: true,
          currentLocation: d.driverInfo?.currentLocation?.address || 'Unknown',
        }))
      }
    });
  } catch (error) {
    console.error('Get available drivers error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

module.exports = router;
