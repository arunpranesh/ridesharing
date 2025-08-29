/**
 * API Service
 * Handles all HTTP requests to the backend server
 */

import axios from 'axios';

// Base URL for the API
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance with default configuration
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle common errors
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Handle 401 errors (unauthorized)
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

/**
 * Authentication API calls
 */
export const authAPI = {
  // Register a new user
  register: async (userData) => {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },

  // Login user
  login: async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },

  // Get current user profile
  getProfile: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  // Update user profile
  updateProfile: async (profileData) => {
    const response = await api.put('/auth/profile', profileData);
    return response.data;
  },

  // Change password
  changePassword: async (passwordData) => {
    const response = await api.post('/auth/change-password', passwordData);
    return response.data;
  },
};

/**
 * Rides API calls
 */
export const ridesAPI = {
  // Request a new ride (Riders)
  requestRide: async (rideData) => {
    const response = await api.post('/rides/request', rideData);
    return response.data;
  },

  // Get available rides (Drivers)
  getAvailableRides: async () => {
    const response = await api.get('/rides/available');
    return response.data;
  },

  // Accept a ride (Drivers)
  acceptRide: async (rideId) => {
    const response = await api.post(`/rides/${rideId}/accept`);
    return response.data;
  },

  // Start a ride (Drivers)
  startRide: async (rideId) => {
    const response = await api.post(`/rides/${rideId}/start`);
    return response.data;
  },

  // Complete a ride (Drivers)
  completeRide: async (rideId, actualFare) => {
    const response = await api.post(`/rides/${rideId}/complete`, { actualFare });
    return response.data;
  },

  // Cancel a ride (Rider or Driver)
  cancelRide: async (rideId, reason = '') => {
    const response = await api.post(`/rides/${rideId}/cancel`, { reason });
    return response.data;
  },

  // Get user's rides
  getMyRides: async () => {
    const response = await api.get('/rides/my-rides');
    return response.data;
  },

  // Get specific ride details
  getRideDetails: async (rideId) => {
    const response = await api.get(`/rides/${rideId}`);
    return response.data;
  },
};

/**
 * Rider API calls
 */
export const riderAPI = {
  // Get rider-available ride types
  getRideTypes: async () => {
    const response = await api.get('/rider/ride-types');
    return response.data;
  },

  // Estimate fare via rider endpoint
  estimateFare: async (payload) => {
    const response = await api.post('/rider/estimate-fare', payload);
    return response.data;
  },
};

/**
 * Drivers API calls
 */
export const driversAPI = {
  // Toggle driver availability
  toggleAvailability: async (isAvailable) => {
    const response = await api.put('/drivers/availability', { isAvailable });
    return response.data;
  },

  // Update driver location
  updateLocation: async (latitude, longitude, address) => {
    const response = await api.put('/drivers/location', {
      latitude,
      longitude,
      address
    });
    return response.data;
  },

  // Update vehicle information
  updateVehicle: async (vehicleData) => {
    const response = await api.put('/drivers/vehicle', vehicleData);
    return response.data;
  },

  // Get driver statistics
  getStats: async () => {
    const response = await api.get('/drivers/stats');
    return response.data;
  },

  // Get available drivers (for riders)
  getAvailableDrivers: async (latitude, longitude, radius) => {
    const params = {};
    if (latitude && longitude) {
      params.latitude = latitude;
      params.longitude = longitude;
    }
    if (radius) {
      params.radius = radius;
    }
    
    const response = await api.get('/drivers/available', { params });
    return response.data;
  },
};

/**
 * Payments API calls
 */
export const paymentsAPI = {
  processPayment: async (rideId, paymentMethod, amount) => {
    const response = await api.post(`/payments/process`, { rideId, paymentMethod, amount });
    return response.data;
  },
  getMyPayments: async () => {
    const response = await api.get(`/payments/my-payments`);
    return response.data;
  },
  getRidePayment: async (rideId) => {
    const response = await api.get(`/payments/ride/${rideId}`);
    return response.data;
  },
  getDriverEarnings: async () => {
    const response = await api.get(`/payments/driver-earnings`);
    return response.data;
  },
  getDriverPayments: async () => {
    const response = await api.get(`/payments/driver-payments`);
    return response.data;
  },
  getPaymentDetails: async (paymentId) => {
    const response = await api.get(`/payments/${paymentId}`);
    return response.data;
  },
  requestRefund: async (paymentId, reason = '') => {
    const response = await api.post(`/payments/${paymentId}/refund`, { reason });
    return response.data;
  },
};

/**
 * Admin API calls
 */
export const adminAPI = {
  // Dashboard statistics
  getDashboardStats: async () => {
    const response = await api.get(`/admin/dashboard`);
    return response.data;
  },
  
  // User management
  getUsers: async (params = {}) => {
    const response = await api.get(`/admin/users`, { params });
    return response.data;
  },
  blockUser: async (userId, isBlocked, reason = '') => {
    const response = await api.put(`/admin/users/${userId}/block`, { isBlocked, reason });
    return response.data;
  },
  deleteUser: async (userId) => {
    const response = await api.delete(`/admin/users/${userId}`);
    return response.data;
  },
  
  // Ride management
  getRides: async (params = {}) => {
    const response = await api.get(`/admin/rides`, { params });
    return response.data;
  },
  deleteRide: async (rideId) => {
    const response = await api.delete(`/admin/rides/${rideId}`);
    return response.data;
  },
  
  // Payment management
  getPayments: async (params = {}) => {
    const response = await api.get(`/admin/payments`, { params });
    return response.data;
  },
  deletePayment: async (paymentId) => {
    const response = await api.delete(`/admin/payments/${paymentId}`);
    return response.data;
  },
  
  // Feedback and ratings
  getFeedback: async (params = {}) => {
    const response = await api.get(`/admin/feedback`, { params });
    return response.data;
  },
};

/**
 * Health check
 */
export const healthCheck = async () => {
  const response = await api.get('/health');
  return response.data;
};

export default api;
