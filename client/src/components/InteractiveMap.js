import React, { useState, useEffect, useRef } from 'react';
import './InteractiveMap.css';

const InteractiveMap = ({ 
  onPickupSelect, 
  onDropSelect, 
  pickupLocation, 
  dropLocation,
  onCalculateRoute 
}) => {
  const [currentLocation, setCurrentLocation] = useState(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const mapRef = useRef(null);

  useEffect(() => {
    // Get current location on component mount
    getCurrentLocation();
  }, []);

  const getCurrentLocation = () => {
    setIsLoadingLocation(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setCurrentLocation({ lat: latitude, lng: longitude });
          setIsLoadingLocation(false);
        },
        (error) => {
          console.error('Error getting location:', error);
          setIsLoadingLocation(false);
          // Set default location (New York City)
          setCurrentLocation({ lat: 40.7128, lng: -74.0060 });
        }
      );
    } else {
      setIsLoadingLocation(false);
      // Set default location if geolocation is not supported
      setCurrentLocation({ lat: 40.7128, lng: -74.0060 });
    }
  };

  const handleMapClick = (event) => {
    // This would integrate with actual map API
    // For now, we'll simulate map clicks
    const mockLocation = {
      lat: currentLocation.lat + (Math.random() - 0.5) * 0.01,
      lng: currentLocation.lng + (Math.random() - 0.5) * 0.01,
      address: `Location at ${Math.random().toFixed(4)}, ${Math.random().toFixed(4)}`
    };
    
    if (!pickupLocation) {
      onPickupSelect(mockLocation);
    } else if (!dropLocation) {
      onDropSelect(mockLocation);
      // Calculate route when both locations are set
      if (onCalculateRoute) {
        onCalculateRoute(pickupLocation, mockLocation);
      }
    }
  };

  const useCurrentLocation = () => {
    if (currentLocation) {
      onPickupSelect({
        ...currentLocation,
        address: 'Current Location'
      });
    }
  };

  return (
    <div className="interactive-map">
      <div className="map-container" ref={mapRef}>
        {/* Placeholder for actual map integration */}
        <div className="map-placeholder">
          <div className="map-overlay">
            <h3>Interactive Map</h3>
            <p>Click on the map to select pickup and drop locations</p>
            
            {currentLocation && (
              <div className="location-info">
                <p>📍 Current Location: {currentLocation.lat.toFixed(4)}, {currentLocation.lng.toFixed(4)}</p>
                <button 
                  className="current-location-btn"
                  onClick={useCurrentLocation}
                  disabled={!currentLocation}
                >
                  Use Current Location
                </button>
              </div>
            )}
            
            {pickupLocation && (
              <div className="pickup-marker">
                🚗 Pickup: {pickupLocation.address}
              </div>
            )}
            
            {dropLocation && (
              <div className="drop-marker">
                🎯 Drop: {dropLocation.address}
              </div>
            )}
            
            {/* Route Display */}
            {pickupLocation && dropLocation && (
              <div className="route-display">
                <div className="route-info">
                  <span className="route-icon">🛣️</span>
                  <span className="route-text">Route Available</span>
                </div>
                <div className="route-line-visual"></div>
              </div>
            )}
            
            <div className="map-instructions">
              <p>Click to set pickup location</p>
              {pickupLocation && <p>Click again to set drop location</p>}
            </div>
          </div>
          
          {/* Simulated map click area */}
          <div 
            className="map-click-area"
            onClick={handleMapClick}
            title="Click to select location"
          />
        </div>
      </div>
    </div>
  );
};

export default InteractiveMap;
