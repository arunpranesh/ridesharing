## Development

Ensure the API URL is configured for the client. Create `client/.env` with:

```
REACT_APP_API_URL=http://localhost:5000/api
```

Start both apps together:

```
npm run dev
```

# RIDEHUB - Complete Ride-Sharing System

A full-stack, production-ready ride-sharing platform built with React, Node.js, Express, MongoDB, and Socket.IO. Features real-time updates, comprehensive authentication, payment processing, and professional Uber-like styling.

## 🚀 Features

### Authentication & User Management
- **Secure JWT Authentication** with role-based access control
- **User Registration & Login** for riders and drivers
- **Profile Management** with photo uploads
- **Password Reset** and account recovery
- **Account Verification** and blocking system

### Rider Features
- **Real-time Ride Booking** with location services
- **Fare Estimation** with multiple ride types
- **Payment Processing** (cash and online)
- **Ride History** with detailed tracking
- **Driver Rating & Reviews** system
- **Real-time Ride Status** updates

### Driver Features
- **Availability Management** with real-time updates
- **Ride Request Acceptance** with notifications
- **Location Tracking** and route optimization
- **Earnings Dashboard** with detailed analytics
- **Ride History** and performance metrics
- **Profile Management** with vehicle information

### Real-time Features
- **Socket.IO Integration** for live updates
- **Real-time Ride Status** tracking
- **Live Driver Location** updates
- **Instant Notifications** for ride events
- **Live Chat** between riders and drivers

### Payment System
- **Multiple Payment Methods** (cash, online)
- **Secure Payment Processing**
- **Payment History** and receipts
- **Refund Management** system
- **Driver Earnings** calculation

### Admin Features
- **User Management** and moderation
- **Ride Monitoring** and analytics
- **Payment Management** and refunds
- **System Statistics** and reports
- **Content Management** system

## 🛠️ Technology Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM for MongoDB
- **Socket.IO** - Real-time communication
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **Joi** - Input validation
- **Helmet** - Security headers
- **CORS** - Cross-origin resource sharing

### Frontend
- **React** - UI framework
- **React Router** - Navigation
- **Axios** - HTTP client
- **Socket.IO Client** - Real-time updates
- **CSS3** - Styling with modern design
- **Responsive Design** - Mobile-first approach

## 📁 Project Structure

```
ridehub/
├── client/                 # React frontend
│   ├── public/
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── pages/         # Page components
│   │   ├── context/       # React context
│   │   ├── services/      # API services
│   │   └── utils/         # Utility functions
│   └── package.json
├── server/                # Node.js backend
│   ├── models/           # MongoDB models
│   ├── routes/           # API routes
│   ├── middleware/       # Custom middleware
│   ├── utils/            # Utility functions
│   ├── scripts/          # Database scripts
│   └── package.json
├── README.md
└── package.json
```

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/ridehub.git
   cd ridehub
   ```

2. **Install dependencies**
   ```bash
   # Install server dependencies
   cd server
   npm install

   # Install client dependencies
   cd ../client
   npm install
   ```

3. **Environment Setup**
   ```bash
   # Create .env file in server directory
   cd ../server
   cp .env.example .env
   ```

   Update the `.env` file with your configuration:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/ridehub
   JWT_SECRET=your-super-secret-jwt-key
   CLIENT_URL=http://localhost:3000
   ```

4. **Start MongoDB**
   ```bash
   # Start MongoDB service
   mongod
   ```

5. **Seed Database (Optional)**
   ```bash
   cd server
   npm run seed
   ```

6. **Start Development Servers**
   ```bash
   # Start backend server (from server directory)
   npm run dev

   # Start frontend server (from client directory)
   cd ../client
   npm start
   ```

7. **Access the Application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - API Health Check: http://localhost:5000/api/health

## 📚 API Documentation

### Authentication Endpoints

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "password": "password123",
  "phone": "+1234567890",
  "role": "rider"
}
```

#### Login User
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

#### Get User Profile
```http
GET /api/auth/me
Authorization: Bearer <token>
```

### Ride Endpoints

#### Request Ride
```http
POST /api/rides/request
Authorization: Bearer <token>
Content-Type: application/json

{
  "pickupLocation": {
    "address": "123 Main St",
    "coordinates": {
      "latitude": 40.7128,
      "longitude": -74.0060
    }
  },
  "destination": {
    "address": "456 Oak Ave",
    "coordinates": {
      "latitude": 40.7589,
      "longitude": -73.9851
    }
  },
  "rideType": "ride_type_id",
  "notes": "Please be on time"
}
```

#### Get Available Rides (Drivers)
```http
GET /api/rides/available
Authorization: Bearer <token>
```

#### Accept Ride
```http
POST /api/rides/:rideId/accept
Authorization: Bearer <token>
Content-Type: application/json

{
  "notes": "I'll be there in 5 minutes"
}
```

#### Start Ride
```http
POST /api/rides/:rideId/start
Authorization: Bearer <token>
```

#### Complete Ride
```http
POST /api/rides/:rideId/complete
Authorization: Bearer <token>
Content-Type: application/json

{
  "actualFare": 25.50
}
```

### Driver Endpoints

#### Update Availability
```http
PUT /api/drivers/availability
Authorization: Bearer <token>
Content-Type: application/json

{
  "isAvailable": true,
  "currentLocation": {
    "latitude": 40.7128,
    "longitude": -74.0060,
    "address": "Current location"
  }
}
```

#### Update Location
```http
PUT /api/drivers/location
Authorization: Bearer <token>
Content-Type: application/json

{
  "latitude": 40.7128,
  "longitude": -74.0060,
  "address": "Updated location"
}
```

#### Get Driver Profile
```http
GET /api/drivers/profile
Authorization: Bearer <token>
```

### Payment Endpoints

#### Process Payment
```http
POST /api/payments/process
Authorization: Bearer <token>
Content-Type: application/json

{
  "rideId": "ride_id",
  "amount": 25.50,
  "paymentMethod": "cash",
  "currency": "USD"
}
```

#### Get Payment History
```http
GET /api/payments/history
Authorization: Bearer <token>
```

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the server directory with the following variables:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/ridehub

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d

# Client Configuration
CLIENT_URL=http://localhost:3000

# Security Configuration
BCRYPT_ROUNDS=12
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### Database Models

The system includes the following MongoDB models:

- **User** - User accounts and profiles
- **Ride** - Ride requests and tracking
- **Payment** - Payment transactions
- **RideType** - Available ride types

## 🎨 Styling & UI

The application features a modern, professional design with:

- **Uber-like Color Scheme** - Professional dark theme
- **Responsive Design** - Mobile-first approach
- **Modern Animations** - Smooth transitions and effects
- **Glassmorphism Effects** - Modern UI elements
- **Real-time Updates** - Live status changes
- **Interactive Maps** - Location-based features

## 🔒 Security Features

- **JWT Authentication** with secure token handling
- **Password Hashing** using bcrypt
- **Input Validation** with Joi schemas
- **CORS Protection** for cross-origin requests
- **Rate Limiting** to prevent abuse
- **Helmet Security** headers
- **SQL Injection Protection** with Mongoose
- **XSS Protection** with proper input sanitization

## 📱 Real-time Features

The application uses Socket.IO for real-time communication:

- **Live Ride Updates** - Real-time status changes
- **Driver Location Tracking** - Live GPS updates
- **Instant Notifications** - Push notifications
- **Live Chat** - Real-time messaging
- **Availability Updates** - Driver status changes

## 🚀 Deployment

### Production Build

1. **Build the frontend**
   ```bash
   cd client
   npm run build
   ```

2. **Set production environment**
   ```bash
   cd ../server
   NODE_ENV=production npm start
   ```

### Docker Deployment

Create a `Dockerfile` in the root directory:

```dockerfile
FROM node:16-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 5000

CMD ["npm", "start"]
```

### Environment Variables for Production

```env
NODE_ENV=production
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/ridehub
JWT_SECRET=your-production-secret-key
CLIENT_URL=https://yourdomain.com
```

## 🧪 Testing

### Backend Testing
```bash
cd server
npm test
```

### Frontend Testing
```bash
cd client
npm test
```

## 📊 Monitoring & Analytics

The system includes comprehensive monitoring:

- **Health Check Endpoint** - `/api/health`
- **Error Logging** - Centralized error handling
- **Performance Metrics** - Response time tracking
- **User Analytics** - Usage statistics
- **Payment Analytics** - Transaction monitoring

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:

- Create an issue in the GitHub repository
- Contact: support@ridehub.com
- Documentation: https://docs.ridehub.com

## 🔮 Future Enhancements

- **Push Notifications** - Mobile app notifications
- **Advanced Analytics** - Business intelligence dashboard
- **Multi-language Support** - Internationalization
- **Advanced Maps** - Google Maps integration
- **AI-powered Features** - Route optimization
- **Social Features** - User reviews and ratings
- **Subscription Plans** - Premium features
- **API Documentation** - Swagger/OpenAPI

---

**RIDEHUB** - Revolutionizing ride-sharing with modern technology and exceptional user experience.
