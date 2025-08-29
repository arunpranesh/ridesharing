/**
 * Ride Model
 * Defines the Ride schema for ride sharing functionality
 */

const mongoose = require('mongoose');
const RideType = require('./RideType');

// Ride schema definition
const rideSchema = new mongoose.Schema({
  // Basic ride information
  rider: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  driver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false // Will be assigned when driver accepts
  },
  
  // Ride details
  pickupLocation: {
    address: {
      type: String,
      required: true
    },
    coordinates: {
      latitude: {
        type: Number,
        required: true
      },
      longitude: {
        type: Number,
        required: true
      }
    }
  },
  
  destination: {
    address: {
      type: String,
      required: true
    },
    coordinates: {
      latitude: {
        type: Number,
        required: true
      },
      longitude: {
        type: Number,
        required: true
      }
    }
  },
  
  // Ride status
  status: {
    type: String,
    enum: ['requested', 'accepted', 'in_progress', 'completed', 'cancelled', 'rejected'],
    default: 'requested'
  },
  
  // Driver response tracking
  driverResponse: {
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending'
    },
    driverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    responseTime: {
      type: Date
    },
    notes: {
      type: String,
      maxlength: 500
    }
  },
  
  // Ride type
  rideType: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'RideType',
    required: true
  },
  
  // Pricing and payment
  estimatedFare: {
    type: Number,
    required: true,
    min: 0
  },
  actualFare: {
    type: Number,
    min: 0
  },
  baseFare: {
    type: Number,
    min: 0
  },
  distanceFare: {
    type: Number,
    min: 0
  },
  durationFare: {
    type: Number,
    min: 0
  },
  
  // Timing
  requestedAt: {
    type: Date,
    default: Date.now
  },
  acceptedAt: {
    type: Date
  },
  rejectedAt: {
    type: Date
  },
  startedAt: {
    type: Date
  },
  completedAt: {
    type: Date
  },
  cancelledAt: {
    type: Date
  },
  
  // Ride details
  distance: {
    type: Number, // in kilometers
    min: 0
  },
  duration: {
    type: Number, // in minutes
    min: 0
  },
  
  // Additional information
  notes: {
    type: String,
    maxlength: 500
  },
  
  // Cancellation and rejection reasons
  cancellationReason: {
    type: String,
    maxlength: 500
  },
  rejectionReason: {
    type: String,
    maxlength: 500
  },
  
  // Ratings and reviews
  riderRating: {
    type: Number,
    min: 1,
    max: 5
  },
  driverRating: {
    type: Number,
    min: 1,
    max: 5
  },
  riderReview: {
    type: String,
    maxlength: 500
  },
  driverReview: {
    type: String,
    maxlength: 500
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for ride duration in minutes
rideSchema.virtual('rideDuration').get(function() {
  if (this.startedAt && this.completedAt) {
    return Math.round((this.completedAt - this.startedAt) / (1000 * 60));
  }
  return null;
});

// Virtual for ride status display
rideSchema.virtual('statusDisplay').get(function() {
  const statusMap = {
    requested: 'Looking for Driver',
    accepted: 'Driver Assigned',
    in_progress: 'In Progress',
    completed: 'Completed',
    cancelled: 'Cancelled',
    rejected: 'Rejected by Driver'
  };
  return statusMap[this.status] || this.status;
});

// Virtual for driver response display
rideSchema.virtual('driverResponseDisplay').get(function() {
  const responseMap = {
    pending: 'Waiting for Driver',
    accepted: 'Driver Accepted',
    rejected: 'Driver Rejected'
  };
  return responseMap[this.driverResponse?.status] || 'Unknown';
});

// Virtual for time since request
rideSchema.virtual('timeSinceRequest').get(function() {
  if (!this.requestedAt) return null;
  const now = new Date();
  const diffMs = now - this.requestedAt;
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMins / 60);
  
  if (diffHours > 0) {
    return `${diffHours}h ${diffMins % 60}m ago`;
  }
  return `${diffMins}m ago`;
});

// Static method to find available rides for drivers
rideSchema.statics.findAvailableRides = function() {
  return this.find({ status: 'requested' })
    .populate('rider', 'firstName lastName phone')
    .sort({ requestedAt: -1 });
};

// Static method to find rides by user
rideSchema.statics.findByUser = function(userId, role = 'rider') {
  const query = role === 'rider' ? { rider: userId } : { driver: userId };
  return this.find(query)
    .populate(role === 'rider' ? 'driver' : 'rider', 'firstName lastName phone')
    .sort({ createdAt: -1 });
};

// Static method to find pending rides for a specific driver
rideSchema.statics.findPendingRidesForDriver = function(driverId) {
  return this.find({
    'driverResponse.driverId': driverId,
    status: { $in: ['requested', 'accepted'] }
  }).populate('rider', 'firstName lastName phone')
    .sort({ requestedAt: -1 });
};

// Instance method to accept a ride
rideSchema.methods.acceptRide = function(driverId, notes = '') {
  this.driver = driverId;
  this.status = 'accepted';
  this.driverResponse = {
    status: 'accepted',
    driverId: driverId,
    responseTime: new Date(),
    notes: notes
  };
  this.acceptedAt = new Date();
  return this.save();
};

// Instance method to reject a ride
rideSchema.methods.rejectRide = function(driverId, reason = '') {
  this.status = 'rejected';
  this.driverResponse = {
    status: 'rejected',
    driverId: driverId,
    responseTime: new Date(),
    notes: reason
  };
  this.rejectedAt = new Date();
  this.rejectionReason = reason;
  return this.save();
};

// Instance method to start a ride
rideSchema.methods.startRide = function() {
  this.status = 'in_progress';
  this.startedAt = new Date();
  return this.save();
};

// Instance method to complete a ride
rideSchema.methods.completeRide = function(actualFare = null) {
  this.status = 'completed';
  this.completedAt = new Date();
  if (actualFare !== null) {
    this.actualFare = actualFare;
  }
  return this.save();
};

// Instance method to cancel a ride
rideSchema.methods.cancelRide = function(reason = '') {
  this.status = 'cancelled';
  this.cancelledAt = new Date();
  this.cancellationReason = reason;
  return this.save();
};

// Index for better query performance
rideSchema.index({ rider: 1, status: 1 });
rideSchema.index({ driver: 1, status: 1 });
rideSchema.index({ status: 1, requestedAt: -1 });
rideSchema.index({ 'driverResponse.status': 1 });
rideSchema.index({ 'pickupLocation.coordinates': '2dsphere' });
rideSchema.index({ 'destination.coordinates': '2dsphere' });

module.exports = mongoose.model('Ride', rideSchema);
