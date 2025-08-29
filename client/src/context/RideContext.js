import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import { ridesAPI, driversAPI, riderAPI } from '../services/api';

const RideContext = createContext();

export const useRideContext = () => {
  const context = useContext(RideContext);
  if (!context) {
    throw new Error('useRideContext must be used within a RideProvider');
  }
  return context;
};

export const RideProvider = ({ children }) => {
  // Global ride state
  const [allRides, setAllRides] = useState([]);
  const [availableDrivers, setAvailableDrivers] = useState([]);
  const [availableRides, setAvailableRides] = useState([]);
  const pollingRef = useRef({ rides: null });

  const { isAuthenticated, user } = useAuth();

  // (moved below function declarations)

  const stopAllPolling = () => {
    if (pollingRef.current.rides) clearInterval(pollingRef.current.rides);
  };

  const startAvailableRidesPolling = useCallback(() => {
    if (pollingRef.current.rides) clearInterval(pollingRef.current.rides);
    const poll = async () => {
      if (!isAuthenticated || user?.role !== 'driver') return;
      try {
        const res = await ridesAPI.getAvailableRides();
        const serverRides = res.data?.rides || res.data?.data?.rides || [];
        setAvailableRides(serverRides);
      } catch (e) {
        // ignore polling errors
      }
    };
    poll();
    pollingRef.current.rides = setInterval(poll, 10000);
  }, []);

  const refreshMyRides = useCallback(async () => {
    try {
      const res = await ridesAPI.getMyRides();
      const serverRides = res.data?.rides || res.data?.data?.rides || [];
      setAllRides(serverRides);
    } catch (e) {
      setAllRides([]);
    }
  }, []);

  const loadAvailableDrivers = useCallback(async () => {
    try {
      const res = await driversAPI.getAvailableDrivers();
      const list = res.data?.drivers || res.data?.data?.drivers || [];
      setAvailableDrivers(list);
    } catch (e) {
      setAvailableDrivers([]);
    }
  }, []);

  // Create new ride request (maps UI selection to server ride type)
  const createRideRequest = useCallback(async (rideData) => {
    // Resolve rideType id by matching name to server ride types
    let rideTypeId = rideData.rideType || rideData.rideTypeId;

    if (!rideTypeId) {
      try {
        const typesRes = await riderAPI.getRideTypes();
        const serverTypes = typesRes.data?.rideTypes || typesRes.data?.data?.rideTypes || [];
        const wantedName = (rideData.rideTypeName || rideData.rideType || '').toString().trim().toLowerCase();

        const nameMap = {
          bike: 'bike',
          auto: 'auto',
          mini: 'mini',
          premium: 'premium'
        };

        // Try match by exact name, case-insensitive
        let match = serverTypes.find(t => t.name?.toLowerCase() === wantedName);
        // Try mapping id-like keys to display names (e.g., 'mini' -> 'Mini')
        if (!match && nameMap[wantedName]) {
          match = serverTypes.find(t => t.name?.toLowerCase() === nameMap[wantedName]);
        }
        // Try match by displayName if provided by server
        if (!match && rideData.rideTypeName) {
          match = serverTypes.find(t => t.name?.toLowerCase() === rideData.rideTypeName.toLowerCase());
        }
        if (match) {
          rideTypeId = match._id;
        }
      } catch (e) {
        // ignore; will fail below if still missing
      }
    }

    if (!rideTypeId) {
      throw new Error('Ride type is not recognized by server');
    }

    const normalizeCoords = (loc) => {
      if (!loc?.coordinates) return loc;
      const c = loc.coordinates;
      const latitude = typeof c.latitude === 'number' ? c.latitude : c.lat;
      const longitude = typeof c.longitude === 'number' ? c.longitude : c.lng;
      return {
        ...loc,
        coordinates: { latitude, longitude }
      };
    };

    const payload = {
      pickupLocation: normalizeCoords(rideData.pickupLocation),
      destination: normalizeCoords(rideData.destination),
      rideType: rideTypeId, // server also accepts rideTypeId internally
      notes: rideData.notes || ''
    };

    // If client provided distance/duration/estimatedFare it's fine; server will recalc
    const res = await ridesAPI.requestRide(payload);
    const created = res.data?.ride || res.data?.data?.ride;
    if (created) {
      setAllRides(prev => [created, ...prev]);
    }
    return created;
  }, []);

  // Driver accepts ride
  const acceptRide = useCallback(async (rideId) => {
    await ridesAPI.acceptRide(rideId);
    await refreshMyRides();
    return { success: true };
  }, [refreshMyRides]);

  // Driver starts ride
  const startRide = useCallback(async (rideId) => {
    await ridesAPI.startRide(rideId);
    await refreshMyRides();
    return { success: true };
  }, [refreshMyRides]);

  // Driver completes ride
  const completeRide = useCallback(async (rideId, actualFare) => {
    await ridesAPI.completeRide(rideId, actualFare);
    await refreshMyRides();
    await loadAvailableDrivers();
    return { success: true };
  }, [refreshMyRides, loadAvailableDrivers]);

  // Driver cancels ride
  const cancelRide = useCallback(async (rideId, reason = '') => {
    // Prefer generic cancel endpoint
    await ridesAPI.cancelRide?.(rideId, reason);
    await refreshMyRides();
    await loadAvailableDrivers();
    return { success: true };
  }, [refreshMyRides, loadAvailableDrivers]);

  // Toggle driver availability
  const toggleDriverAvailability = useCallback(async (isAvailable) => {
    await driversAPI.toggleAvailability(isAvailable);
    await loadAvailableDrivers();
  }, [loadAvailableDrivers]);

  // Get rides for specific driver
  const getDriverRides = (/* driverId */) => {
    // Server already filters by auth user; return allRides for simplicity
    return allRides;
  };

  // Get rides for specific rider
  const getRiderRides = (/* riderId */) => {
    return allRides;
  };

  // Get available rides for drivers
  const getAvailableRides = () => availableRides;

  const value = {
    allRides,
    availableDrivers,
    availableRides,
    createRideRequest,
    acceptRide,
    startRide,
    completeRide,
    cancelRide,
    toggleDriverAvailability,
    getDriverRides,
    getRiderRides,
    getAvailableRides
  };

  // Initial loads / react to auth changes (after callbacks are defined)
  useEffect(() => {
    if (!isAuthenticated) {
      setAllRides([]);
      setAvailableRides([]);
      stopAllPolling();
      return;
    }

    // Load rides and drivers once authenticated
    refreshMyRides();
    loadAvailableDrivers();

    // Only drivers should poll for available rides
    if (user?.role === 'driver') {
      startAvailableRidesPolling();
    } else {
      stopAllPolling();
    }

    return () => {
      stopAllPolling();
    };
  }, [isAuthenticated, user, refreshMyRides, loadAvailableDrivers, startAvailableRidesPolling]);

  return (
    <RideContext.Provider value={value}>
      {children}
    </RideContext.Provider>
  );
};
