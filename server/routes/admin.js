const express = require('express');
const User = require('../models/User');
const Ride = require('../models/Ride');
const Payment = require('../models/Payment');
const { auth, authorizeAdmin } = require('../middleware/auth');
const router = express.Router();

// Admin middleware - only admin users can access these routes

// Get admin dashboard statistics
router.get('/dashboard', auth, authorizeAdmin, async (req, res) => {
  try {
    // Get total counts
    const totalUsers = await User.countDocuments();
    const totalRiders = await User.countDocuments({ role: 'rider' });
    const totalDrivers = await User.countDocuments({ role: 'driver' });
    const totalRides = await Ride.countDocuments();
    const totalPayments = await Payment.countDocuments({ status: 'success' });

    // Calculate revenue (sum of all successful payments)
    const successfulPayments = await Payment.find({ status: 'success' });
    const totalRevenue = successfulPayments.reduce((sum, payment) => sum + payment.amount, 0);
    const platformRevenue = successfulPayments.reduce((sum, payment) => sum + payment.platformFee, 0);
    const driverPayouts = successfulPayments.reduce((sum, payment) => sum + payment.driverEarnings, 0);

    // Get recent activity
    const recentUsers = await User.find().sort({ createdAt: -1 }).limit(5).select('firstName lastName email role createdAt');
    const recentRides = await Ride.find().sort({ createdAt: -1 }).limit(5).populate('rider', 'firstName lastName').populate('driver', 'firstName lastName');
    const recentPayments = await Payment.find().sort({ createdAt: -1 }).limit(5).populate('rider', 'firstName lastName').populate('driver', 'firstName lastName');

    // Get status breakdowns
    const rideStatuses = await Ride.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const userStatuses = await User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } }
    ]);

    // Calculate average ratings
    const ridesWithRatings = await Ride.find({
      $or: [{ riderRating: { $exists: true } }, { driverRating: { $exists: true } }]
    });

    const averageRiderRating = ridesWithRatings.length > 0 
      ? ridesWithRatings.reduce((sum, ride) => sum + (ride.riderRating || 0), 0) / ridesWithRatings.length 
      : 0;

    const averageDriverRating = ridesWithRatings.length > 0 
      ? ridesWithRatings.reduce((sum, ride) => sum + (ride.driverRating || 0), 0) / ridesWithRatings.length 
      : 0;

    res.json({
      success: true,
      data: {
        overview: {
          totalUsers,
          totalRiders,
          totalDrivers,
          totalRides,
          totalPayments
        },
        revenue: {
          totalRevenue: parseFloat(totalRevenue.toFixed(2)),
          platformRevenue: parseFloat(platformRevenue.toFixed(2)),
          driverPayouts: parseFloat(driverPayouts.toFixed(2))
        },
        ratings: {
          averageRiderRating: parseFloat(averageRiderRating.toFixed(1)),
          averageDriverRating: parseFloat(averageDriverRating.toFixed(1)),
          totalRatings: ridesWithRatings.length
        },
        recentActivity: {
          users: recentUsers,
          rides: recentRides,
          payments: recentPayments
        },
        breakdowns: {
          rideStatuses,
          userStatuses
        }
      }
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch dashboard data' });
  }
});

// Get all users with pagination and filtering
router.get('/users', auth, authorizeAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, role, search, status } = req.query;
    const skip = (page - 1) * limit;

    // Build query
    let query = {};
    if (role) query.role = role;
    if (status) query.isBlocked = status === 'blocked';
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await User.countDocuments(query);

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          current: parseInt(page),
          total: Math.ceil(total / limit),
          totalUsers: total
        }
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch users' });
  }
});

// Block/Unblock user
router.put('/users/:userId/block', auth, authorizeAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { isBlocked, reason } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.role === 'admin') {
      return res.status(403).json({ success: false, message: 'Cannot block admin users' });
    }

    user.isBlocked = isBlocked;
    user.blockReason = reason;
    user.blockedAt = isBlocked ? new Date() : null;
    user.blockedBy = isBlocked ? req.user.id : null;

    await user.save();

    res.json({
      success: true,
      message: `User ${isBlocked ? 'blocked' : 'unblocked'} successfully`,
      data: {
        userId: user._id,
        isBlocked: user.isBlocked,
        blockReason: user.blockReason
      }
    });
  } catch (error) {
    console.error('Block user error:', error);
    res.status(500).json({ success: false, message: 'Failed to update user status' });
  }
});

// Delete user
router.delete('/users/:userId', auth, authorizeAdmin, async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.role === 'admin') {
      return res.status(403).json({ success: false, message: 'Cannot delete admin users' });
    }

    // Check if user has active rides
    const activeRides = await Ride.find({
      $or: [{ rider: userId }, { driver: userId }],
      status: { $in: ['requested', 'accepted', 'in_progress'] }
    });

    if (activeRides.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot delete user with active rides' 
      });
    }

    await User.findByIdAndDelete(userId);

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete user' });
  }
});

// Get all rides with pagination and filtering
router.get('/rides', auth, authorizeAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, status, search } = req.query;
    const skip = (page - 1) * limit;

    // Build query
    let query = {};
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { 'pickupLocation.address': { $regex: search, $options: 'i' } },
        { 'destination.address': { $regex: search, $options: 'i' } }
      ];
    }

    const rides = await Ride.find(query)
      .populate('rider', 'firstName lastName email')
      .populate('driver', 'firstName lastName email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Ride.countDocuments(query);

    res.json({
      success: true,
      data: {
        rides,
        pagination: {
          current: parseInt(page),
          total: Math.ceil(total / limit),
          totalRides: total
        }
      }
    });
  } catch (error) {
    console.error('Get rides error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch rides' });
  }
});

// Delete ride
router.delete('/rides/:rideId', auth, authorizeAdmin, async (req, res) => {
  try {
    const { rideId } = req.params;

    const ride = await Ride.findById(rideId);
    if (!ride) {
      return res.status(404).json({ success: false, message: 'Ride not found' });
    }

    // Check if ride is active
    if (['requested', 'accepted', 'in_progress'].includes(ride.status)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot delete active rides' 
      });
    }

    // Delete associated payment if exists
    await Payment.findOneAndDelete({ ride: rideId });

    await Ride.findByIdAndDelete(rideId);

    res.json({
      success: true,
      message: 'Ride deleted successfully'
    });
  } catch (error) {
    console.error('Delete ride error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete ride' });
  }
});

// Get all payments with pagination and filtering
router.get('/payments', auth, authorizeAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, status, paymentMethod } = req.query;
    const skip = (page - 1) * limit;

    // Build query
    let query = {};
    if (status) query.status = status;
    if (paymentMethod) query.paymentMethod = paymentMethod;

    const payments = await Payment.find(query)
      .populate('ride', 'pickupLocation destination status')
      .populate('rider', 'firstName lastName email')
      .populate('driver', 'firstName lastName email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Payment.countDocuments(query);

    res.json({
      success: true,
      data: {
        payments,
        pagination: {
          current: parseInt(page),
          total: Math.ceil(total / limit),
          totalPayments: total
        }
      }
    });
  } catch (error) {
    console.error('Get payments error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch payments' });
  }
});

// Delete payment
router.delete('/payments/:paymentId', auth, authorizeAdmin, async (req, res) => {
  try {
    const { paymentId } = req.params;

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    await Payment.findByIdAndDelete(paymentId);

    res.json({
      success: true,
      message: 'Payment deleted successfully'
    });
  } catch (error) {
    console.error('Delete payment error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete payment' });
  }
});

// Get feedback and ratings
router.get('/feedback', auth, authorizeAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, type } = req.query;
    const skip = (page - 1) * limit;

    // Build query for rides with ratings
    let query = {
      $or: [
        { riderRating: { $exists: true, $ne: null } },
        { driverRating: { $exists: true, $ne: null } },
        { riderReview: { $exists: true, $ne: '' } },
        { driverReview: { $exists: true, $ne: '' } }
      ]
    };

    if (type === 'rider') {
      query = { riderRating: { $exists: true, $ne: null } };
    } else if (type === 'driver') {
      query = { driverRating: { $exists: true, $ne: null } };
    }

    const feedback = await Ride.find(query)
      .populate('rider', 'firstName lastName email')
      .populate('driver', 'firstName lastName email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Ride.countDocuments(query);

    // Calculate rating statistics
    const ratingStats = await Ride.aggregate([
      {
        $match: {
          $or: [
            { riderRating: { $exists: true, $ne: null } },
            { driverRating: { $exists: true, $ne: null } }
          ]
        }
      },
      {
        $group: {
          _id: null,
          avgRiderRating: { $avg: '$riderRating' },
          avgDriverRating: { $avg: '$driverRating' },
          totalRiderRatings: { $sum: { $cond: [{ $ne: ['$riderRating', null] }, 1, 0] } },
          totalDriverRatings: { $sum: { $cond: [{ $ne: ['$driverRating', null] }, 1, 0] } }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        feedback,
        pagination: {
          current: parseInt(page),
          total: Math.ceil(total / limit),
          totalFeedback: total
        },
        statistics: ratingStats[0] || {
          avgRiderRating: 0,
          avgDriverRating: 0,
          totalRiderRatings: 0,
          totalDriverRatings: 0
        }
      }
    });
  } catch (error) {
    console.error('Get feedback error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch feedback' });
  }
});

module.exports = router; 