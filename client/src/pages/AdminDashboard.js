import React, { useState, useEffect } from 'react';
import { adminAPI } from '../services/api';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboardData, setDashboardData] = useState(null);
  const [users, setUsers] = useState([]);
  const [rides, setRides] = useState([]);
  const [payments, setPayments] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({});
  const [filters, setFilters] = useState({});

  // Load dashboard data
  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getDashboardStats();
      setDashboardData(response.data);
    } catch (error) {
      setError('Failed to load dashboard data');
      console.error('Dashboard error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load users
  const loadUsers = async (params = {}) => {
    try {
      setLoading(true);
      const response = await adminAPI.getUsers(params);
      setUsers(response.data.users);
      setPagination(response.data.pagination);
    } catch (error) {
      setError('Failed to load users');
      console.error('Users error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load rides
  const loadRides = async (params = {}) => {
    try {
      setLoading(true);
      const response = await adminAPI.getRides(params);
      setRides(response.data.rides);
      setPagination(response.data.pagination);
    } catch (error) {
      setError('Failed to load rides');
      console.error('Rides error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load payments
  const loadPayments = async (params = {}) => {
    try {
      setLoading(true);
      const response = await adminAPI.getPayments(params);
      setPayments(response.data.payments);
      setPagination(response.data.pagination);
    } catch (error) {
      setError('Failed to load payments');
      console.error('Payments error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load feedback
  const loadFeedback = async (params = {}) => {
    try {
      setLoading(true);
      const response = await adminAPI.getFeedback(params);
      setFeedback(response.data.feedback);
      setPagination(response.data.pagination);
    } catch (error) {
      setError('Failed to load feedback');
      console.error('Feedback error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Block/Unblock user
  const handleBlockUser = async (userId, isBlocked, reason = '') => {
    try {
      await adminAPI.blockUser(userId, isBlocked, reason);
      loadUsers(filters); // Reload users
      setError(null);
    } catch (error) {
      setError(`Failed to ${isBlocked ? 'block' : 'unblock'} user`);
      console.error('Block user error:', error);
    }
  };

  // Delete user
  const handleDeleteUser = async (userId) => {
    if (window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      try {
        await adminAPI.deleteUser(userId);
        loadUsers(filters); // Reload users
        setError(null);
      } catch (error) {
        setError('Failed to delete user');
        console.error('Delete user error:', error);
      }
    }
  };

  // Delete ride
  const handleDeleteRide = async (rideId) => {
    if (window.confirm('Are you sure you want to delete this ride? This action cannot be undone.')) {
      try {
        await adminAPI.deleteRide(rideId);
        loadRides(filters); // Reload rides
        setError(null);
      } catch (error) {
        setError('Failed to delete ride');
        console.error('Delete ride error:', error);
      }
    }
  };

  // Delete payment
  const handleDeletePayment = async (paymentId) => {
    if (window.confirm('Are you sure you want to delete this payment? This action cannot be undone.')) {
      try {
        await adminAPI.deletePayment(paymentId);
        loadPayments(filters); // Reload payments
        setError(null);
      } catch (error) {
        setError('Failed to delete payment');
        console.error('Delete payment error:', error);
      }
    }
  };

  // Handle filter changes
  const handleFilterChange = (key, value) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    
    // Apply filters based on active tab
    switch (activeTab) {
      case 'users':
        loadUsers(newFilters);
        break;
      case 'rides':
        loadRides(newFilters);
        break;
      case 'payments':
        loadPayments(newFilters);
        break;
      case 'feedback':
        loadFeedback(newFilters);
        break;
      default:
        break;
    }
  };

  // Load data when tab changes
  useEffect(() => {
    setError(null);
    switch (activeTab) {
      case 'dashboard':
        loadDashboardData();
        break;
      case 'users':
        loadUsers();
        break;
      case 'rides':
        loadRides();
        break;
      case 'payments':
        loadPayments();
        break;
      case 'feedback':
        loadFeedback();
        break;
      default:
        break;
    }
  }, [activeTab]);

  // Render dashboard tab
  const renderDashboard = () => {
    if (!dashboardData) return <div>Loading...</div>;

    return (
      <div className="admin-dashboard-overview">
        {/* Statistics Cards */}
        <div className="stats-grid">
          <div className="stat-card">
            <h3>Total Users</h3>
            <div className="stat-number">{dashboardData.overview.totalUsers}</div>
            <div className="stat-breakdown">
              <span>Riders: {dashboardData.overview.totalRiders}</span>
              <span>Drivers: {dashboardData.overview.totalDrivers}</span>
            </div>
          </div>
          
          <div className="stat-card">
            <h3>Total Rides</h3>
            <div className="stat-number">{dashboardData.overview.totalRides}</div>
            <div className="stat-breakdown">
              <span>Completed: {dashboardData.overview.totalPayments}</span>
            </div>
          </div>
          
          <div className="stat-card">
            <h3>Total Revenue</h3>
            <div className="stat-number">${dashboardData.revenue.totalRevenue}</div>
            <div className="stat-breakdown">
              <span>Platform: ${dashboardData.revenue.platformRevenue}</span>
              <span>Driver Payouts: ${dashboardData.revenue.driverPayouts}</span>
            </div>
          </div>
          
          <div className="stat-card">
            <h3>Average Ratings</h3>
            <div className="stat-number">{dashboardData.ratings.averageRiderRating}/5</div>
            <div className="stat-breakdown">
              <span>Riders: {dashboardData.ratings.averageRiderRating}/5</span>
              <span>Drivers: {dashboardData.ratings.averageDriverRating}/5</span>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="recent-activity">
          <h3>Recent Activity</h3>
          <div className="activity-grid">
            <div className="activity-section">
              <h4>Recent Users</h4>
              {dashboardData.recentActivity.users.map(user => (
                <div key={user._id} className="activity-item">
                  <span className="user-name">{user.firstName} {user.lastName}</span>
                  <span className="user-role">{user.role}</span>
                  <span className="activity-time">{new Date(user.createdAt).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
            
            <div className="activity-section">
              <h4>Recent Rides</h4>
              {dashboardData.recentActivity.rides.map(ride => (
                <div key={ride._id} className="activity-item">
                  <span className="ride-status">{ride.status}</span>
                  <span className="ride-route">{ride.pickupLocation?.address} → {ride.destination?.address}</span>
                  <span className="activity-time">{new Date(ride.createdAt).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
            
            <div className="activity-section">
              <h4>Recent Payments</h4>
              {dashboardData.recentActivity.payments.map(payment => (
                <div key={payment._id} className="activity-item">
                  <span className="payment-amount">${payment.amount}</span>
                  <span className="payment-method">{payment.paymentMethod}</span>
                  <span className="activity-time">{new Date(payment.createdAt).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Render users tab
  const renderUsers = () => {
    return (
      <div className="admin-users">
        <div className="section-header">
          <h3>User Management</h3>
          <div className="filters">
            <select 
              value={filters.role || ''} 
              onChange={(e) => handleFilterChange('role', e.target.value)}
            >
              <option value="">All Roles</option>
              <option value="rider">Riders</option>
              <option value="driver">Drivers</option>
              <option value="admin">Admins</option>
            </select>
            <select 
              value={filters.status || ''} 
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="blocked">Blocked</option>
            </select>
            <input
              type="text"
              placeholder="Search users..."
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
        </div>

        <div className="users-table">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user._id}>
                  <td>{user.firstName} {user.lastName}</td>
                  <td>{user.email}</td>
                  <td>
                    <span className={`role-badge ${user.role}`}>{user.role}</span>
                  </td>
                  <td>
                    <span className={`status-badge ${user.isBlocked ? 'blocked' : 'active'}`}>
                      {user.isBlocked ? 'Blocked' : 'Active'}
                    </span>
                  </td>
                  <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                  <td>
                    <div className="action-buttons">
                      {user.role !== 'admin' && (
                        <>
                          {user.isBlocked ? (
                            <button 
                              className="btn-unblock"
                              onClick={() => handleBlockUser(user._id, false)}
                            >
                              Unblock
                            </button>
                          ) : (
                            <button 
                              className="btn-block"
                              onClick={() => {
                                const reason = prompt('Reason for blocking:');
                                if (reason !== null) {
                                  handleBlockUser(user._id, true, reason);
                                }
                              }}
                            >
                              Block
                            </button>
                          )}
                          <button 
                            className="btn-delete"
                            onClick={() => handleDeleteUser(user._id)}
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // Render rides tab
  const renderRides = () => {
    return (
      <div className="admin-rides">
        <div className="section-header">
          <h3>Ride Management</h3>
          <div className="filters">
            <select 
              value={filters.status || ''} 
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All Status</option>
              <option value="requested">Requested</option>
              <option value="accepted">Accepted</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="rejected">Rejected</option>
            </select>
            <input
              type="text"
              placeholder="Search locations..."
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
        </div>

        <div className="rides-table">
          <table>
            <thead>
              <tr>
                <th>Rider</th>
                <th>Driver</th>
                <th>Route</th>
                <th>Status</th>
                <th>Fare</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rides.map(ride => (
                <tr key={ride._id}>
                  <td>{ride.rider?.firstName} {ride.rider?.lastName}</td>
                  <td>{ride.driver?.firstName} {ride.driver?.lastName || 'Unassigned'}</td>
                  <td>
                    <div className="route-info">
                      <div>From: {ride.pickupLocation?.address}</div>
                      <div>To: {ride.destination?.address}</div>
                    </div>
                  </td>
                  <td>
                    <span className={`status-badge ${ride.status}`}>{ride.status}</span>
                  </td>
                  <td>${ride.estimatedFare}</td>
                  <td>{new Date(ride.createdAt).toLocaleDateString()}</td>
                  <td>
                    <div className="action-buttons">
                      {!['requested', 'accepted', 'in_progress'].includes(ride.status) && (
                        <button 
                          className="btn-delete"
                          onClick={() => handleDeleteRide(ride._id)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // Render payments tab
  const renderPayments = () => {
    return (
      <div className="admin-payments">
        <div className="section-header">
          <h3>Payment Management</h3>
          <div className="filters">
            <select 
              value={filters.status || ''} 
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="success">Success</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>
            <select 
              value={filters.paymentMethod || ''} 
              onChange={(e) => handleFilterChange('paymentMethod', e.target.value)}
            >
              <option value="">All Methods</option>
              <option value="cash">Cash</option>
              <option value="card">Card</option>
            </select>
          </div>
        </div>

        <div className="payments-table">
          <table>
            <thead>
              <tr>
                <th>Rider</th>
                <th>Driver</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Status</th>
                <th>Platform Fee</th>
                <th>Driver Earnings</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {payments.map(payment => (
                <tr key={payment._id}>
                  <td>{payment.rider?.firstName} {payment.rider?.lastName}</td>
                  <td>{payment.driver?.firstName} {payment.driver?.lastName}</td>
                  <td>${payment.amount}</td>
                  <td>
                    <span className={`method-badge ${payment.paymentMethod}`}>
                      {payment.paymentMethod}
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge ${payment.status}`}>{payment.status}</span>
                  </td>
                  <td>${payment.platformFee}</td>
                  <td>${payment.driverEarnings}</td>
                  <td>{new Date(payment.createdAt).toLocaleDateString()}</td>
                  <td>
                    <div className="action-buttons">
                      <button 
                        className="btn-delete"
                        onClick={() => handleDeletePayment(payment._id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // Render feedback tab
  const renderFeedback = () => {
    return (
      <div className="admin-feedback">
        <div className="section-header">
          <h3>Feedback & Ratings</h3>
          <div className="filters">
            <select 
              value={filters.type || ''} 
              onChange={(e) => handleFilterChange('type', e.target.value)}
            >
              <option value="">All Feedback</option>
              <option value="rider">Rider Ratings</option>
              <option value="driver">Driver Ratings</option>
            </select>
          </div>
        </div>

        <div className="feedback-table">
          <table>
            <thead>
              <tr>
                <th>Rider</th>
                <th>Driver</th>
                <th>Rider Rating</th>
                <th>Driver Rating</th>
                <th>Rider Review</th>
                <th>Driver Review</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {feedback.map(ride => (
                <tr key={ride._id}>
                  <td>{ride.rider?.firstName} {ride.rider?.lastName}</td>
                  <td>{ride.driver?.firstName} {ride.driver?.lastName}</td>
                  <td>
                    {ride.riderRating ? (
                      <div className="rating-display">
                        <span className="rating-stars">{'★'.repeat(ride.riderRating)}</span>
                        <span className="rating-number">{ride.riderRating}/5</span>
                      </div>
                    ) : (
                      <span className="no-rating">No rating</span>
                    )}
                  </td>
                  <td>
                    {ride.driverRating ? (
                      <div className="rating-display">
                        <span className="rating-stars">{'★'.repeat(ride.driverRating)}</span>
                        <span className="rating-number">{ride.driverRating}/5</span>
                      </div>
                    ) : (
                      <span className="no-rating">No rating</span>
                    )}
                  </td>
                  <td>
                    {ride.riderReview ? (
                      <div className="review-text">{ride.riderReview}</div>
                    ) : (
                      <span className="no-review">No review</span>
                    )}
                  </td>
                  <td>
                    {ride.driverReview ? (
                      <div className="review-text">{ride.driverReview}</div>
                    ) : (
                      <span className="no-review">No review</span>
                    )}
                  </td>
                  <td>{new Date(ride.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="admin-dashboard">
      <div className="admin-header">
        <h1>Admin Dashboard</h1>
        <p>Manage RIDEHUB platform operations</p>
      </div>

      {error && (
        <div className="error-message">
          {error}
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      <div className="admin-navigation">
        <button 
          className={`nav-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          📊 Dashboard
        </button>
        <button 
          className={`nav-tab ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          👥 Users
        </button>
        <button 
          className={`nav-tab ${activeTab === 'rides' ? 'active' : ''}`}
          onClick={() => setActiveTab('rides')}
        >
          🚗 Rides
        </button>
        <button 
          className={`nav-tab ${activeTab === 'payments' ? 'active' : ''}`}
          onClick={() => setActiveTab('payments')}
        >
          💳 Payments
        </button>
        <button 
          className={`nav-tab ${activeTab === 'feedback' ? 'active' : ''}`}
          onClick={() => setActiveTab('feedback')}
        >
          ⭐ Feedback
        </button>
      </div>

      <div className="admin-content">
        {loading ? (
          <div className="loading-spinner">Loading...</div>
        ) : (
          <>
            {activeTab === 'dashboard' && renderDashboard()}
            {activeTab === 'users' && renderUsers()}
            {activeTab === 'rides' && renderRides()}
            {activeTab === 'payments' && renderPayments()}
            {activeTab === 'feedback' && renderFeedback()}
          </>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard; 