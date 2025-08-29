import React, { useState, useEffect } from 'react';
import './BookingConfirmation.css';

const BookingConfirmation = ({ rideData, onConfirm, onCancel, onBack }) => {
  const [driverInfo, setDriverInfo] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [countdown, setCountdown] = useState(10);

  useEffect(() => {
    // Simulate driver assignment
    const timer = setTimeout(() => {
      setDriverInfo({
        name: 'Rajesh Kumar',
        rating: 4.8,
        vehicleNumber: 'DL 01 AB 1234',
        vehicleModel: 'Swift Dzire',
        phone: '+91 98765 43210',
        eta: rideData.eta,
        photo: '👨‍💼'
      });
      setIsLoading(false);
    }, 2000);

    return () => clearTimeout(timer);
  }, [rideData.eta]);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleConfirm = () => {
    onConfirm(rideData);
  };

  const handleCancel = () => {
    if (countdown > 0) {
      onCancel();
    }
  };

  const handleBack = () => {
    onBack();
  };

  if (isLoading) {
    return (
      <div className="booking-confirmation">
        <div className="confirmation-header">
          <button className="back-btn" onClick={handleBack}>
            <span className="back-icon">←</span>
            Back
          </button>
          <h2>Finding your driver...</h2>
        </div>
        
        <div className="loading-section">
          <div className="loading-animation">
            <div className="searching-dots">
              <span></span>
              <span></span>
              <span></span>
            </div>
          </div>
          <p className="loading-text">Searching for nearby drivers</p>
          <div className="searching-info">
            <span className="info-icon">🔍</span>
            <span>Looking for drivers in your area</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="booking-confirmation">
      {/* Header */}
      <div className="confirmation-header">
        <button className="back-btn" onClick={handleBack}>
          <span className="back-icon">←</span>
          Back
        </button>
        <h2>Driver Found! 🎉</h2>
      </div>

      {/* Trip Summary */}
      <div className="trip-summary-section">
        <div className="summary-header">
          <span className="summary-icon">🛣️</span>
          <span className="summary-title">Trip Summary</span>
        </div>
        
        <div className="route-info">
          <div className="route-point pickup">
            <div className="point-icon pickup-icon">🚗</div>
            <div className="point-details">
              <span className="point-label">Pickup</span>
              <span className="point-address">{rideData.pickupLocation.address}</span>
            </div>
          </div>
          
          <div className="route-line"></div>
          
          <div className="route-point destination">
            <div className="point-icon destination-icon">🎯</div>
            <div className="point-details">
              <span className="point-label">Destination</span>
              <span className="point-address">{rideData.destination.address}</span>
            </div>
          </div>
        </div>

        <div className="trip-details">
          <div className="detail-item">
            <span className="detail-icon">📏</span>
            <span className="detail-label">Distance</span>
            <span className="detail-value">{rideData.distance.toFixed(1)} km</span>
          </div>
          <div className="detail-item">
            <span className="detail-icon">⏱️</span>
            <span className="detail-label">Duration</span>
            <span className="detail-value">{rideData.duration} min</span>
          </div>
          <div className="detail-item">
            <span className="detail-icon">💰</span>
            <span className="detail-label">Fare</span>
            <span className="detail-value">${rideData.estimatedFare}</span>
          </div>
        </div>
      </div>

      {/* Driver Information */}
      <div className="driver-section">
        <div className="driver-header">
          <span className="driver-icon">👨‍💼</span>
          <span className="driver-title">Your Driver</span>
        </div>
        
        <div className="driver-card">
          <div className="driver-info">
            <div className="driver-photo">{driverInfo.photo}</div>
            <div className="driver-details">
              <h3 className="driver-name">{driverInfo.name}</h3>
              <div className="driver-rating">
                <span className="stars">⭐⭐⭐⭐⭐</span>
                <span className="rating-text">{driverInfo.rating}</span>
              </div>
            </div>
          </div>
          
          <div className="vehicle-info">
            <div className="vehicle-details">
              <span className="vehicle-model">{driverInfo.vehicleModel}</span>
              <span className="vehicle-number">{driverInfo.vehicleNumber}</span>
            </div>
            <button className="call-driver-btn">
              <span className="call-icon">📞</span>
              Call
            </button>
          </div>
        </div>
      </div>

      {/* Ride Details */}
      <div className="ride-details-section">
        <div className="ride-type-info">
          <span className="ride-icon">{rideData.rideTypeName === 'Bike' ? '🛵' : 
                                      rideData.rideTypeName === 'Auto' ? '🛺' : 
                                      rideData.rideTypeName === 'Mini' ? '🚗' : '🚙'}</span>
          <span className="ride-name">{rideData.rideTypeName}</span>
        </div>
        
        <div className="eta-info">
          <span className="eta-icon">⏰</span>
          <span className="eta-text">Arriving in {driverInfo.eta} minutes</span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="action-buttons">
        <button className="confirm-btn" onClick={handleConfirm}>
          <span className="btn-icon">✅</span>
          Confirm Ride
        </button>
        
        {countdown > 0 ? (
          <button className="cancel-btn" onClick={handleCancel} disabled>
            <span className="btn-icon">❌</span>
            Cancel ({countdown}s)
          </button>
        ) : (
          <button className="cancel-btn" onClick={handleCancel}>
            <span className="btn-icon">❌</span>
            Cancel Ride
          </button>
        )}
      </div>

      {/* Additional Info */}
      <div className="additional-info">
        <div className="info-item">
          <span className="info-icon">🛡️</span>
          <span className="info-text">Your ride is insured</span>
        </div>
        <div className="info-item">
          <span className="info-icon">📱</span>
          <span className="info-text">Track your ride in real-time</span>
        </div>
        <div className="info-item">
          <span className="info-icon">💳</span>
          <span className="info-text">Cashless payment available</span>
        </div>
      </div>
    </div>
  );
};

export default BookingConfirmation;
