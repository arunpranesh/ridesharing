/**
 * Main Server File
 * Express server setup with MongoDB connection, Socket.IO, and middleware
 */

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const ridesRoutes = require('./routes/rides');
const driversRoutes = require('./routes/drivers');
const paymentsRoutes = require('./routes/payments');
const adminRoutes = require('./routes/admin');
const riderRoutes = require('./routes/rider');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 5000;

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('✅ Connected to MongoDB Atlas'))
.catch((error) => {
  console.error('❌ MongoDB connection error:', error.message);
  process.exit(1);
});


// Middleware
app.use(helmet()); // Security headers
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:3000",
  credentials: true
})); // Enable CORS
app.use(morgan('combined')); // Logging
app.use(express.json({ limit: '10mb' })); // Parse JSON bodies
app.use(express.urlencoded({ extended: true, limit: '10mb' })); // Parse URL-encoded bodies

// Socket.IO connection handling
const connectedUsers = new Map();

io.on('connection', (socket) => {
  console.log(`🔌 User connected: ${socket.id}`);

  // Handle user authentication
  socket.on('authenticate', (data) => {
    const { userId, userRole } = data;
    connectedUsers.set(socket.id, { userId, userRole, socketId: socket.id });
    socket.join(`user_${userId}`);
    socket.join(`role_${userRole}`);
    console.log(`👤 User ${userId} (${userRole}) authenticated`);
  });

  // Handle driver availability updates
  socket.on('driver_availability_update', (data) => {
    const { driverId, isAvailable } = data;
    socket.broadcast.emit('driver_availability_changed', { driverId, isAvailable });
  });

  // Handle ride status updates
  socket.on('ride_status_update', (data) => {
    const { rideId, status, userId } = data;
    socket.broadcast.emit('ride_status_changed', { rideId, status, userId });
  });

  // Handle new ride requests
  socket.on('new_ride_request', (data) => {
    socket.broadcast.to('role_driver').emit('ride_request_available', data);
  });

  // Handle ride acceptance
  socket.on('ride_accepted', (data) => {
    const { rideId, driverId, riderId } = data;
    socket.to(`user_${riderId}`).emit('ride_accepted_by_driver', { rideId, driverId });
  });

  // Handle ride completion
  socket.on('ride_completed', (data) => {
    const { rideId, riderId, driverId } = data;
    socket.to(`user_${riderId}`).emit('ride_completed_by_driver', { rideId, driverId });
  });

  // Handle location updates
  socket.on('location_update', (data) => {
    const { userId, location, userRole } = data;
    if (userRole === 'driver') {
      socket.broadcast.emit('driver_location_updated', { userId, location });
    }
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    const userData = connectedUsers.get(socket.id);
    if (userData) {
      console.log(`👋 User ${userData.userId} disconnected`);
      connectedUsers.delete(socket.id);
    }
    console.log(`🔌 User disconnected: ${socket.id}`);
  });
});

// Make io available to routes
app.set('io', io);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'RIDEHUB API is running',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    connectedUsers: connectedUsers.size
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/rides', ridesRoutes);
app.use('/api/drivers', driversRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/rider', riderRoutes);

// 404 handler
app.use('/*path', (req, res) => {
  res.status(404).json({
    status: 'error',
    message: 'Route not found'
  });
});

// Global error handler
app.use((error, req, res, next) => {
  console.error('Global error:', error);
  
  res.status(error.status || 500).json({
    status: 'error',
    message: error.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
  });
});

// Start server
server.listen(PORT, () => {
  console.log(`🚀 RIDEHUB server running on port ${PORT}`);
  console.log(`📱 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🗄️  Database: ${process.env.MONGODB_URI || 'mongodb://localhost:27017/ridehub'}`);
  console.log(`🔌 Socket.IO enabled for real-time updates`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    mongoose.connection.close(() => {
      console.log('MongoDB connection closed');
      process.exit(0);
    });
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  server.close(() => {
    mongoose.connection.close(() => {
      console.log('MongoDB connection closed');
      process.exit(0);
    });
  });
});
