/**
 * Dashboard Page Component
 * Main dashboard for authenticated users
 */

import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  const handleLogout = () => {
    logout();
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div className="dashboard-container">
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-content">
          <div className="logo">
            <h1>RIDEHUB</h1>
          </div>
          <div className="user-info">
            <div className="user-details">
              <span className="user-name">{user?.fullName}</span>
              <span className="user-role">{user?.role}</span>
            </div>
            <button onClick={handleLogout} className="logout-button">
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="dashboard-main">
        <div className="dashboard-sidebar">
          <nav className="sidebar-nav">
            <button
              className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => setActiveTab('overview')}
            >
              📊 Overview
            </button>
            <button
              className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              👤 Profile
            </button>
            <button
              className={`nav-item ${activeTab === 'rides' ? 'active' : ''}`}
              onClick={() => setActiveTab('rides')}
            >
              🚗 Rides
            </button>
            <button
              className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
              onClick={() => setActiveTab('settings')}
            >
              ⚙️ Settings
            </button>
          </nav>
        </div>

        <div className="dashboard-content">
          {activeTab === 'overview' && (
            <div className="tab-content">
              <h2>Welcome back, {user?.firstName}!</h2>
              <div className="stats-grid">
                <div className="stat-card">
                  <h3>Total Rides</h3>
                  <p className="stat-number">0</p>
                </div>
                <div className="stat-card">
                  <h3>This Month</h3>
                  <p className="stat-number">0</p>
                </div>
                <div className="stat-card">
                  <h3>Rating</h3>
                  <p className="stat-number">-</p>
                </div>
                <div className="stat-card">
                  <h3>Member Since</h3>
                  <p className="stat-number">{formatDate(user?.createdAt)}</p>
                </div>
              </div>
              
              <div className="quick-actions">
                <h3>Quick Actions</h3>
                <div className="action-buttons">
                  <button className="action-button primary">
                    🚗 Book a Ride
                  </button>
                  <button className="action-button secondary">
                    📍 Set Location
                  </button>
                  <button className="action-button secondary">
                    💳 Add Payment
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="tab-content">
              <h2>Profile Information</h2>
              <div className="profile-info">
                <div className="profile-section">
                  <h3>Personal Information</h3>
                  <div className="info-grid">
                    <div className="info-item">
                      <label>Full Name</label>
                      <p>{user?.fullName}</p>
                    </div>
                    <div className="info-item">
                      <label>Email</label>
                      <p>{user?.email}</p>
                    </div>
                    <div className="info-item">
                      <label>Phone</label>
                      <p>{user?.phone || 'Not provided'}</p>
                    </div>
                    <div className="info-item">
                      <label>Role</label>
                      <p className="role-badge">{user?.role}</p>
                    </div>
                  </div>
                </div>

                {user?.address && (
                  <div className="profile-section">
                    <h3>Address</h3>
                    <div className="address-info">
                      <p>{user.address.street}</p>
                      <p>{user.address.city}, {user.address.state} {user.address.zipCode}</p>
                      <p>{user.address.country}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'rides' && (
            <div className="tab-content">
              <h2>Ride History</h2>
              <div className="rides-placeholder">
                <p>No rides yet. Book your first ride to get started!</p>
                <button className="action-button primary">
                  Book a Ride
                </button>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="tab-content">
              <h2>Settings</h2>
              <div className="settings-sections">
                <div className="settings-section">
                  <h3>Account Settings</h3>
                  <button className="settings-button">
                    Edit Profile
                  </button>
                  <button className="settings-button">
                    Change Password
                  </button>
                </div>
                
                <div className="settings-section">
                  <h3>Notifications</h3>
                  <div className="setting-item">
                    <label>Email Notifications</label>
                    <input type="checkbox" defaultChecked />
                  </div>
                  <div className="setting-item">
                    <label>SMS Notifications</label>
                    <input type="checkbox" />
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

export default Dashboard;
