import React from 'react';
import { calculateFare } from '../utils/rideCalculations';
import './RideOptions.css';

const RideOptions = ({ selectedRide, onRideSelect, isLoading, distance, duration }) => {
  const rideTypes = [
    {
      id: 'bike',
      name: 'Bike',
      icon: '🛵',
      basePrice: 2.5,
      pricePerKm: 1.2,
      eta: Math.floor(duration * 0.8),
      description: 'Quick & Affordable',
      features: ['Up to 1 passenger', 'Light luggage', 'Quick pickup'],
      color: '#28a745'
    },
    {
      id: 'auto',
      name: 'Auto',
      icon: '🛺',
      basePrice: 3.5,
      pricePerKm: 1.5,
      eta: Math.floor(duration * 0.9),
      description: 'Perfect for Short Trips',
      features: ['Up to 3 passengers', 'Medium luggage', 'Good for traffic'],
      color: '#fd7e14'
    },
    {
      id: 'mini',
      name: 'Mini',
      icon: '🚗',
      basePrice: 4.5,
      pricePerKm: 1.8,
      eta: duration,
      description: 'Most Popular Choice',
      features: ['Up to 4 passengers', 'Heavy luggage', 'AC comfort'],
      color: '#007bff'
    },
    {
      id: 'premium',
      name: 'Premium',
      icon: '🚙',
      basePrice: 6.0,
      pricePerKm: 2.2,
      eta: Math.floor(duration * 1.1),
      description: 'Luxury & Comfort',
      features: ['Up to 6 passengers', 'Premium vehicles', 'Priority pickup'],
      color: '#6f42c1'
    }
  ];

  const handleRideSelect = (ride) => {
    if (!isLoading) {
      onRideSelect(ride);
    }
  };

  if (isLoading) {
    return (
      <div className="ride-options-loading">
        <div className="loading-spinner"></div>
        <p>Calculating ride options...</p>
      </div>
    );
  }

  return (
    <div className="ride-options-container">
      <div className="ride-options-grid">
        {rideTypes.map((ride) => {
          const estimatedFare = calculateFare(
            ride.basePrice,
            ride.pricePerKm,
            distance,
            1.0 // No surge for now
          );

          const isSelected = selectedRide && selectedRide.id === ride.id;

          return (
            <div
              key={ride.id}
              className={`ride-option-card ${isSelected ? 'selected' : ''}`}
              onClick={() => handleRideSelect({
                ...ride,
                estimatedFare: Math.round(estimatedFare * 100) / 100,
                eta: ride.eta
              })}
            >
              <div className="ride-option-header">
                <div className="ride-icon" style={{ backgroundColor: ride.color }}>
                  {ride.icon}
                </div>
                <div className="ride-info">
                  <h3 className="ride-name">{ride.name}</h3>
                  <p className="ride-description">{ride.description}</p>
                </div>
                <div className="ride-price">
                  <span className="price-amount">${estimatedFare}</span>
                  <span className="price-label">Est. Fare</span>
                </div>
              </div>

              <div className="ride-option-details">
                <div className="ride-meta">
                  <div className="meta-item">
                    <span className="meta-icon">⏱️</span>
                    <span className="meta-text">{ride.eta} min</span>
                  </div>
                  <div className="meta-item">
                    <span className="meta-icon">👥</span>
                    <span className="meta-text">{ride.features[0]}</span>
                  </div>
                </div>

                <div className="ride-features">
                  {ride.features.map((feature, index) => (
                    <span key={index} className="feature-tag">
                      {feature}
                    </span>
                  ))}
                </div>
              </div>

              {isSelected && (
                <div className="selection-indicator">
                  <span className="checkmark">✓</span>
                  <span className="selected-text">Selected</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="ride-options-footer">
        <div className="fare-breakdown">
          <span className="breakdown-icon">💰</span>
          <span className="breakdown-text">Fares include all taxes and fees</span>
        </div>
        <div className="cancellation-policy">
          <span className="policy-icon">ℹ️</span>
          <span className="policy-text">Free cancellation within 2 minutes</span>
        </div>
      </div>
    </div>
  );
};

export default RideOptions;
