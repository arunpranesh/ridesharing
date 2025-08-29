// Utility functions for ride calculations

// Calculate distance between two coordinates using Haversine formula
export const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c; // Distance in kilometers
};

// Calculate estimated travel time based on distance and traffic conditions
export const calculateTravelTime = (distance, trafficCondition = 'normal') => {
  const baseSpeed = 30; // Base speed in km/h for city driving
  const trafficMultipliers = {
    low: 1.2,      // 20% faster
    normal: 1.0,   // Normal speed
    high: 0.7,     // 30% slower due to traffic
    severe: 0.5    // 50% slower due to severe traffic
  };
  
  const effectiveSpeed = baseSpeed * trafficMultipliers[trafficCondition];
  const timeInHours = distance / effectiveSpeed;
  return Math.round(timeInHours * 60); // Return time in minutes
};

// Calculate fare based on ride type, distance, and time
export const calculateFare = (rideType, distance, duration, surgeMultiplier = 1.0) => {
  const baseFares = {
    bike: { base: 2.5, perKm: 1.2, perMinute: 0.1, minFare: 5.0 },
    auto: { base: 3.0, perKm: 1.5, perMinute: 0.12, minFare: 6.0 },
    mini: { base: 4.0, perKm: 2.0, perMinute: 0.15, minFare: 8.0 },
    premium: { base: 6.0, perKm: 3.0, perMinute: 0.25, minFare: 12.0 }
  };

  const rates = baseFares[rideType] || baseFares.mini;
  
  let fare = rates.base + (rates.perKm * distance) + (rates.perMinute * duration);
  fare = fare * surgeMultiplier;
  
  // Apply minimum fare
  fare = Math.max(fare, rates.minFare);
  
  // Round to 2 decimal places
  return Math.round(fare * 100) / 100;
};

// Calculate ETA based on ride type and current conditions
export const calculateETA = (rideType, distance, trafficCondition = 'normal') => {
  const basePickupTime = {
    bike: 3,    // 3 minutes
    auto: 5,    // 5 minutes
    mini: 8,    // 8 minutes
    premium: 10  // 10 minutes
  };
  
  const pickupTime = basePickupTime[rideType] || 8;
  const travelTime = calculateTravelTime(distance, trafficCondition);
  
  return pickupTime + travelTime;
};

// Get ride type information
export const getRideTypeInfo = (rideType) => {
  const rideTypes = {
    bike: {
      name: 'Bike',
      icon: '🛵',
      description: 'Affordable 2-wheeler rides',
      maxPassengers: 1,
      features: ['Affordable', 'Quick pickup', 'Ideal for short trips'],
      restrictions: ['Max 1 passenger', 'Small luggage only']
    },
    auto: {
      name: 'Auto',
      icon: '🛺',
      description: '3-wheeler auto rickshaw',
      maxPassengers: 3,
      features: ['Budget-friendly', 'Good for 3 passengers', 'Quick pickup'],
      restrictions: ['Limited luggage space', 'Open vehicle']
    },
    mini: {
      name: 'Mini',
      icon: '🚗',
      description: 'Compact 4-seater car',
      maxPassengers: 4,
      features: ['Comfortable', 'AC available', 'Good for families'],
      restrictions: ['Standard luggage', 'City driving optimized']
    },
    premium: {
      name: 'Premium',
      icon: '🚙',
      description: 'Luxury sedan with premium features',
      maxPassengers: 4,
      features: ['Premium comfort', 'Professional driver', 'Luxury experience'],
      restrictions: ['Premium pricing', 'Advance booking recommended']
    }
  };
  
  return rideTypes[rideType] || rideTypes.mini;
};

// Calculate surge pricing based on demand and time
export const calculateSurgeMultiplier = (demandLevel, timeOfDay) => {
  let multiplier = 1.0;
  
  // Time-based surge (rush hours)
  const hour = new Date().getHours();
  if ((hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 19)) {
    multiplier *= 1.2; // 20% surge during rush hours
  }
  
  // Demand-based surge
  switch (demandLevel) {
    case 'low':
      multiplier *= 0.9; // 10% discount
      break;
    case 'normal':
      multiplier *= 1.0; // No change
      break;
    case 'high':
      multiplier *= 1.3; // 30% surge
      break;
    case 'severe':
      multiplier *= 1.5; // 50% surge
      break;
    default:
      multiplier *= 1.0;
  }
  
  return Math.round(multiplier * 100) / 100;
};

// Get traffic condition based on time and location
export const getTrafficCondition = (timeOfDay, location) => {
  const hour = new Date().getHours();
  
  // Rush hour traffic
  if ((hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 19)) {
    return 'high';
  }
  
  // Late night - low traffic
  if (hour >= 22 || hour <= 5) {
    return 'low';
  }
  
  // Weekend traffic
  const dayOfWeek = new Date().getDay();
  if (dayOfWeek === 0 || dayOfWeek === 6) { // Sunday or Saturday
    return 'normal';
  }
  
  return 'normal';
};

// Format price for display
export const formatPrice = (price) => {
  return `$${price.toFixed(2)}`;
};

// Format time for display
export const formatTime = (minutes) => {
  if (minutes < 60) {
    return `${minutes} min`;
  } else {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}min`;
  }
};

// Format distance for display
export const formatDistance = (distance) => {
  if (distance < 1) {
    return `${(distance * 1000).toFixed(0)} m`;
  } else {
    return `${distance.toFixed(1)} km`;
  }
};
