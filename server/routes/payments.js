/**
 * Payment Routes
 * Handles payment processing and management
 */

const express = require('express');
const Payment = require('../models/Payment');
const Ride = require('../models/Ride');
const User = require('../models/User');
const {auth}= require('../middleware/auth');
const { validatePayment } = require('../utils/validation');

const router = express.Router();

/**
 * @route   POST /api/payments/process
 * @desc    Process a payment for a ride
 * @access  Private
 */
router.post('/process', auth, async (req, res) => {
  try {
    // Validate input
    const { error } = validatePayment(req.body);
    if (error) {
      return res.status(400).json({
        status: 'error',
        message: error.details[0].message
      });
    }

    const { rideId, amount, paymentMethod, currency = 'USD' } = req.body;

    // Find the ride
    const ride = await Ride.findById(rideId)
      .populate('rider', 'firstName lastName')
      .populate('driver', 'firstName lastName');

    if (!ride) {
      return res.status(404).json({
        status: 'error',
        message: 'Ride not found'
      });
    }

    // Check if user is authorized to pay for this ride
    const isRider = ride.rider._id.toString() === req.user.userId;
    const isDriver = ride.driver && ride.driver._id.toString() === req.user.userId;

    if (!isRider && !isDriver && req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'error',
        message: 'You are not authorized to pay for this ride'
      });
    }

    // Check if ride is completed
    if (ride.status !== 'completed') {
      return res.status(400).json({
        status: 'error',
        message: 'Payment can only be processed for completed rides'
      });
    }

    // Check if payment already exists
    const existingPayment = await Payment.findOne({ ride: rideId });
    if (existingPayment) {
      return res.status(400).json({
        status: 'error',
        message: 'Payment already exists for this ride'
      });
    }

    // Validate amount
    if (amount !== ride.actualFare) {
      return res.status(400).json({
        status: 'error',
        message: 'Payment amount must match the actual fare'
      });
    }

    // Create payment record
    const payment = new Payment({
      ride: rideId,
      rider: ride.rider._id,
      driver: ride.driver._id,
      amount,
      paymentMethod,
      currency,
      status: 'completed',
      processedBy: req.user.userId
    });

    await payment.save();

    // Update ride with payment information
    ride.paymentStatus = 'paid';
    await ride.save();

    // Emit real-time update
    const io = req.app.get('io');
    io.emit('payment_processed', {
      rideId: ride._id,
      paymentId: payment._id,
      amount: payment.amount,
      paymentMethod: payment.paymentMethod
    });

    res.status(201).json({
      status: 'success',
      message: 'Payment processed successfully',
      data: {
        payment: {
          _id: payment._id,
          rideId: payment.ride,
          amount: payment.amount,
          paymentMethod: payment.paymentMethod,
          currency: payment.currency,
          status: payment.status,
          processedAt: payment.processedAt
        }
      }
    });

  } catch (error) {
    console.error('Process payment error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/payments/history
 * @desc    Get payment history for user
 * @access  Private
 */
router.get('/history', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const skip = (page - 1) * limit;

    // Build query based on user role
    let query = {};
    if (req.user.role === 'rider') {
      query.rider = req.user.userId;
    } else if (req.user.role === 'driver') {
      query.driver = req.user.userId;
    }

    if (status) {
      query.status = status;
    }

    // Get payments
    const payments = await Payment.find(query)
      .populate('ride', 'pickupLocation destination status')
      .populate('rider', 'firstName lastName')
      .populate('driver', 'firstName lastName')
      .sort({ processedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count
    const total = await Payment.countDocuments(query);

    res.status(200).json({
      status: 'success',
      data: {
        payments: payments.map(payment => ({
          _id: payment._id,
          ride: {
            _id: payment.ride._id,
            pickupLocation: payment.ride.pickupLocation,
            destination: payment.ride.destination,
            status: payment.ride.status
          },
          rider: payment.rider,
          driver: payment.driver,
          amount: payment.amount,
          paymentMethod: payment.paymentMethod,
          currency: payment.currency,
          status: payment.status,
          processedAt: payment.processedAt
        })),
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / limit),
          totalPayments: total,
          hasNextPage: page * limit < total,
          hasPrevPage: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Get payment history error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/payments/:paymentId
 * @desc    Get specific payment details
 * @access  Private
 */
router.get('/:paymentId', auth, async (req, res) => {
  try {
    const { paymentId } = req.params;

    const payment = await Payment.findById(paymentId)
      .populate('ride', 'pickupLocation destination status actualFare')
      .populate('rider', 'firstName lastName email phone')
      .populate('driver', 'firstName lastName email phone')
      .populate('processedBy', 'firstName lastName');

    if (!payment) {
      return res.status(404).json({
        status: 'error',
        message: 'Payment not found'
      });
    }

    // Check if user is authorized to view this payment
    const isRider = payment.rider._id.toString() === req.user.userId;
    const isDriver = payment.driver._id.toString() === req.user.userId;
    const isProcessedBy = payment.processedBy._id.toString() === req.user.userId;

    if (!isRider && !isDriver && !isProcessedBy && req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'error',
        message: 'You are not authorized to view this payment'
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        payment: {
          _id: payment._id,
          ride: payment.ride,
          rider: payment.rider,
          driver: payment.driver,
          amount: payment.amount,
          paymentMethod: payment.paymentMethod,
          currency: payment.currency,
          status: payment.status,
          processedBy: payment.processedBy,
          processedAt: payment.processedAt,
          transactionId: payment.transactionId
        }
      }
    });

  } catch (error) {
    console.error('Get payment details error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   POST /api/payments/refund
 * @desc    Process a refund for a payment
 * @access  Private (Admin only)
 */
router.post('/refund', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'error',
        message: 'Only admins can process refunds'
      });
    }

    const { paymentId, reason } = req.body;

    if (!paymentId || !reason) {
      return res.status(400).json({
        status: 'error',
        message: 'Payment ID and reason are required'
      });
    }

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({
        status: 'error',
        message: 'Payment not found'
      });
    }

    // Check if payment can be refunded
    if (payment.status !== 'completed') {
      return res.status(400).json({
        status: 'error',
        message: 'Only completed payments can be refunded'
      });
    }

    // Process refund (in a real app, this would integrate with payment gateway)
    payment.status = 'refunded';
    payment.refundReason = reason;
    payment.refundedAt = new Date();
    payment.refundedBy = req.user.userId;

    await payment.save();

    // Update ride payment status
    await Ride.findByIdAndUpdate(payment.ride, {
      paymentStatus: 'refunded'
    });

    // Emit real-time update
    const io = req.app.get('io');
    io.emit('payment_refunded', {
      paymentId: payment._id,
      rideId: payment.ride,
      amount: payment.amount,
      reason: payment.refundReason
    });

    res.status(200).json({
      status: 'success',
      message: 'Refund processed successfully',
      data: {
        payment: {
          _id: payment._id,
          status: payment.status,
          refundReason: payment.refundReason,
          refundedAt: payment.refundedAt,
          refundedBy: payment.refundedBy
        }
      }
    });

  } catch (error) {
    console.error('Process refund error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/payments/statistics
 * @desc    Get payment statistics
 * @access  Private (Admin only)
 */
router.get('/statistics', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'error',
        message: 'Only admins can access payment statistics'
      });
    }

    const { period = 'all' } = req.query;

    // Build date filter based on period
    let dateFilter = {};
    const now = new Date();
    
    switch (period) {
      case 'today':
        dateFilter = {
          processedAt: {
            $gte: new Date(now.getFullYear(), now.getMonth(), now.getDate())
          }
        };
        break;
      case 'week':
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        dateFilter = { processedAt: { $gte: weekAgo } };
        break;
      case 'month':
        const monthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
        dateFilter = { processedAt: { $gte: monthAgo } };
        break;
      default:
        // 'all' - no date filter
        break;
    }

    // Get payment statistics
    const paymentStats = await Payment.aggregate([
      {
        $match: {
          status: 'completed',
          ...dateFilter
        }
      },
      {
        $group: {
          _id: null,
          totalPayments: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
          averageAmount: { $avg: '$amount' }
        }
      }
    ]);

    // Get payment method distribution
    const paymentMethodStats = await Payment.aggregate([
      {
        $match: {
          status: 'completed',
          ...dateFilter
        }
      },
      {
        $group: {
          _id: '$paymentMethod',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Get daily payment totals for the last 7 days
    const dailyPayments = await Payment.aggregate([
      {
        $match: {
          status: 'completed',
          processedAt: {
            $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$processedAt' }
          },
          payments: { $sum: 1 },
          amount: { $sum: '$amount' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const stats = paymentStats[0] || {
      totalPayments: 0,
      totalAmount: 0,
      averageAmount: 0
    };

    res.status(200).json({
      status: 'success',
      data: {
        period,
        statistics: {
          totalPayments: stats.totalPayments,
          totalAmount: Math.round(stats.totalAmount * 100) / 100,
          averageAmount: Math.round(stats.averageAmount * 100) / 100
        },
        paymentMethods: paymentMethodStats.map(method => ({
          method: method._id,
          count: method.count,
          totalAmount: Math.round(method.totalAmount * 100) / 100
        })),
        dailyPayments: dailyPayments.map(day => ({
          date: day._id,
          payments: day.payments,
          amount: Math.round(day.amount * 100) / 100
        }))
      }
    });

  } catch (error) {
    console.error('Get payment statistics error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/payments/methods
 * @desc    Get available payment methods
 * @access  Private
 */
router.get('/methods', auth, async (req, res) => {
  try {
    // In a real app, this would be fetched from payment gateway
    const paymentMethods = [
      {
        id: 'cash',
        name: 'Cash',
        description: 'Pay with cash',
        icon: '💵',
        enabled: true
      },
      {
        id: 'online',
        name: 'Online Payment',
        description: 'Pay with card or digital wallet',
        icon: '💳',
        enabled: true
      }
    ];

    res.status(200).json({
      status: 'success',
      data: {
        paymentMethods
      }
    });

  } catch (error) {
    console.error('Get payment methods error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

/**
 * @route   POST /api/payments/validate
 * @desc    Validate payment information
 * @access  Private
 */
router.post('/validate', auth, async (req, res) => {
  try {
    const { paymentMethod, amount, currency = 'USD' } = req.body;

    // Basic validation
    if (!paymentMethod || !amount) {
      return res.status(400).json({
        status: 'error',
        message: 'Payment method and amount are required'
      });
    }

    if (amount <= 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Amount must be greater than 0'
      });
    }

    // Validate payment method
    const validMethods = ['cash', 'online'];
    if (!validMethods.includes(paymentMethod)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid payment method'
      });
    }

    // In a real app, you would validate with payment gateway
    const validationResult = {
      isValid: true,
      message: 'Payment information is valid',
      paymentMethod,
      amount,
      currency
    };

    res.status(200).json({
      status: 'success',
      data: validationResult
    });

  } catch (error) {
    console.error('Validate payment error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Internal server error'
    });
  }
});

module.exports = router; 