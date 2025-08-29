

import React, { useState, useCallback } from 'react';
import RideOptions from './RideOptions';
import BookingConfirmation from './BookingConfirmation';
import { 
  calculateDistance, 
  calculateTravelTime, 
  calculateFare,
  getTrafficCondition,
  calculateSurgeMultiplier
} from '../utils/rideCalculations';
import './EnhancedRideBooking.css';

const EnhancedRideBooking = ({ onRideRequest }) => {
  const [pickupLocation, setPickupLocation] = useState('');
  const [dropLocation, setDropLocation] = useState('');
  const [selectedRide, setSelectedRide] = useState(null);
  const [tripDetails, setTripDetails] = useState({
    distance: 0,
    duration: 0,
    trafficCondition: 'normal'
  });
  const [isCalculating, setIsCalculating] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [confirmedRideData, setConfirmedRideData] = useState(null);

  // Handle pickup location input change
  const handlePickupChange = (e) => {
    setPickupLocation(e.target.value);
    // Clear trip details when pickup changes
    setTripDetails({ distance: 0, duration: 0, trafficCondition: 'normal' });
    setSelectedRide(null);
  };

  // Handle drop location input change
  const handleDropChange = (e) => {
    setDropLocation(e.target.value);
    // Clear trip details when drop changes
    setTripDetails({ distance: 0, duration: 0, trafficCondition: 'normal' });
    setSelectedRide(null);
  };

  // Calculate route when both locations are entered
  const calculateRoute = useCallback(async () => {
    if (!pickupLocation.trim() || !dropLocation.trim()) return;
    
    setIsCalculating(true);
    
    try {
      // Simulate coordinates (in real app, these would come from geocoding)
      const mockPickupCoords = { lat: 40.7128, lng: -74.0060 };
      const mockDropCoords = { lat: 40.7589, lng: -73.9851 };
      
      // Calculate distance
      const distance = calculateDistance(
        mockPickupCoords.lat,
        mockPickupCoords.lng,
        mockDropCoords.lat,
        mockDropCoords.lng
      );
      
      // Get traffic condition
      const trafficCondition = getTrafficCondition();
      
      // Calculate travel time
      const duration = calculateTravelTime(distance, trafficCondition);
      
      // Calculate surge multiplier
      const surgeMultiplier = calculateSurgeMultiplier('normal');
      
      setTripDetails({
        distance,
        duration,
        trafficCondition,
        surgeMultiplier
      });
      
      // Clear selected ride to force user to choose again
      setSelectedRide(null);
      
    } catch (error) {
      console.error('Error calculating route:', error);
    } finally {
      setIsCalculating(false);
    }
  }, [pickupLocation, dropLocation]);

  // Handle ride type selection
  const handleRideSelect = useCallback((ride) => {
    setSelectedRide(ride);
  }, []);

  // Handle ride request submission
  const handleRideRequest = useCallback(async () => {
    if (!pickupLocation.trim() || !dropLocation.trim() || !selectedRide) {
      alert('Please fill in pickup location, drop location, and select a ride type');
      return;
    }

    const rideData = {
      pickupLocation: {
        address: pickupLocation,
        coordinates: { lat: 40.7128, lng: -74.0060 } // Mock coordinates
      },
      destination: {
        address: dropLocation,
        coordinates: { lat: 40.7589, lng: -73.9851 } // Mock coordinates
      },
      rideType: selectedRide.id,
      rideTypeName: selectedRide.name,
      estimatedFare: selectedRide.estimatedFare,
      eta: selectedRide.eta,
      distance: tripDetails.distance,
      duration: tripDetails.duration,
      trafficCondition: tripDetails.trafficCondition,
      surgeMultiplier: tripDetails.surgeMultiplier,
      requestedAt: new Date().toISOString()
    };

    // Show confirmation page
    setConfirmedRideData(rideData);
    setShowConfirmation(true);
  }, [pickupLocation, dropLocation, selectedRide, tripDetails]);

  // Handle booking confirmation
  const handleConfirmBooking = async (rideData) => {
    try {
      if (onRideRequest) {
        await onRideRequest(rideData);
      }
      
      // Reset form after successful submission
      setPickupLocation('');
      setDropLocation('');
      setSelectedRide(null);
      setTripDetails({ distance: 0, duration: 0, trafficCondition: 'normal' });
      setShowConfirmation(false);
      setConfirmedRideData(null);
      
      alert('Ride request submitted successfully!');
    } catch (error) {
      console.error('Error submitting ride request:', error);
      alert('Failed to submit ride request. Please try again.');
    }
  };

  // Handle booking cancellation
  const handleCancelBooking = () => {
    setShowConfirmation(false);
    setConfirmedRideData(null);
  };

  // Handle back to booking
  const handleBackToBooking = () => {
    setShowConfirmation(false);
    setConfirmedRideData(null);
  };

  // Show confirmation page if ride is selected
  if (showConfirmation && confirmedRideData) {
    return (
      <BookingConfirmation
        rideData={confirmedRideData}
        onConfirm={handleConfirmBooking}
        onCancel={handleCancelBooking}
        onBack={handleBackToBooking}
      />
    );
  }

  return (
    <div className="enhanced-ride-booking">
      <div className="booking-left">
        <div className="booking-header">
          <h2>Book Your Ride</h2>
          <p>Enter pickup and drop locations to see available ride options</p>
        </div>

        <div className="booking-content">
          {/* Location Selection Section */}
          <div className="location-section">
            <div className="location-inputs">
              <div className="location-input-group">
                <label className="location-label">
                  <span className="label-icon">📍</span>
                  Pickup Location
                </label>
                <input
                  type="text"
                  className="location-input"
                  placeholder="Enter pickup address..."
                  value={pickupLocation}
                  onChange={handlePickupChange}
                  onBlur={calculateRoute}
                />
              </div>

              <div className="location-input-group">
                <label className="location-label">
                  <span className="label-icon">🎯</span>
                  Drop Location
                </label>
                <input
                  type="text"
                  className="location-input"
                  placeholder="Enter destination address..."
                  value={dropLocation}
                  onChange={handleDropChange}
                  onBlur={calculateRoute}
                />
              </div>
            </div>

            {/* Trip Summary */}
            {tripDetails.distance > 0 && (
              <div className="trip-summary-card">
                <div className="trip-info">
                  <div className="trip-distance">
                    <span className="info-icon">📏</span>
                    <span className="info-value">{tripDetails.distance.toFixed(1)} km</span>
                  </div>
                  <div className="trip-duration">
                    <span className="info-icon">⏱️</span>
                    <span className="info-value">{Math.floor(tripDetails.duration)} min</span>
                  </div>
                  <div className="trip-traffic">
                    <span className="info-icon">🚦</span>
                    <span className="info-value">
                      {tripDetails.trafficCondition === 'high' ? 'Heavy Traffic' : 
                       tripDetails.trafficCondition === 'low' ? 'Light Traffic' : 'Normal Traffic'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="booking-right">
        {/* Ride Options Section */}
        {tripDetails.distance > 0 ? (
          <div className="ride-options-section">
            <RideOptions
              selectedRide={selectedRide}
              onRideSelect={handleRideSelect}
              isLoading={isCalculating}
              distance={tripDetails.distance}
              duration={tripDetails.duration}
            />
          </div>
        ) : (
          <div className="ride-options-placeholder tab-content">
            <h3>Choose a ride</h3>
            <p>Enter pickup and destination to see available ride types and fares.</p>
          </div>
        )}

        {/* Book Ride Button */}
        {selectedRide && (
          <div className="booking-actions">
            <button
              className="book-ride-btn"
              onClick={handleRideRequest}
              disabled={!pickupLocation.trim() || !dropLocation.trim() || !selectedRide}
            >
              <span className="btn-icon">🚗</span>
              Book {selectedRide.name} - ${selectedRide.estimatedFare}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default EnhancedRideBooking;
