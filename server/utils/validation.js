/**
 * Validation Utilities
 * Input validation using Joi
 */

const Joi = require('joi');

// Registration validation schema
const registrationSchema = Joi.object({
  firstName: Joi.string()
    .min(2)
    .max(50)
    .required()
    .messages({
      'string.min': 'First name must be at least 2 characters long',
      'string.max': 'First name cannot exceed 50 characters',
      'any.required': 'First name is required'
    }),
  
  lastName: Joi.string()
    .min(2)
    .max(50)
    .required()
    .messages({
      'string.min': 'Last name must be at least 2 characters long',
      'string.max': 'Last name cannot exceed 50 characters',
      'any.required': 'Last name is required'
    }),
  
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Please enter a valid email address',
      'any.required': 'Email is required'
    }),
  
  password: Joi.string()
    .min(6)
    .required()
    .messages({
      'string.min': 'Password must be at least 6 characters long',
      'any.required': 'Password is required'
    }),
  
  phone: Joi.string()
    .pattern(/^\+?[\d\s-()]+$/)
    .optional()
    .messages({
      'string.pattern.base': 'Please enter a valid phone number'
    }),
  
  role: Joi.string()
    .valid('rider', 'driver')
    .default('rider')
    .messages({
      'any.only': 'Role must be either rider or driver'
    })
});

// Login validation schema
const loginSchema = Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Please enter a valid email address',
      'any.required': 'Email is required'
    }),
  
  password: Joi.string()
    .required()
    .messages({
      'any.required': 'Password is required'
    })
});

// Ride request validation schema
const rideRequestSchema = Joi.object({
  pickupLocation: Joi.object({
    address: Joi.string().required().messages({
      'any.required': 'Pickup address is required'
    }),
    coordinates: Joi.object({
      latitude: Joi.number().min(-90).max(90).required().messages({
        'number.min': 'Invalid latitude value',
        'number.max': 'Invalid latitude value',
        'any.required': 'Pickup latitude is required'
      }),
      longitude: Joi.number().min(-180).max(180).required().messages({
        'number.min': 'Invalid longitude value',
        'number.max': 'Invalid longitude value',
        'any.required': 'Pickup longitude is required'
      })
    }).required()
  }).required(),
  
  destination: Joi.object({
    address: Joi.string().required().messages({
      'any.required': 'Destination address is required'
    }),
    coordinates: Joi.object({
      latitude: Joi.number().min(-90).max(90).required().messages({
        'number.min': 'Invalid latitude value',
        'number.max': 'Invalid latitude value',
        'any.required': 'Destination latitude is required'
      }),
      longitude: Joi.number().min(-180).max(180).required().messages({
        'number.min': 'Invalid longitude value',
        'number.max': 'Invalid longitude value',
        'any.required': 'Destination longitude is required'
      })
    }).required()
  }).required(),
  
  rideType: Joi.string()
    .required()
    .messages({
      'any.required': 'Ride type is required'
    }),
  
  notes: Joi.string()
    .max(500)
    .optional()
    .messages({
      'string.max': 'Notes cannot exceed 500 characters'
    })
});

// Payment validation schema
const paymentSchema = Joi.object({
  rideId: Joi.string()
    .required()
    .messages({
      'any.required': 'Ride ID is required'
    }),
  
  amount: Joi.number()
    .positive()
    .required()
    .messages({
      'number.positive': 'Amount must be positive',
      'any.required': 'Amount is required'
    }),
  
  paymentMethod: Joi.string()
    .valid('cash', 'online')
    .required()
    .messages({
      'any.only': 'Payment method must be either cash or online',
      'any.required': 'Payment method is required'
    }),
  
  currency: Joi.string()
    .default('USD')
    .messages({
      'any.only': 'Invalid currency'
    })
});

// Rating validation schema
const ratingSchema = Joi.object({
  rideId: Joi.string()
    .required()
    .messages({
      'any.required': 'Ride ID is required'
    }),
  
  rating: Joi.number()
    .min(1)
    .max(5)
    .required()
    .messages({
      'number.min': 'Rating must be at least 1',
      'number.max': 'Rating cannot exceed 5',
      'any.required': 'Rating is required'
    }),
  
  review: Joi.string()
    .max(500)
    .optional()
    .messages({
      'string.max': 'Review cannot exceed 500 characters'
    })
});

// Driver availability validation schema
const driverAvailabilitySchema = Joi.object({
  isAvailable: Joi.boolean()
    .required()
    .messages({
      'any.required': 'Availability status is required'
    }),
  
  currentLocation: Joi.object({
    latitude: Joi.number().min(-90).max(90).required().messages({
      'number.min': 'Invalid latitude value',
      'number.max': 'Invalid latitude value',
      'any.required': 'Current latitude is required'
    }),
    longitude: Joi.number().min(-180).max(180).required().messages({
      'number.min': 'Invalid longitude value',
      'number.max': 'Invalid longitude value',
      'any.required': 'Current longitude is required'
    }),
    address: Joi.string().optional()
  }).optional()
});

// Profile update validation schema
const profileUpdateSchema = Joi.object({
  firstName: Joi.string()
    .min(2)
    .max(50)
    .optional()
    .messages({
      'string.min': 'First name must be at least 2 characters long',
      'string.max': 'First name cannot exceed 50 characters'
    }),
  
  lastName: Joi.string()
    .min(2)
    .max(50)
    .optional()
    .messages({
      'string.min': 'Last name must be at least 2 characters long',
      'string.max': 'Last name cannot exceed 50 characters'
    }),
  
  phone: Joi.string()
    .pattern(/^\+?[\d\s-()]+$/)
    .optional()
    .messages({
      'string.pattern.base': 'Please enter a valid phone number'
    }),
  
  dateOfBirth: Joi.date()
    .max('now')
    .optional()
    .messages({
      'date.max': 'Date of birth cannot be in the future'
    }),
  
  address: Joi.object({
    street: Joi.string().optional(),
    city: Joi.string().optional(),
    state: Joi.string().optional(),
    zipCode: Joi.string().optional(),
    country: Joi.string().default('US')
  }).optional()
});

// Validation functions
const validateRegistration = (data) => {
  return registrationSchema.validate(data, { abortEarly: false });
};

const validateLogin = (data) => {
  return loginSchema.validate(data, { abortEarly: false });
};

const validateRideRequest = (data) => {
  return rideRequestSchema.validate(data, { abortEarly: false });
};

const validatePayment = (data) => {
  return paymentSchema.validate(data, { abortEarly: false });
};

const validateRating = (data) => {
  return ratingSchema.validate(data, { abortEarly: false });
};

const validateDriverAvailability = (data) => {
  return driverAvailabilitySchema.validate(data, { abortEarly: false });
};

const validateProfileUpdate = (data) => {
  return profileUpdateSchema.validate(data, { abortEarly: false });
};

// Generic validation function
const validate = (schema, data) => {
  return schema.validate(data, { abortEarly: false });
};

module.exports = {
  validateRegistration,
  validateLogin,
  validateRideRequest,
  validatePayment,
  validateRating,
  validateDriverAvailability,
  validateProfileUpdate,
  validate,
  schemas: {
    registration: registrationSchema,
    login: loginSchema,
    rideRequest: rideRequestSchema,
    payment: paymentSchema,
    rating: ratingSchema,
    driverAvailability: driverAvailabilitySchema,
    profileUpdate: profileUpdateSchema
  }
};
