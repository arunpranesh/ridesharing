/**
 * Modern Driver Dashboard Component
 * Redesigned with modern UI/UX and enhanced functionality
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useRideContext } from '../context/RideContext';
import './DriverDashboard.css';

const DriverDashboard = () => {
  const { user, logout } = useAuth();
  const { 
    availableRides, 
    allRides, 
    acceptRide, 
    startRide, 
    completeRide, 
    cancelRide,
    toggleDriverAvailability,
    getDriverRides
  } = useRideContext();
  
  const [activeTab, setActiveTab] = useState('overview');
  const [myRides, setMyRides] = useState([]);
  const [driverStats, setDriverStats] = useState({
    totalRides: 0,
    completedRides: 0,
    totalEarnings: 0,
    rating: 4.8,
    isAvailable: true,
    todayEarnings: 0,
    weeklyEarnings: 0,
    monthlyEarnings: 0
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update time every minute
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  // Load data on component mount
  useEffect(() => {
    loadDriverStats();
    loadMyRides();
  }, [allRides]);

  const loadDriverStats = async () => {
    try {
      const driverRides = getDriverRides('current_driver');
      const completedRides = driverRides.filter(ride => ride.status === 'completed');
      const totalEarnings = completedRides.reduce((sum, ride) => sum + ride.estimatedFare, 0);
      
      // Calculate today's earnings
      const today = new Date().toDateString();
      const todayRides = completedRides.filter(ride => 
        new Date(ride.requestedAt).toDateString() === today
      );
      const todayEarnings = todayRides.reduce((sum, ride) => sum + ride.estimatedFare, 0);
      
      setDriverStats({
        totalRides: driverRides.length,
        completedRides: completedRides.length,
        totalEarnings: totalEarnings.toFixed(2),
        rating: 4.8,
        isAvailable: true,
        todayEarnings: todayEarnings.toFixed(2),
        weeklyEarnings: (totalEarnings * 0.3).toFixed(2),
        monthlyEarnings: (totalEarnings * 1.2).toFixed(2)
      });
    } catch (error) {
      console.error('Error loading driver stats:', error);
    }
  };

  const loadMyRides = async () => {
    try {
      setIsLoading(true);
      const driverRides = getDriverRides('current_driver');
      setMyRides(driverRides);
    } catch (error) {
      console.error('Error loading rides:', error);
      setError('Failed to load ride history');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleAvailability = async () => {
    try {
      const newAvailability = !driverStats.isAvailable;
      toggleDriverAvailability('current_driver');
      
      setDriverStats(prev => ({
        ...prev,
        isAvailable: newAvailability
      }));
      
      // Show notification
      const notification = document.createElement('div');
      notification.className = `notification ${newAvailability ? 'success' : 'warning'}`;
      notification.textContent = newAvailability ? '🟢 You are now online!' : '🔴 You are now offline';
      document.body.appendChild(notification);
      
      setTimeout(() => {
        notification.remove();
      }, 3000);
    } catch (error) {
      console.error('Error toggling availability:', error);
      setError('Failed to update availability');
    }
  };

  const handleAcceptRide = async (rideId) => {
    try {
      setIsLoading(true);
      const result = acceptRide(rideId, 'current_driver');
      await loadMyRides();
      
      // Show success notification
      showNotification('✅ Ride accepted successfully!', 'success');
    } catch (error) {
      console.error('Error accepting ride:', error);
      showNotification('❌ Failed to accept ride', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartRide = async (rideId) => {
    try {
      setIsLoading(true);
      const result = startRide(rideId);
      await loadMyRides();
      showNotification('🚗 Ride started! Safe driving!', 'success');
    } catch (error) {
      console.error('Error starting ride:', error);
      showNotification('❌ Failed to start ride', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCompleteRide = async (rideId) => {
    try {
      setIsLoading(true);
      const result = completeRide(rideId);
      await loadDriverStats();
      await loadMyRides();
      showNotification('✅ Ride completed! Great job!', 'success');
    } catch (error) {
      console.error('Error completing ride:', error);
      showNotification('❌ Failed to complete ride', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelRide = async (rideId) => {
    if (window.confirm('Are you sure you want to cancel this ride?')) {
      try {
        setIsLoading(true);
        const result = cancelRide(rideId);
        await loadDriverStats();
        await loadMyRides();
        showNotification('❌ Ride cancelled', 'warning');
      } catch (error) {
        console.error('Error cancelling ride:', error);
        showNotification('❌ Failed to cancel ride', 'error');
      } finally {
        setIsLoading(false);
      }
    }
  };

  const showNotification = (message, type) => {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
      notification.remove();
    }, 3000);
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
      requested: 'New Request',
      accepted: 'Accepted',
      in_progress: 'In Progress',
      completed: 'Completed',
      cancelled: 'Cancelled'
    };
    return statusMap[status] || status;
  };

  const getRideIcon = (rideType) => {
    const icons = {
      'Bike': '🛵',
      'Auto': '🛺',
      'Mini': '🚗',
      'Premium': '🚙'
    };
    return icons[rideType] || '🚗';
  };

  return (
    <div className="driver-dashboard">
      {/* Modern Header */}
      <header className="dashboard-header">
        <div className="header-left">
          <div className="logo-section">
            <div className="logo-icon">🚗</div>
            <h1 className="logo-text">RIDEHUB</h1>
          </div>
          <div className="current-time">
            {currentTime.toLocaleTimeString('en-US', { 
              hour: '2-digit', 
              minute: '2-digit',
              hour12: true 
            })}
          </div>
        </div>
        
        <div className="header-center">
          <div className="availability-status">
            <div className={`status-indicator ${driverStats.isAvailable ? 'online' : 'offline'}`}>
              <div className="status-dot"></div>
              <span>{driverStats.isAvailable ? 'Online' : 'Offline'}</span>
            </div>
          </div>
        </div>
        
        <div className="header-right">
          <div className="user-profile">
            <div className="profile-avatar">
              <span>👤</span>
            </div>
            <div className="profile-info">
              <span className="profile-name">{user?.fullName || 'Driver'}</span>
              <span className="profile-rating">⭐ {driverStats.rating}</span>
            </div>
            <button onClick={logout} className="logout-btn">
              <span>🚪</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="dashboard-main">
        {/* Sidebar Navigation */}
        <aside className="dashboard-sidebar">
          <nav className="sidebar-nav">
            <button
              className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => setActiveTab('overview')}
            >
              <span className="nav-icon">📊</span>
              <span className="nav-text">Overview</span>
            </button>
            <button
              className={`nav-item ${activeTab === 'rides' ? 'active' : ''}`}
              onClick={() => setActiveTab('rides')}
            >
              <span className="nav-icon">🚗</span>
              <span className="nav-text">My Rides</span>
            </button>
            <button
              className={`nav-item ${activeTab === 'requests' ? 'active' : ''}`}
              onClick={() => setActiveTab('requests')}
            >
              <span className="nav-icon">🔔</span>
              <span className="nav-text">Requests</span>
              {availableRides.length > 0 && (
                <span className="notification-badge">{availableRides.length}</span>
              )}
            </button>
            <button
              className={`nav-item ${activeTab === 'earnings' ? 'active' : ''}`}
              onClick={() => setActiveTab('earnings')}
            >
              <span className="nav-icon">💰</span>
              <span className="nav-text">Earnings</span>
            </button>
            <button
              className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              <span className="nav-icon">👤</span>
              <span className="nav-text">Profile</span>
            </button>
          </nav>

          {/* Quick Actions */}
          <div className="quick-actions">
            <button
              className={`toggle-availability-btn ${driverStats.isAvailable ? 'online' : 'offline'}`}
              onClick={handleToggleAvailability}
            >
              <span className="toggle-icon">
                {driverStats.isAvailable ? '🟢' : '🔴'}
              </span>
              <span className="toggle-text">
                {driverStats.isAvailable ? 'Go Offline' : 'Go Online'}
              </span>
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="dashboard-content">
          {activeTab === 'overview' && (
            <div className="overview-tab">
              <div className="overview-header">
                <h2>Dashboard Overview</h2>
                <p>Welcome back, {user?.fullName || 'Driver'}! Here's your driving summary.</p>
              </div>

              {/* Stats Cards */}
              <div className="stats-grid">
                <div className="stat-card primary">
                  <div className="stat-icon">💰</div>
                  <div className="stat-content">
                    <span className="stat-value">${driverStats.todayEarnings}</span>
                    <span className="stat-label">Today's Earnings</span>
                  </div>
                </div>
                
                <div className="stat-card secondary">
                  <div className="stat-icon">🚗</div>
                  <div className="stat-content">
                    <span className="stat-value">{driverStats.totalRides}</span>
                    <span className="stat-label">Total Rides</span>
                  </div>
                </div>
                
                <div className="stat-card success">
                  <div className="stat-icon">✅</div>
                  <div className="stat-content">
                    <span className="stat-value">{driverStats.completedRides}</span>
                    <span className="stat-label">Completed</span>
                  </div>
                </div>
                
                <div className="stat-card warning">
                  <div className="stat-icon">⭐</div>
                  <div className="stat-content">
                    <span className="stat-value">{driverStats.rating}</span>
                    <span className="stat-label">Rating</span>
                  </div>
                </div>
              </div>

              {/* Recent Activity */}
              <div className="recent-activity">
                <div className="section-header">
                  <h3>Recent Activity</h3>
                  <span className="activity-count">{myRides.length} rides</span>
                </div>
                
                {myRides.slice(0, 5).length > 0 ? (
                  <div className="activity-list">
                    {myRides.slice(0, 5).map((ride) => (
                      <div key={ride._id} className="activity-item">
                        <div className="activity-icon">
                          {getRideIcon(ride.rideTypeName)}
                        </div>
                        <div className="activity-details">
                          <div className="activity-main">
                            <span className="activity-title">
                              {ride.status === 'completed' ? 'Completed ride' :
                               ride.status === 'in_progress' ? 'Started ride' :
                               ride.status === 'accepted' ? 'Accepted ride' :
                               'New request'} to {ride.destination.address}
                            </span>
                            <span className="activity-fare">${ride.estimatedFare}</span>
                          </div>
                          <div className="activity-meta">
                            <span className="activity-time">{formatDate(ride.requestedAt)}</span>
                            <span className="activity-status" style={{ color: getStatusColor(ride.status) }}>
                              {getStatusText(ride.status)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <div className="empty-icon">🚗</div>
                    <h4>No rides yet</h4>
                    <p>Start accepting ride requests to see your activity here!</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'rides' && (
            <div className="rides-tab">
              <div className="rides-header">
                <h2>My Rides</h2>
                <div className="rides-filters">
                  <button className="filter-btn active">All</button>
                  <button className="filter-btn">Active</button>
                  <button className="filter-btn">Completed</button>
                </div>
              </div>

              {isLoading ? (
                <div className="loading-state">
                  <div className="loading-spinner"></div>
                  <p>Loading your rides...</p>
                </div>
              ) : myRides.length > 0 ? (
                <div className="rides-grid">
                  {myRides.map((ride) => (
                    <div key={ride._id} className="ride-card">
                      <div className="ride-header">
                        <div className="ride-type">
                          <span className="ride-icon">{getRideIcon(ride.rideTypeName)}</span>
                          <span className="ride-name">{ride.rideTypeName}</span>
                        </div>
                        <div className="ride-status">
                          <span 
                            className="status-badge"
                            style={{ backgroundColor: getStatusColor(ride.status) }}
                          >
                            {getStatusText(ride.status)}
                          </span>
                        </div>
                      </div>
                      
                      <div className="ride-route">
                        <div className="route-point pickup">
                          <div className="point-marker pickup-marker"></div>
                          <div className="point-details">
                            <span className="point-label">Pickup</span>
                            <span className="point-address">{ride.pickupLocation.address}</span>
                          </div>
                        </div>
                        
                        <div className="route-line"></div>
                        
                        <div className="route-point destination">
                          <div className="point-marker destination-marker"></div>
                          <div className="point-details">
                            <span className="point-label">Destination</span>
                            <span className="point-address">{ride.destination.address}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="ride-info">
                        <div className="info-row">
                          <div className="info-item">
                            <span className="info-label">Fare</span>
                            <span className="info-value">${ride.estimatedFare}</span>
                          </div>
                          <div className="info-item">
                            <span className="info-label">Distance</span>
                            <span className="info-value">{ride.distance?.toFixed(1) || 'N/A'} km</span>
                          </div>
                        </div>
                        <div className="info-row">
                          <div className="info-item">
                            <span className="info-label">Requested</span>
                            <span className="info-value">{formatDate(ride.requestedAt)}</span>
                          </div>
                          {ride.rider && (
                            <div className="info-item">
                              <span className="info-label">Rider</span>
                              <span className="info-value">{ride.rider.name}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="ride-actions">
                        {ride.status === 'accepted' && (
                          <button
                            className="action-btn primary"
                            onClick={() => handleStartRide(ride._id)}
                          >
                            🚗 Start Ride
                          </button>
                        )}
                        
                        {ride.status === 'in_progress' && (
                          <button
                            className="action-btn success"
                            onClick={() => handleCompleteRide(ride._id)}
                          >
                            ✅ Complete
                          </button>
                        )}
                        
                        {(ride.status === 'accepted' || ride.status === 'in_progress') && (
                          <button
                            className="action-btn danger"
                            onClick={() => handleCancelRide(ride._id)}
                          >
                            ❌ Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <div className="empty-icon">🚗</div>
                  <h4>No rides yet</h4>
                  <p>Accept ride requests to get started!</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'requests' && (
            <div className="requests-tab">
              <div className="requests-header">
                <h2>Available Requests</h2>
                <div className="requests-count">
                  {availableRides.length} requests available
                </div>
              </div>

              {availableRides.length > 0 ? (
                <div className="requests-grid">
                  {availableRides.map((ride) => (
                    <div key={ride._id} className="request-card">
                      <div className="request-header">
                        <div className="request-type">
                          <span className="request-icon">{getRideIcon(ride.rideTypeName)}</span>
                          <span className="request-name">{ride.rideTypeName}</span>
                        </div>
                        <div className="request-fare">
                          <span className="fare-amount">${ride.estimatedFare}</span>
                        </div>
                      </div>
                      
                      <div className="request-route">
                        <div className="route-point pickup">
                          <div className="point-marker pickup-marker"></div>
                          <div className="point-details">
                            <span className="point-label">Pickup</span>
                            <span className="point-address">{ride.pickupLocation.address}</span>
                          </div>
                        </div>
                        
                        <div className="route-line"></div>
                        
                        <div className="route-point destination">
                          <div className="point-marker destination-marker"></div>
                          <div className="point-details">
                            <span className="point-label">Destination</span>
                            <span className="point-address">{ride.destination.address}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="request-info">
                        <div className="info-row">
                          <div className="info-item">
                            <span className="info-label">Distance</span>
                            <span className="info-value">{ride.distance?.toFixed(1) || 'N/A'} km</span>
                          </div>
                          <div className="info-item">
                            <span className="info-label">Duration</span>
                            <span className="info-value">{ride.duration || 'N/A'} min</span>
                          </div>
                        </div>
                        <div className="info-row">
                          <div className="info-item">
                            <span className="info-label">Requested</span>
                            <span className="info-value">{formatDate(ride.requestedAt)}</span>
                          </div>
                        </div>
                      </div>

                      <button
                        className="accept-btn"
                        onClick={() => handleAcceptRide(ride._id)}
                        disabled={!driverStats.isAvailable}
                      >
                        ✅ Accept Request
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <div className="empty-icon">🔔</div>
                  <h4>No requests available</h4>
                  <p>Make sure you're online to receive ride requests!</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'earnings' && (
            <div className="earnings-tab">
              <div className="earnings-header">
                <h2>Earnings Overview</h2>
                <p>Track your earnings and performance</p>
              </div>

              <div className="earnings-stats">
                <div className="earnings-card today">
                  <div className="earnings-icon">💰</div>
                  <div className="earnings-content">
                    <span className="earnings-value">${driverStats.todayEarnings}</span>
                    <span className="earnings-label">Today</span>
                  </div>
                </div>
                
                <div className="earnings-card weekly">
                  <div className="earnings-icon">📅</div>
                  <div className="earnings-content">
                    <span className="earnings-value">${driverStats.weeklyEarnings}</span>
                    <span className="earnings-label">This Week</span>
                  </div>
                </div>
                
                <div className="earnings-card monthly">
                  <div className="earnings-icon">📊</div>
                  <div className="earnings-content">
                    <span className="earnings-value">${driverStats.monthlyEarnings}</span>
                    <span className="earnings-label">This Month</span>
                  </div>
                </div>
                
                <div className="earnings-card total">
                  <div className="earnings-icon">🏆</div>
                  <div className="earnings-content">
                    <span className="earnings-value">${driverStats.totalEarnings}</span>
                    <span className="earnings-label">Total</span>
                  </div>
                </div>
              </div>

              <div className="earnings-chart">
                <h3>Earnings Trend</h3>
                <div className="chart-placeholder">
                  <div className="chart-icon">📈</div>
                  <p>Earnings chart will be displayed here</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="profile-tab">
              <div className="profile-header">
                <h2>Driver Profile</h2>
                <p>Manage your account and preferences</p>
              </div>

              <div className="profile-content">
                <div className="profile-section">
                  <h3>Personal Information</h3>
                  <div className="profile-info-grid">
                    <div className="info-field">
                      <label>Full Name</label>
                      <span>{user?.fullName || 'Driver'}</span>
                    </div>
                    <div className="info-field">
                      <label>Email</label>
                      <span>{user?.email || 'driver@example.com'}</span>
                    </div>
                    <div className="info-field">
                      <label>Phone</label>
                      <span>+1 (555) 123-4567</span>
                    </div>
                    <div className="info-field">
                      <label>Rating</label>
                      <span>⭐ {driverStats.rating}</span>
                    </div>
                  </div>
                </div>

                <div className="profile-section">
                  <h3>Vehicle Information</h3>
                  <div className="profile-info-grid">
                    <div className="info-field">
                      <label>Vehicle Model</label>
                      <span>Toyota Camry 2020</span>
                    </div>
                    <div className="info-field">
                      <label>License Plate</label>
                      <span>ABC-1234</span>
                    </div>
                    <div className="info-field">
                      <label>Vehicle Color</label>
                      <span>Silver</span>
                    </div>
                    <div className="info-field">
                      <label>Vehicle Type</label>
                      <span>Sedan</span>
                    </div>
                  </div>
                </div>

                <div className="profile-section">
                  <h3>Account Settings</h3>
                  <div className="settings-list">
                    <button className="setting-btn">
                      <span className="setting-icon">🔧</span>
                      <span className="setting-text">Edit Profile</span>
                    </button>
                    <button className="setting-btn">
                      <span className="setting-icon">🔒</span>
                      <span className="setting-text">Change Password</span>
                    </button>
                    <button className="setting-btn">
                      <span className="setting-icon">📱</span>
                      <span className="setting-text">Notification Settings</span>
                    </button>
                    <button className="setting-btn">
                      <span className="setting-icon">🚗</span>
                      <span className="setting-text">Vehicle Settings</span>
                    </button>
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

export default DriverDashboard;
