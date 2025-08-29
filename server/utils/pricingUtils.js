/**
 * Pricing Utilities
 * Handles distance calculation, fare estimation, and pricing logic
 */

/**
 * Calculate distance between two points using Haversine formula
 * @param {number} lat1 - Latitude of first point
 * @param {number} lon1 - Longitude of first point
 * @param {number} lat2 - Latitude of second point
 * @param {number} lon2 - Longitude of second point
 * @returns {number} Distance in kilometers
 */
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  const distance = R * c;
  
  return Math.round(distance * 10) / 10; // Round to 1 decimal place
};

/**
 * Calculate travel time based on distance and traffic conditions
 * @param {number} distance - Distance in kilometers
 * @param {string} trafficCondition - Traffic condition ('low', 'normal', 'high')
 * @returns {number} Travel time in minutes
 */
const calculateTravelTime = (distance, trafficCondition = 'normal') => {
  const baseSpeed = 30; // Base speed in km/h
  const trafficMultipliers = {
    low: 1.2,    // 20% faster
    normal: 1.0, // Normal speed
    high: 0.6    // 40% slower
  };
  
  const effectiveSpeed = baseSpeed * trafficMultipliers[trafficCondition];
  const timeInHours = distance / effectiveSpeed;
  const timeInMinutes = timeInHours * 60;
  
  return Math.round(timeInMinutes);
};

/**
 * Calculate fare based on distance and ride type pricing
 * @param {number} distance - Distance in kilometers
 * @param {number} basePrice - Base fare for the ride type
 * @param {number} pricePerKm - Price per kilometer
 * @returns {number} Total fare
 */
const calculateFare = (distance, basePrice, pricePerKm) => {
  const distanceFare = distance * pricePerKm;
  const totalFare = basePrice + distanceFare;
  
  return Math.round(totalFare * 100) / 100; // Round to 2 decimal places
};

/**
 * Get random traffic condition for simulation
 * @returns {string} Traffic condition
 */
const getTrafficCondition = () => {
  const conditions = ['low', 'normal', 'high'];
  const weights = [0.2, 0.6, 0.2]; // 20% low, 60% normal, 20% high
  
  const random = Math.random();
  let cumulativeWeight = 0;
  
  for (let i = 0; i < conditions.length; i++) {
    cumulativeWeight += weights[i];
    if (random <= cumulativeWeight) {
      return conditions[i];
    }
  }
  
  return 'normal';
};

/**
 * Calculate surge multiplier based on demand
 * @param {string} trafficCondition - Current traffic condition
 * @returns {number} Surge multiplier
 */
const calculateSurgeMultiplier = (trafficCondition) => {
  const surgeMultipliers = {
    low: 1.0,    // No surge
    normal: 1.1, // 10% surge
    high: 1.3    // 30% surge
  };
  
  return surgeMultipliers[trafficCondition] || 1.0;
};

/**
 * Calculate total fare with surge pricing
 * @param {number} baseFare - Base fare
 * @param {string} trafficCondition - Traffic condition
 * @returns {number} Total fare with surge
 */
const calculateFareWithSurge = (baseFare, trafficCondition) => {
  const surgeMultiplier = calculateSurgeMultiplier(trafficCondition);
  return Math.round(baseFare * surgeMultiplier * 100) / 100;
};

/**
 * Estimate ride cost breakdown
 * @param {Object} rideType - Ride type object with pricing
 * @param {number} distance - Distance in kilometers
 * @param {string} trafficCondition - Traffic condition
 * @returns {Object} Fare breakdown
 */
const estimateFareBreakdown = (rideType, distance, trafficCondition = 'normal') => {
  const baseFare = rideType.basePrice;
  const distanceFare = distance * rideType.pricePerKm;
  const subtotal = baseFare + distanceFare;
  const surgeMultiplier = calculateSurgeMultiplier(trafficCondition);
  const surgeAmount = subtotal * (surgeMultiplier - 1);
  const totalFare = subtotal + surgeAmount;
  
  return {
    baseFare,
    distanceFare: Math.round(distanceFare * 100) / 100,
    subtotal: Math.round(subtotal * 100) / 100,
    surgeMultiplier,
    surgeAmount: Math.round(surgeAmount * 100) / 100,
    totalFare: Math.round(totalFare * 100) / 100
  };
};

/**
 * Calculate driver earnings (after platform commission)
 * @param {number} totalFare - Total fare
 * @param {number} commissionRate - Platform commission rate (default 20%)
 * @returns {Object} Earnings breakdown
 */
const calculateDriverEarnings = (totalFare, commissionRate = 0.2) => {
  const platformCommission = totalFare * commissionRate;
  const driverEarnings = totalFare - platformCommission;
  
  return {
    totalFare,
    platformCommission: Math.round(platformCommission * 100) / 100,
    driverEarnings: Math.round(driverEarnings * 100) / 100,
    commissionRate: commissionRate * 100
  };
};

/**
 * Validate coordinates
 * @param {number} latitude - Latitude
 * @param {number} longitude - Longitude
 * @returns {boolean} True if coordinates are valid
 */
const validateCoordinates = (latitude, longitude) => {
  return (
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    latitude >= -90 && latitude <= 90 &&
    longitude >= -180 && longitude <= 180
  );
};

/**
 * Calculate estimated pickup time based on driver location
 * @param {Object} driverLocation - Driver's current location
 * @param {Object} pickupLocation - Pickup location
 * @param {string} trafficCondition - Traffic condition
 * @returns {number} Estimated pickup time in minutes
 */
const calculatePickupTime = (driverLocation, pickupLocation, trafficCondition = 'normal') => {
  if (!driverLocation || !pickupLocation) {
    return 5; // Default 5 minutes if location not available
  }
  
  const distance = calculateDistance(
    driverLocation.latitude,
    driverLocation.longitude,
    pickupLocation.coordinates.latitude,
    pickupLocation.coordinates.longitude
  );
  
  return calculateTravelTime(distance, trafficCondition);
};

/**
 * Get fare estimate for different ride types
 * @param {Array} rideTypes - Available ride types
 * @param {number} distance - Distance in kilometers
 * @param {string} trafficCondition - Traffic condition
 * @returns {Array} Fare estimates for each ride type
 */
const getFareEstimates = (rideTypes, distance, trafficCondition = 'normal') => {
  return rideTypes.map(rideType => {
    const breakdown = estimateFareBreakdown(rideType, distance, trafficCondition);
    return {
      rideTypeId: rideType._id,
      rideTypeName: rideType.name,
      estimatedFare: breakdown.totalFare,
      breakdown,
      estimatedTime: calculateTravelTime(distance, trafficCondition)
    };
  });
};

module.exports = {
  calculateDistance,
  calculateTravelTime,
  calculateFare,
  getTrafficCondition,
  calculateSurgeMultiplier,
  calculateFareWithSurge,
  estimateFareBreakdown,
  calculateDriverEarnings,
  validateCoordinates,
  calculatePickupTime,
  getFareEstimates
};