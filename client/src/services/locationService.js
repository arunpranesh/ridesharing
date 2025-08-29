// Mock location service for destination suggestions and autocomplete

// Mock popular destinations data
const popularDestinations = [
  {
    id: '1',
    label: 'Times Square, New York',
    value: 'times-square-ny',
    description: 'Famous intersection in Manhattan',
    coordinates: { lat: 40.7580, lng: -73.9855 },
    category: 'Tourist Attraction'
  },
  {
    id: '2',
    label: 'Central Park, New York',
    value: 'central-park-ny',
    description: 'Urban park in Manhattan',
    coordinates: { lat: 40.7829, lng: -73.9654 },
    category: 'Park'
  },
  {
    id: '3',
    label: 'Empire State Building',
    value: 'empire-state-building',
    description: 'Iconic skyscraper in Midtown Manhattan',
    coordinates: { lat: 40.7484, lng: -73.9857 },
    category: 'Landmark'
  },
  {
    id: '4',
    label: 'Brooklyn Bridge',
    value: 'brooklyn-bridge',
    description: 'Historic bridge connecting Manhattan and Brooklyn',
    coordinates: { lat: 40.7061, lng: -73.9969 },
    category: 'Bridge'
  },
  {
    id: '5',
    label: 'Statue of Liberty',
    value: 'statue-of-liberty',
    description: 'Famous monument on Liberty Island',
    coordinates: { lat: 40.6892, lng: -74.0445 },
    category: 'Monument'
  },
  {
    id: '6',
    label: 'JFK Airport',
    value: 'jfk-airport',
    description: 'John F. Kennedy International Airport',
    coordinates: { lat: 40.6413, lng: -73.7781 },
    category: 'Airport'
  },
  {
    id: '7',
    label: 'LaGuardia Airport',
    value: 'laguardia-airport',
    description: 'LaGuardia Airport in Queens',
    coordinates: { lat: 40.7769, lng: -73.8740 },
    category: 'Airport'
  },
  {
    id: '8',
    label: 'Penn Station',
    value: 'penn-station',
    description: 'Major transportation hub in Manhattan',
    coordinates: { lat: 40.7505, lng: -73.9934 },
    category: 'Transportation'
  },
  {
    id: '9',
    label: 'Grand Central Terminal',
    value: 'grand-central-terminal',
    description: 'Historic train station in Midtown',
    coordinates: { lat: 40.7527, lng: -73.9772 },
    category: 'Transportation'
  },
  {
    id: '10',
    label: 'Wall Street',
    value: 'wall-street',
    description: 'Financial district in Lower Manhattan',
    coordinates: { lat: 40.7075, lng: -74.0109 },
    category: 'Business District'
  },
  {
    id: '11',
    label: 'Chinatown, Manhattan',
    value: 'chinatown-manhattan',
    description: 'Famous neighborhood in Lower Manhattan',
    coordinates: { lat: 40.7158, lng: -73.9970 },
    category: 'Neighborhood'
  },
  {
    id: '12',
    label: 'Little Italy, Manhattan',
    value: 'little-italy-manhattan',
    description: 'Italian neighborhood in Lower Manhattan',
    coordinates: { lat: 40.7191, lng: -73.9968 },
    category: 'Neighborhood'
  },
  {
    id: '13',
    label: 'Greenwich Village',
    value: 'greenwich-village',
    description: 'Historic neighborhood in Manhattan',
    coordinates: { lat: 40.7336, lng: -74.0027 },
    category: 'Neighborhood'
  },
  {
    id: '14',
    label: 'Chelsea Market',
    value: 'chelsea-market',
    description: 'Popular food market in Chelsea',
    coordinates: { lat: 40.7421, lng: -74.0060 },
    category: 'Shopping'
  },
  {
    id: '15',
    label: 'High Line Park',
    value: 'high-line-park',
    description: 'Elevated park built on former railway',
    coordinates: { lat: 40.7479, lng: -74.0048 },
    category: 'Park'
  }
];

// Mock recent destinations for the current user
const recentDestinations = [
  {
    id: 'recent1',
    label: 'Home - 123 Main St, Brooklyn',
    value: 'home-brooklyn',
    description: 'Your home address',
    coordinates: { lat: 40.6782, lng: -73.9442 },
    category: 'Home',
    isRecent: true
  },
  {
    id: 'recent2',
    label: 'Work - 456 Business Ave, Manhattan',
    value: 'work-manhattan',
    description: 'Your workplace',
    coordinates: { lat: 40.7589, lng: -73.9851 },
    category: 'Work',
    isRecent: true
  }
];

// Search destinations with autocomplete
export const searchDestinations = async (query, limit = 10) => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 300));
  
  if (!query || query.trim() === '') {
    // Return recent destinations and popular ones if no query
    return {
      recent: recentDestinations.filter(dest => dest && dest.label),
      popular: popularDestinations.slice(0, 5).filter(dest => dest && dest.label),
      searchResults: []
    };
  }
  
  const searchTerm = query.toLowerCase().trim();
  
  // Search in popular destinations
  const searchResults = popularDestinations.filter(dest => 
    dest && dest.label && (
      dest.label.toLowerCase().includes(searchTerm) ||
      (dest.description && dest.description.toLowerCase().includes(searchTerm)) ||
      (dest.category && dest.category.toLowerCase().includes(searchTerm))
    )
  );
  
  // Search in recent destinations
  const recentResults = recentDestinations.filter(dest =>
    dest && dest.label && (
      dest.label.toLowerCase().includes(searchTerm) ||
      (dest.description && dest.description.toLowerCase().includes(searchTerm))
    )
  );
  
  // Combine and sort results
  const allResults = [...recentResults, ...searchResults];
  const uniqueResults = allResults.filter((dest, index, self) => 
    dest && dest.id && index === self.findIndex(d => d && d.id === dest.id)
  );
  
  return {
    recent: recentDestinations.filter(dest => dest && dest.label),
    popular: popularDestinations.slice(0, 3).filter(dest => dest && dest.label),
    searchResults: uniqueResults.slice(0, limit)
  };
};

// Get destination by ID
export const getDestinationById = async (id) => {
  await new Promise(resolve => setTimeout(resolve, 100));
  
  const allDestinations = [...recentDestinations, ...popularDestinations];
  return allDestinations.find(dest => dest.id === id || dest.value === id);
};

// Get nearby destinations based on coordinates
export const getNearbyDestinations = async (lat, lng, radius = 5) => {
  await new Promise(resolve => setTimeout(resolve, 200));
  
  // Simple distance calculation (in real app, use proper geospatial queries)
  const nearby = popularDestinations.filter(dest => {
    const distance = Math.sqrt(
      Math.pow(dest.coordinates.lat - lat, 2) + 
      Math.pow(dest.coordinates.lng - lng, 2)
    ) * 111; // Rough conversion to km
    
    return distance <= radius;
  });
  
  return nearby.sort((a, b) => {
    const distA = Math.sqrt(
      Math.pow(a.coordinates.lat - lat, 2) + 
      Math.pow(a.coordinates.lng - lng, 2)
    );
    const distB = Math.sqrt(
      Math.pow(b.coordinates.lat - lat, 2) + 
      Math.pow(b.coordinates.lng - lng, 2)
    );
    return distA - distB;
  });
};

// Get popular destinations by category
export const getDestinationsByCategory = async (category) => {
  await new Promise(resolve => setTimeout(resolve, 150));
  
  return popularDestinations.filter(dest => 
    dest.category.toLowerCase() === category.toLowerCase()
  );
};

// Add destination to recent list
export const addToRecentDestinations = (destination) => {
  // Safety check for destination
  if (!destination || !destination.label) {
    console.warn('Invalid destination provided to addToRecentDestinations:', destination);
    return recentDestinations;
  }
  
  // In a real app, this would be stored in local storage or backend
  const existingIndex = recentDestinations.findIndex(dest => dest && dest.id === destination.id);
  
  if (existingIndex !== -1) {
    // Move to top if already exists
    const existing = recentDestinations.splice(existingIndex, 1)[0];
    recentDestinations.unshift(existing);
  } else {
    // Add new destination to top
    recentDestinations.unshift({
      ...destination,
      isRecent: true,
      id: `recent${Date.now()}`
    });
    
    // Keep only last 5 recent destinations
    if (recentDestinations.length > 5) {
      recentDestinations.pop();
    }
  }
  
  return recentDestinations;
};

// Get all destination categories
export const getDestinationCategories = () => {
  const categories = [...new Set(popularDestinations.map(dest => dest.category))];
  return categories.sort();
};

// Mock geocoding service
export const geocodeAddress = async (address) => {
  await new Promise(resolve => setTimeout(resolve, 500));
  
  // Mock geocoding - in real app, use Google Maps Geocoding API
  const mockCoordinates = {
    'home': { lat: 40.6782, lng: -73.9442 },
    'work': { lat: 40.7589, lng: -73.9851 },
    'airport': { lat: 40.6413, lng: -73.7781 },
    'downtown': { lat: 40.7589, lng: -73.9851 },
    'midtown': { lat: 40.7505, lng: -73.9934 }
  };
  
  const addressLower = address.toLowerCase();
  for (const [key, coords] of Object.entries(mockCoordinates)) {
    if (addressLower.includes(key)) {
      return {
        coordinates: coords,
        formattedAddress: address,
        confidence: 0.8
      };
    }
  }
  
  // Return random coordinates if no match
  return {
    coordinates: {
      lat: 40.7128 + (Math.random() - 0.5) * 0.1,
      lng: -74.0060 + (Math.random() - 0.5) * 0.1
    },
    formattedAddress: address,
    confidence: 0.6
  };
};
