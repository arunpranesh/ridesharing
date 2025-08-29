/**
 * Database Seeding Script
 * Populates the database with sample data for testing
 */

const mongoose = require('mongoose');
const User = require('../models/User');
const Ride = require('../models/Ride');
const Payment = require('../models/Payment');
require('dotenv').config();

// Sample users data
const sampleUsers = [
  {
    firstName: 'Admin',
    lastName: 'User',
    email: 'admin@ridehub.com',
    password: 'admin123',
    role: 'admin',
    phone: '+1234567899',
    address: '1 Admin Plaza, New York, NY 10000'
  },
  {
    firstName: 'John',
    lastName: 'Rider',
    email: 'rider@test.com',
    password: 'password123',
    role: 'rider',
    phone: '+1234567890',
    address: '123 Main St, New York, NY 10001'
  },
  {
    firstName: 'Sarah',
    lastName: 'Driver',
    email: 'driver@test.com',
    password: 'password123',
    role: 'driver',
    phone: '+1234567891',
    address: '456 Oak Ave, New York, NY 10002',
    driverInfo: {
      isAvailable: true,
      currentLocation: {
        latitude: 40.7589,
        longitude: -73.9851,
        address: 'Times Square, New York, NY'
      },
      rating: 4.8,
      totalRides: 156,
      earnings: 2340.50,
      vehicle: {
        make: 'Toyota',
        model: 'Camry',
        year: 2020,
        color: 'Silver',
        licensePlate: 'ABC123'
      }
    }
  },
  {
    firstName: 'Mike',
    lastName: 'Driver2',
    email: 'driver2@test.com',
    password: 'password123',
    role: 'driver',
    phone: '+1234567892',
    address: '789 Pine St, New York, NY 10003',
    driverInfo: {
      isAvailable: false,
      currentLocation: {
        latitude: 40.7505,
        longitude: -73.9934,
        address: 'Penn Station, New York, NY'
      },
      rating: 4.6,
      totalRides: 89,
      earnings: 1340.75,
      vehicle: {
        make: 'Honda',
        model: 'Civic',
        year: 2019,
        color: 'Blue',
        licensePlate: 'XYZ789'
      }
    }
  },
  {
    firstName: 'Emma',
    lastName: 'Rider2',
    email: 'rider2@test.com',
    password: 'password123',
    role: 'rider',
    phone: '+1234567893',
    address: '321 Elm St, New York, NY 10004'
  }
];

// Sample rides data with different statuses
const sampleRides = [
  {
    rider: null, // Will be set to actual rider ID
    driver: null,
    pickupLocation: {
      address: 'Times Square, New York, NY',
      coordinates: {
        latitude: 40.7589,
        longitude: -73.9851
      }
    },
    destination: {
      address: 'Central Park, New York, NY',
      coordinates: {
        latitude: 40.7829,
        longitude: -73.9654
      }
    },
    status: 'requested',
    driverResponse: {
      status: 'pending'
    },
    estimatedFare: 18.50,
    distance: 2.3,
    duration: 12,
    notes: 'Please pick me up at the main entrance',
    requestedAt: new Date(Date.now() - 5 * 60 * 1000) // 5 minutes ago
  },
  {
    rider: null,
    driver: null,
    pickupLocation: {
      address: 'Penn Station, New York, NY',
      coordinates: {
        latitude: 40.7505,
        longitude: -73.9934
      }
    },
    destination: {
      address: 'Brooklyn Bridge, New York, NY',
      coordinates: {
        latitude: 40.7061,
        longitude: -73.9969
      }
    },
    status: 'requested',
    driverResponse: {
      status: 'pending'
    },
    estimatedFare: 22.75,
    distance: 3.1,
    duration: 18,
    notes: 'I have a large suitcase',
    requestedAt: new Date(Date.now() - 2 * 60 * 1000) // 2 minutes ago
  },
  {
    rider: null,
    driver: null,
    pickupLocation: {
      address: 'Empire State Building, New York, NY',
      coordinates: {
        latitude: 40.7484,
        longitude: -73.9857
      }
    },
    destination: {
      address: 'Statue of Liberty, New York, NY',
      coordinates: {
        latitude: 40.6892,
        longitude: -74.0445
      }
    },
    status: 'accepted',
    driverResponse: {
      status: 'accepted',
      driverId: null, // Will be set to actual driver ID
      responseTime: new Date(Date.now() - 1 * 60 * 1000), // 1 minute ago
      notes: 'I\'ll be there in 5 minutes'
    },
    estimatedFare: 28.00,
    distance: 4.2,
    duration: 25,
    notes: 'Tourist pickup - please be patient',
    requestedAt: new Date(Date.now() - 15 * 60 * 1000), // 15 minutes ago
    acceptedAt: new Date(Date.now() - 1 * 60 * 1000) // 1 minute ago
  },
  {
    rider: null,
    driver: null,
    pickupLocation: {
      address: 'Grand Central Terminal, New York, NY',
      coordinates: {
        latitude: 40.7527,
        longitude: -73.9772
      }
    },
    destination: {
      address: 'Rockefeller Center, New York, NY',
      coordinates: {
        latitude: 40.7587,
        longitude: -73.9787
      }
    },
    status: 'in_progress',
    driverResponse: {
      status: 'accepted',
      driverId: null,
      responseTime: new Date(Date.now() - 20 * 60 * 1000), // 20 minutes ago
      notes: 'On my way'
    },
    estimatedFare: 15.25,
    distance: 1.8,
    duration: 10,
    notes: 'Business meeting - need to arrive on time',
    requestedAt: new Date(Date.now() - 25 * 60 * 1000), // 25 minutes ago
    acceptedAt: new Date(Date.now() - 20 * 60 * 1000), // 20 minutes ago
    startedAt: new Date(Date.now() - 5 * 60 * 1000) // 5 minutes ago
  },
  {
    rider: null,
    driver: null,
    pickupLocation: {
      address: 'Madison Square Garden, New York, NY',
      coordinates: {
        latitude: 40.7505,
        longitude: -73.9934
      }
    },
    destination: {
      address: 'Chelsea Market, New York, NY',
      coordinates: {
        latitude: 40.7421,
        longitude: -74.0049
      }
    },
    status: 'completed',
    driverResponse: {
      status: 'accepted',
      driverId: null,
      responseTime: new Date(Date.now() - 60 * 60 * 1000), // 1 hour ago
      notes: 'Great ride!'
    },
    estimatedFare: 16.80,
    actualFare: 17.50,
    distance: 2.1,
    duration: 14,
    notes: 'Event pickup',
    requestedAt: new Date(Date.now() - 90 * 60 * 1000), // 1.5 hours ago
    acceptedAt: new Date(Date.now() - 60 * 60 * 1000), // 1 hour ago
    startedAt: new Date(Date.now() - 45 * 60 * 1000), // 45 minutes ago
    completedAt: new Date(Date.now() - 30 * 60 * 1000) // 30 minutes ago
  },
  {
    rider: null,
    driver: null,
    pickupLocation: {
      address: 'High Line Park, New York, NY',
      coordinates: {
        latitude: 40.7479,
        longitude: -74.0048
      }
    },
    destination: {
      address: 'Washington Square Park, New York, NY',
      coordinates: {
        latitude: 40.7308,
        longitude: -73.9973
      }
    },
    status: 'rejected',
    driverResponse: {
      status: 'rejected',
      driverId: null,
      responseTime: new Date(Date.now() - 10 * 60 * 1000), // 10 minutes ago
      notes: 'Too far from my current location'
    },
    estimatedFare: 19.90,
    distance: 2.8,
    duration: 16,
    notes: 'Scenic route preferred',
    requestedAt: new Date(Date.now() - 12 * 60 * 1000), // 12 minutes ago
    rejectedAt: new Date(Date.now() - 10 * 60 * 1000) // 10 minutes ago
  }
];

// Sample payments data
const samplePayments = [
  {
    ride: null, // Will be set to actual ride ID
    rider: null, // Will be set to actual rider ID
    driver: null, // Will be set to actual driver ID
    amount: 17.50,
    paymentMethod: 'card',
    status: 'success',
    paymentDate: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
    notes: 'Event pickup payment'
  },
  {
    ride: null,
    rider: null,
    driver: null,
    amount: 24.80,
    paymentMethod: 'cash',
    status: 'success',
    paymentDate: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
    notes: 'Airport transfer'
  },
  {
    ride: null,
    rider: null,
    driver: null,
    amount: 31.20,
    paymentMethod: 'card',
    status: 'success',
    paymentDate: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
    notes: 'Business trip'
  }
];

// Clear existing data
const clearData = async () => {
  try {
    await User.deleteMany({});
    await Ride.deleteMany({});
    await Payment.deleteMany({});
    console.log('✅ Existing data cleared');
  } catch (error) {
    console.error('❌ Error clearing data:', error);
  }
};

// Seed users
const seedUsers = async () => {
  try {
    const createdUsers = await User.insertMany(sampleUsers);
    console.log(`✅ ${createdUsers.length} users created`);
    return createdUsers;
  } catch (error) {
    console.error('❌ Error creating users:', error);
    return [];
  }
};

// Seed rides
const seedRides = async (users) => {
  try {
    const riders = users.filter(user => user.role === 'rider');
    const drivers = users.filter(user => user.role === 'driver');
    
    // Update ride data with actual user IDs
    const ridesWithUsers = sampleRides.map((ride, index) => {
      const updatedRide = { ...ride };
      
      // Assign riders in rotation
      updatedRide.rider = riders[index % riders.length]._id;
      
      // Assign drivers for accepted/completed rides
      if (['accepted', 'in_progress', 'completed'].includes(ride.status)) {
        updatedRide.driver = drivers[0]._id; // Use first driver
        if (ride.driverResponse) {
          updatedRide.driverResponse.driverId = drivers[0]._id;
        }
      }
      
      return updatedRide;
    });
    
    const createdRides = await Ride.insertMany(ridesWithUsers);
    console.log(`✅ ${createdRides.length} rides created`);
    return createdRides;
  } catch (error) {
    console.error('❌ Error creating rides:', error);
    return [];
  }
};

// Seed payments
const seedPayments = async (users, rides) => {
  try {
    const riders = users.filter(user => user.role === 'rider');
    const drivers = users.filter(user => user.role === 'driver');
    const completedRides = rides.filter(ride => ride.status === 'completed');
    
    if (completedRides.length === 0) {
      console.log('⚠️  No completed rides found for payments');
      return [];
    }
    
    // Update payment data with actual user and ride IDs
    const paymentsWithUsers = samplePayments.map((payment, index) => {
      const updatedPayment = { ...payment };
      
      // Assign to completed rides in rotation
      const rideIndex = index % completedRides.length;
      updatedPayment.ride = completedRides[rideIndex]._id;
      updatedPayment.rider = completedRides[rideIndex].rider;
      updatedPayment.driver = completedRides[rideIndex].driver;
      
      return updatedPayment;
    });
    
    const createdPayments = await Payment.insertMany(paymentsWithUsers);
    console.log(`✅ ${createdPayments.length} payments created`);
    return createdPayments;
  } catch (error) {
    console.error('❌ Error creating payments:', error);
    return [];
  }
};

// Main seeding function
const seedDatabase = async () => {
  try {
    console.log('🌱 Starting database seeding...');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');
    
    // Clear existing data
    await clearData();
    
    // Seed users
    const users = await seedUsers();
    
    // Seed rides
    let rides = [];
    if (users.length > 0) {
      rides = await seedRides(users);
    }
    
    // Seed payments
    let payments = [];
    if (users.length > 0 && rides.length > 0) {
      payments = await seedPayments(users, rides);
    }
    
    console.log('🎉 Database seeding completed successfully!');
    
    // Display summary
    const userCount = await User.countDocuments();
    const rideCount = await Ride.countDocuments();
    const paymentCount = await Payment.countDocuments();
    
    console.log('\n📊 Database Summary:');
    console.log(`👥 Users: ${userCount}`);
    console.log(`🚗 Rides: ${rideCount}`);
    console.log(`💳 Payments: ${paymentCount}`);
    
    // Display sample users
    console.log('\n👤 Sample Users:');
    const allUsers = await User.find().select('firstName lastName email role');
    allUsers.forEach(user => {
      console.log(`  ${user.firstName} ${user.lastName} (${user.email}) - ${user.role}`);
    });
    
    // Display sample rides
    console.log('\n🚗 Sample Rides:');
    const allRides = await Ride.find().select('status pickupLocation destination estimatedFare');
    allRides.forEach(ride => {
      console.log(`  ${ride.status}: ${ride.pickupLocation.address} → ${ride.destination.address} ($${ride.estimatedFare})`);
    });
    
    // Display sample payments
    if (payments.length > 0) {
      console.log('\n💳 Sample Payments:');
      const allPayments = await Payment.find().select('amount paymentMethod status');
      allPayments.forEach(payment => {
        console.log(`  $${payment.amount} - ${payment.paymentMethod} (${payment.status})`);
      });
    }
    
  } catch (error) {
    console.error('❌ Seeding failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB');
  }
};

// Run seeding if this file is executed directly
if (require.main === module) {
  seedDatabase();
}

module.exports = { seedDatabase, clearData, seedUsers, seedRides, seedPayments };
