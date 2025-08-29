const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  ride: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Ride',
    required: true
  },
  rider: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  driver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'card'],
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'success', 'failed', 'refunded'],
    default: 'pending'
  },
  transactionId: {
    type: String,
    unique: true,
    sparse: true
  },
  paymentDate: {
    type: Date,
    default: Date.now
  },
  notes: {
    type: String,
    maxlength: 500
  },
  platformFee: {
    type: Number,
    default: 0,
    min: 0
  },
  driverEarnings: {
    type: Number,
    required: false,
    min: 0
  },
  confirmationCode: {
    type: String,
    unique: true,
    sparse: true
  },
  receiptNumber: {
    type: String,
    unique: true,
    sparse: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for formatted status display
paymentSchema.virtual('statusDisplay').get(function() {
  const statusMap = {
    'pending': 'Pending',
    'success': 'Success',
    'failed': 'Failed',
    'refunded': 'Refunded'
  };
  return statusMap[this.status] || this.status;
});

// Virtual for formatted payment method display
paymentSchema.virtual('paymentMethodDisplay').get(function() {
  const methodMap = {
    'cash': 'Cash',
    'card': 'Card'
  };
  return methodMap[this.paymentMethod] || this.paymentMethod;
});

// Virtual for formatted amount
paymentSchema.virtual('formattedAmount').get(function() {
  return `$${this.amount.toFixed(2)}`;
});

// Virtual for formatted driver earnings
paymentSchema.virtual('formattedDriverEarnings').get(function() {
  return `$${this.driverEarnings.toFixed(2)}`;
});

// Pre-save middleware to generate unique IDs and calculate earnings
paymentSchema.pre('save', function(next) {
  // Generate unique transaction ID if not exists
  if (!this.transactionId) {
    this.transactionId = `TXN${Date.now()}${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  }
  
  // Generate unique confirmation code if not exists
  if (!this.confirmationCode) {
    this.confirmationCode = `CONF${Date.now()}${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
  }
  
  // Generate unique receipt number if not exists
  if (!this.receiptNumber) {
    this.receiptNumber = `RCPT${Date.now()}${Math.random().toString(36).substr(2, 8).toUpperCase()}`;
  }
  
  // Calculate platform fee (10%) and driver earnings (90%) if amount exists
  if (this.amount) {
    this.platformFee = this.amount * 0.10; // 10% platform fee
    this.driverEarnings = this.amount - this.platformFee; // 90% to driver
  }
  
  next();
});

// Static method to find payments by user (rider or driver)
paymentSchema.statics.findByUser = async function(userId) {
  return await this.find({
    $or: [
      { rider: userId },
      { driver: userId }
    ]
  }).populate('ride', 'pickupLocation destination status estimatedFare actualFare')
    .populate('rider', 'firstName lastName email')
    .populate('driver', 'firstName lastName email')
    .sort({ createdAt: -1 });
};

// Static method to find successful payments by driver for earnings calculation
paymentSchema.statics.findSuccessfulPaymentsByDriver = async function(driverId) {
  return await this.find({
    driver: driverId,
    status: 'success'
  });
};

// Static method to calculate driver earnings
paymentSchema.statics.calculateDriverEarnings = async function(driverId) {
  const payments = await this.findSuccessfulPaymentsByDriver(driverId);
  
  const totalEarnings = payments.reduce((sum, payment) => sum + payment.driverEarnings, 0);
  const totalRides = payments.length;
  const totalAmount = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const averagePerRide = totalRides > 0 ? totalEarnings / totalRides : 0;
  
  return {
    totalEarnings,
    totalRides,
    totalAmount,
    averagePerRide
  };
};

// Static method to find payment by ride
paymentSchema.statics.findByRide = async function(rideId) {
  return await this.findOne({ ride: rideId })
    .populate('rider', 'firstName lastName email')
    .populate('driver', 'firstName lastName email');
};

// Instance method to process payment
paymentSchema.methods.processPayment = function() {
  this.status = 'success';
  this.paymentDate = new Date();
  return this.save();
};

// Instance method to mark payment as failed
paymentSchema.methods.markAsFailed = function(reason = '') {
  this.status = 'failed';
  this.notes = reason;
  return this.save();
};

// Instance method to refund payment
paymentSchema.methods.refundPayment = function(reason = '') {
  this.status = 'refunded';
  this.notes = reason;
  return this.save();
};

module.exports = mongoose.model('Payment', paymentSchema); 