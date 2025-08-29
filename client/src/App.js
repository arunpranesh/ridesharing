import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { RideProvider } from './context/RideContext';
import ProtectedRoute from './components/ProtectedRoute';
import RoleBasedRoute from './components/RoleBasedRoute';
import Login from './pages/Login';
import Signup from './pages/Signup';
import DriverDashboard from './pages/DriverDashboard';
import RiderDashboard from './pages/RiderDashboard';
import AdminDashboard from './pages/AdminDashboard';
import './App.css';
import './styles/theme.css';

// Component to redirect users to their role-specific dashboard
const RoleBasedDashboard = () => {
  const { user } = useAuth();
  
  if (user?.role === 'admin') {
    return <Navigate to="/admin" replace />;
  } else if (user?.role === 'driver') {
    return <Navigate to="/driver" replace />;
  } else if (user?.role === 'rider') {
    return <Navigate to="/rider" replace />;
  } else {
    return <Navigate to="/login" replace />;
  }
};

function App() {
  return (
    <AuthProvider>
      <RideProvider>
        <Router>
          <div className="App">
            <Routes>
              {/* Public Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              
              {/* Protected Routes - Role-based */}
              <Route 
                path="/dashboard" 
                element={
                  <ProtectedRoute>
                    <RoleBasedDashboard />
                  </ProtectedRoute>
                } 
              />
              
              {/* Driver-specific routes */}
              <Route 
                path="/driver/*" 
                element={
                  <RoleBasedRoute allowedRoles={['driver']}>
                    <DriverDashboard />
                  </RoleBasedRoute>
                } 
              />
              
              {/* Rider-specific routes */}
              <Route 
                path="/rider/*" 
                element={
                  <RoleBasedRoute allowedRoles={['rider']}>
                    <RiderDashboard />
                  </RoleBasedRoute>
                } 
              />
              
              {/* Admin-specific routes */}
              <Route 
                path="/admin/*" 
                element={
                  <RoleBasedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </RoleBasedRoute>
                } 
              />
              
              {/* Default redirect */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              
              {/* Catch all route */}
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </div>
        </Router>
      </RideProvider>
    </AuthProvider>
  );
}

export default App;
