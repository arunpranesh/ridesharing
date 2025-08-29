/**
 * Seed Ride Types
 * Script to populate the database with initial ride types
 */

require('dotenv').config();
const mongoose = require('mongoose');
const RideType = require('../models/RideType');

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('MongoDB connected for seeding ride types'))
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

// Define ride types
const rideTypes = [
  {
    name: 'bike',
    displayName: 'Bike',
    description: 'Quick and affordable bike ride for one person',
    basePrice: 5,
    pricePerKm: 1.2,
    pricePerMinute: 0.1,
    capacity: 1,
    icon: 'motorcycle'
  },
  {
    name: 'auto',
    displayName: 'Auto',
    description: 'Three-wheeler auto rickshaw for short trips',
    basePrice: 7,
    pricePerKm: 1.5,
    pricePerMinute: 0.15,
    capacity: 3,
    icon: 'auto'
  },
  {
    name: 'mini',
    displayName: 'Mini Car',
    description: 'Compact car for economic rides',
    basePrice: 10,
    pricePerKm: 2,
    pricePerMinute: 0.2,
    capacity: 4,
    icon: 'car-small'
  },
  {
    name: 'sedan',
    displayName: 'Sedan',
    description: 'Comfortable sedan for regular trips',
    basePrice: 15,
    pricePerKm: 2.5,
    pricePerMinute: 0.25,
    capacity: 4,
    icon: 'car'
  },
  {
    name: 'premium',
    displayName: 'Premium',
    description: 'Luxury car for premium experience',
    basePrice: 25,
    pricePerKm: 3.5,
    pricePerMinute: 0.35,
    capacity: 4,
    icon: 'car-luxury'
  }
];

// Seed function
async function seedRideTypes() {
  try {
    // Clear existing ride types
    await RideType.deleteMany({});
    console.log('Cleared existing ride types');

    // Insert new ride types
    const createdRideTypes = await RideType.insertMany(rideTypes);
    console.log(`Created ${createdRideTypes.length} ride types`);

    // Log created ride types
    createdRideTypes.forEach(type => {
      console.log(`- ${type.displayName} (${type.name}): $${type.basePrice} base + $${type.pricePerKm}/km + $${type.pricePerMinute}/min`);
    });

    console.log('Ride types seeding completed successfully');
  } catch (error) {
    console.error('Error seeding ride types:', error);
  } finally {
    // Close the connection
    mongoose.connection.close();
    console.log('MongoDB connection closed');
  }
}

// Run the seed function
seedRideTypes();