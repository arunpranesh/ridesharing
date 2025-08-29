/**
 * Rider Dashboard Component
 * Main dashboard for riders with ride search and booking functionality
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useRideContext } from '../context/RideContext';
import EnhancedRideBooking from '../components/EnhancedRideBooking';
import './Dashboard.css';
import './RoleBased.css';

const RiderDashboard = () => {
  const { user, logout } = useAuth();
  const { 
    availableDrivers, 
    allRides, 
    createRideRequest,
    getRiderRides 
  } = useRideContext();
  
  const [activeTab, setActiveTab] = useState('search');
  const [myRides, setMyRides] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load data on component mount
  useEffect(() => {
    loadMyRides();
  }, [allRides]);

  const loadMyRides = async () => {
    try {
      setIsLoading(true);
      // Get rides for current rider (using mock rider ID for now)
      const riderRides = getRiderRides('current_rider');
      setMyRides(riderRides);
    } catch (error) {
      console.error('Error loading rides:', error);
      setError('Failed to load ride history');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestRide = async (rideData) => {
    try {
      setIsLoading(true);
      setError(null);

      // Create ride request using context
      const newRide = createRideRequest(rideData);
      
      // Show success message
      alert('Ride requested successfully! Drivers will be notified.');
      
      return newRide;
    } catch (error) {
      console.error('Error requesting ride:', error);
      setError('Failed to request ride');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status) => {
    const colors = {
      requested: '#ffc107',
      accepted: '#17a2b8',
      in_progress: '#007bff',
      completed: '#28a745',
      cancelled: '#dc3545'
    };
    return colors[status] || '#6c757d';
  };

  const getStatusText = (status) => {
    const statusMap = {
      requested: 'Waiting for driver',
      accepted: 'Driver assigned',
      in_progress: 'Ride in progress',
      completed: 'Ride completed',
      cancelled: 'Ride cancelled'
    };
    return statusMap[status] || status;
  };

  return (
    <div className="dashboard-container rider-dashboard">
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-left">
          <div className="logo-section">
            <div className="logo-icon">🚗</div>
            <h1 className="logo-text">RIDEHUB</h1>
          </div>
        </div>
        <div className="header-center">
          <div className="role-chip">Rider</div>
        </div>
        <div className="header-right">
          <div className="user-profile">
            <div className="profile-avatar"><span>👤</span></div>
            <div className="profile-info">
              <span className="profile-name">{user?.fullName || 'Rider'}</span>
              <span className="profile-email">{user?.email || 'rider@example.com'}</span>
            </div>
            <button onClick={logout} className="logout-btn" title="Logout">🚪</button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="dashboard-main">
        <aside className="dashboard-sidebar">
          <nav className="sidebar-nav">
            <button
              className={`nav-item ${activeTab === 'search' ? 'active' : ''}`}
              onClick={() => setActiveTab('search')}
            >
              <span className="nav-icon">🔍</span>
              <span className="nav-text">Find Ride</span>
            </button>
            <button
              className={`nav-item ${activeTab === 'rides' ? 'active' : ''}`}
              onClick={() => setActiveTab('rides')}
            >
              <span className="nav-icon">🧾</span>
              <span className="nav-text">My Rides</span>
            </button>
            <button
              className={`nav-item ${activeTab === 'drivers' ? 'active' : ''}`}
              onClick={() => setActiveTab('drivers')}
            >
              <span className="nav-icon">👥</span>
              <span className="nav-text">Drivers</span>
            </button>
            <button
              className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              <span className="nav-icon">⚙️</span>
              <span className="nav-text">Profile</span>
            </button>
          </nav>
        </aside>

        <div className="dashboard-content">
          {activeTab === 'search' && (
            <div className="tab-content">
              <EnhancedRideBooking onRideRequest={handleRequestRide} />
            </div>
          )}

          {activeTab === 'rides' && (
            <div className="tab-content">
              <div className="rides-section">
                <h2>My Ride History</h2>
                {isLoading ? (
                  <div className="loading">Loading rides...</div>
                ) : myRides.length > 0 ? (
                  <div className="rides-grid">
                    {myRides.map((ride) => (
                      <div key={ride._id} className="ride-card">
                        <div className="ride-header">
                          <div className="ride-type">
                            <span className="ride-icon">
                              {ride.rideTypeName === 'Bike' ? '🛵' : 
                               ride.rideTypeName === 'Auto' ? '🛺' : 
                               ride.rideTypeName === 'Mini' ? '🚗' : '🚙'}
                            </span>
                            <span className="ride-name">{ride.rideTypeName}</span>
                          </div>
                          <div 
                            className="ride-status"
                            style={{ backgroundColor: getStatusColor(ride.status) }}
                          >
                            {getStatusText(ride.status)}
                          </div>
                        </div>
                        
                        <div className="ride-route">
                          <div className="route-point pickup">
                            <span className="point-icon">🚗</span>
                            <span className="point-address">{ride.pickupLocation.address}</span>
                          </div>
                          <div className="route-line"></div>
                          <div className="route-point destination">
                            <span className="point-icon">🎯</span>
                            <span className="point-address">{ride.destination.address}</span>
                          </div>
                        </div>
                        
                        <div className="ride-details">
                          <div className="detail-item">
                            <span className="detail-label">Fare</span>
                            <span className="detail-value">${ride.estimatedFare}</span>
                          </div>
                          <div className="detail-item">
                            <span className="detail-label">Requested</span>
                            <span className="detail-value">{formatDate(ride.requestedAt)}</span>
                          </div>
                          {ride.driver && (
                            <div className="detail-item">
                              <span className="detail-label">Driver</span>
                              <span className="detail-value">{ride.driver.name}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="no-rides">
                    <p>No rides yet. Book your first ride!</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'drivers' && (
            <div className="tab-content">
              <div className="drivers-section">
                <h2>Available Drivers</h2>
                <div className="drivers-grid">
                  {availableDrivers
                    .filter(driver => driver.isAvailable)
                    .map((driver) => (
                      <div key={driver._id} className="driver-card">
                        <div className="driver-photo">{driver.photo}</div>
                        <div className="driver-info">
                          <h3 className="driver-name">{driver.name}</h3>
                          <div className="driver-rating">
                            <span className="stars">⭐⭐⭐⭐⭐</span>
                            <span className="rating-text">{driver.rating}</span>
                          </div>
                          <div className="driver-vehicle">
                            <span className="vehicle-model">{driver.vehicle.model}</span>
                            <span className="vehicle-number">{driver.vehicle.number}</span>
                          </div>
                          <div className="driver-location">
                            <span className="location-icon">📍</span>
                            <span className="location-text">{driver.currentLocation}</span>
                          </div>
                        </div>
                        <div className="driver-status available">
                          Available
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="tab-content">
              <div className="profile-section">
                <h2>Profile</h2>
                <div className="profile-info">
                  <div className="profile-item">
                    <span className="profile-label">Name:</span>
                    <span className="profile-value">{user?.fullName || 'Rider'}</span>
                  </div>
                  <div className="profile-item">
                    <span className="profile-label">Email:</span>
                    <span className="profile-value">{user?.email || 'rider@example.com'}</span>
                  </div>
                  <div className="profile-item">
                    <span className="profile-label">Role:</span>
                    <span className="profile-value">Rider</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default RiderDashboard;
