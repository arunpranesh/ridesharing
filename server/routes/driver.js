/**
 * Driver Routes
 * Handles driver-specific functionality
 */

const express = require('express');
const User = require('../models/User');
const Ride = require('../models/Ride');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/driver/profile
 * @desc    Get driver profile with vehicle info
 * @access  Private (Driver only)
 */
router.get('/profile', authenticateToken, authorizeRoles('driver'), async (req, res) => {
  try {
    const driver = await User.findById(req.user._id).select('-password');
    
    if (!driver) {
      return res.status(404).json({
        status: 'error',
        message: 'Driver not found'
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        driver: driver.getPublicProfile()
      }
    });
  } catch (error) {
    console.error('Get driver profile error:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to get driver profile',
      ...(process.env.NODE_ENV === 'development' && { error: error.message })
    });
  }
});

/**
 * @route   PUT /api/driver/profile
 * @desc    Update driver profile and vehicle information
 * @access  Private (Driver only)
 */
router.put('/profile', authenticateToken, authorizeRoles('driver'), async (req, res) => {
  try {
    const { 
      licenseNumber, 
      vehicleInfo, 
      currentLocation 
    } = req.body;

    const updateData = {};
    
    if (licenseNumber) updateData['driverInfo.licenseNumber'] = licenseNumber;
    if (vehicleInfo) updateData['driverInfo.vehicleInfo'] = vehicleInfo;
    if (currentLocation) updateData['driverInfo.currentLocation'] = currentLocation;

    const driver = await User.findByIdAndUpdate(
      req.user._id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!driver) {
      return res.status(404).json({
        status: 'error',
        message: 'Driver not found'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Driver profile updated successfully',
      data: {
        driver: driver.getPublicProfile()
      }
    });
  } catch (error) {
    console.error('Update driver profile error:', error.message);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors
      });
    }

    res.status(500).json({
      status: 'error',
      message: 'Failed to update driver profile',
      ...(process.env.NODE_ENV === 'development' && { error: error.message })
    });
  }
});

/**
 * @route   PUT /api/driver/availability
 * @desc    Toggle driver availability status
 * @access  Private (Driver only)
 */
router.put('/availability', authenticateToken, authorizeRoles('driver'), async (req, res) => {
  try {
    const { isAvailable, currentLocation } = req.body;

    const updateData = {
      'driverInfo.isAvailable': isAvailable
    };

    if (currentLocation && isAvailable) {
      updateData['driverInfo.currentLocation'] = currentLocation;
    }

    const driver = await User.findByIdAndUpdate(
      req.user._id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!driver) {
      return res.status(404).json({
        status: 'error',
        message: 'Driver not found'
      });
    }

    res.status(200).json({
      status: 'success',
      message: `Driver is now ${isAvailable ? 'available' : 'unavailable'}`,
      data: {
        isAvailable: driver.driverInfo.isAvailable,
        currentLocation: driver.driverInfo.currentLocation
      }
    });
  } catch (error) {
    console.error('Toggle availability error:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to update availability',
      ...(process.env.NODE_ENV === 'development' && { error: error.message })
    });
  }
});

/**
 * @route   GET /api/driver/rides
 * @desc    Get driver's ride history
 * @access  Private (Driver only)
 */
router.get('/rides', authenticateToken, authorizeRoles('driver'), async (req, res) => {
  try {
    const rides = await Ride.findByUser(req.user._id, 'driver');
    
    res.status(200).json({
      status: 'success',
      data: {
        rides
      }
    });
  } catch (error) {
    console.error('Get driver rides error:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to get ride history',
      ...(process.env.NODE_ENV === 'development' && { error: error.message })
    });
  }
});

/**
 * @route   GET /api/driver/available-rides
 * @desc    Get available ride requests (for drivers to accept)
 * @access  Private (Driver only)
 */
router.get('/available-rides', authenticateToken, authorizeRoles('driver'), async (req, res) => {
  try {
    // Check if driver is available
    const driver = await User.findById(req.user._id);
    if (!driver.driverInfo.isAvailable) {
      return res.status(400).json({
        status: 'error',
        message: 'Driver must be available to see ride requests'
      });
    }

    const rides = await Ride.findAvailableRides();
    
    res.status(200).json({
      status: 'success',
      data: {
        rides
      }
    });
  } catch (error) {
    console.error('Get available rides error:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to get available rides',
      ...(process.env.NODE_ENV === 'development' && { error: error.message })
    });
  }
});

/**
 * @route   PUT /api/driver/accept-ride/:rideId
 * @desc    Accept a ride request
 * @access  Private (Driver only)
 */
router.put('/accept-ride/:rideId', authenticateToken, authorizeRoles('driver'), async (req, res) => {
  try {
    const { rideId } = req.params;

    // Check if driver is available
    const driver = await User.findById(req.user._id);
    if (!driver.driverInfo.isAvailable) {
      return res.status(400).json({
        status: 'error',
        message: 'Driver must be available to accept rides'
      });
    }

    const ride = await Ride.findById(rideId);
    if (!ride) {
      return res.status(404).json({
        status: 'error',
        message: 'Ride not found'
      });
    }

    if (ride.status !== 'requested') {
      return res.status(400).json({
        status: 'error',
        message: 'Ride is no longer available'
      });
    }

    // Update ride status
    ride.driver = req.user._id;
    ride.status = 'accepted';
    ride.acceptedAt = new Date();
    await ride.save();

    res.status(200).json({
      status: 'success',
      message: 'Ride accepted successfully',
      data: {
        ride
      }
    });
  } catch (error) {
    console.error('Accept ride error:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to accept ride',
      ...(process.env.NODE_ENV === 'development' && { error: error.message })
    });
  }
});

module.exports = router;
