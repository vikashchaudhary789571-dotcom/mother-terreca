# Authentication API Integration - Complete Documentation

## Overview
This document provides complete details about the authentication system integration between the Mother Terecca frontend (React + TypeScript) and backend (Node.js + Express + MongoDB).

## Backend Authentication Structure

### User Model (`backend-mother-teresa/models/User.js`)
The User model supports role-based authentication with three main roles:
- **hospital**: Full-featured hospital management
- **clinic**: Doctor/clinic practice management  
- **medical**: Medical lab/diagnostic center management

#### User Schema Fields
```javascript
{
  name: String (required),
  email: String (required, unique),
  password: String (required, hashed with bcrypt),
  phone: String (required),
  role: String (required, enum: ['hospital', 'clinic', 'medical']),
  
  // Address
  address: {
    street: String,
    city: String,
    state: String,
    pincode: String,
    country: String,
    geoLocation: {
      type: String (default: 'Point'),
      coordinates: [Number] // [longitude, latitude]
    }
  },
  
  // Role-specific details
  hospitalDetails: Object,
  clinicDetails: Object,
  medicalDetails: Object,
  
  // Status
  isActive: Boolean (default: true),
  isVerified: Boolean (default: false),
  
  // Timestamps
  createdAt: Date,
  updatedAt: Date
}
```

### Authentication Endpoints

#### 1. Signup (`POST /api/auth/signup`)
Creates a new user account with role-specific details.

**Request Body:**
```json
{
  "name": "City General Hospital",
  "email": "hospital@example.com",
  "password": "securePassword123",
  "phone": "9876543210",
  "role": "hospital",
  "address": {
    "street": "123 Main Street",
    "city": "Mumbai",
    "state": "Maharashtra",
    "pincode": "400001",
    "country": "India"
  },
  "hospitalDetails": {
    "registrationNumber": "HOSP12345",
    "established": "2010",
    "type": "Multi-Specialty",
    "bedCapacity": "200",
    "emergencyServices": true
  }
}
```

**Success Response (201):**
```json
{
  "success": true,
  "message": "Hospital registered successfully",
  "data": {
    "user": {
      "id": "65f1234567890abcdef12345",
      "name": "City General Hospital",
      "email": "hospital@example.com",
      "phone": "9876543210",
      "role": "hospital",
      "isVerified": false
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Error Response (400/500):**
```json
{
  "success": false,
  "message": "User with this email already exists",
  "error": "Detailed error message"
}
```

#### 2. Login (`POST /api/auth/login`)
Authenticates user and returns JWT token.

**Request Body:**
```json
{
  "email": "hospital@example.com",
  "password": "securePassword123",
  "role": "hospital"  // Optional: validates role match
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "65f1234567890abcdef12345",
      "name": "City General Hospital",
      "email": "hospital@example.com",
      "phone": "9876543210",
      "role": "hospital",
      "isVerified": false
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Error Responses:**
- **401**: Invalid credentials, role mismatch, or inactive account
- **500**: Server error

#### 3. Get Current User (`GET /api/auth/me`)
Returns authenticated user's details (requires JWT token in Authorization header).

**Headers:**
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "65f1234567890abcdef12345",
    "name": "City General Hospital",
    "email": "hospital@example.com",
    "role": "hospital",
    "address": { /* full address object */ },
    "hospitalDetails": { /* full details */ },
    "isActive": true,
    "isVerified": false
  }
}
```

## Frontend Authentication Implementation

### 1. AuthContext (`src/contexts/AuthContext.tsx`)

The AuthContext provides authentication state and methods throughout the app.

**Key Features:**
- Persistent session management (localStorage)
- Automatic token verification on app load
- JWT token in axios interceptors
- Role-based user data management

**Exports:**
```typescript
interface AuthContextType {
  user: User | null;
  login: (email: string, password: string, role: string) => Promise<boolean>;
  signup: (data: SignupData) => Promise<boolean>;
  logout: () => void;
  isLoading: boolean;
  error: string | null;
}
```

**Usage Example:**
```typescript
import { useAuth } from '../contexts/AuthContext';

const MyComponent = () => {
  const { user, login, logout, isLoading, error } = useAuth();
  
  const handleLogin = async () => {
    const success = await login('user@example.com', 'password', 'hospital');
    if (success) {
      console.log('Logged in:', user);
    }
  };
};
```

### 2. Login Component (`src/components/Login.tsx`)

Multi-role login interface with:
- Role selection (hospital/clinic/medical)
- Email/password authentication
- Quick demo login buttons
- Form validation
- Loading states
- Error handling

**Features:**
- Real-time form validation
- Password visibility toggle
- Demo credentials auto-fill
- Responsive design
- Toast notifications

### 3. Signup Component (`src/components/Signup.tsx`)

Multi-step registration form with role-specific fields:

**Step 1: Basic Information**
- Role selection
- Name, email, phone
- Password with confirmation
- Client-side validation

**Step 2: Address Information**
- Street, city, state
- Pincode, country
- Required field validation

**Step 3: Role-Specific Details**

For **Hospital**:
- Registration number (required)
- Establishment year (required)
- Hospital type
- Bed capacity
- Emergency services availability

For **Clinic**:
- Registration number (required)
- Doctor name (required)
- Specialization (required)
- Qualification
- Years of experience

For **Medical Lab**:
- Registration number (required)
- Lab type
- Home collection availability

### 4. API Configuration (`src/utils/api.ts`)

Centralized API client with axios interceptors.

**Auth API Methods:**
```typescript
export const authAPI = {
  login: (data: any) => api.post('/auth/login', data),
  signup: (data: any) => api.post('/auth/signup', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data: any) => api.put('/auth/update-profile', data),
  changePassword: (data: any) => api.put('/auth/change-password', data),
};
```

**Automatic Token Management:**
- Request interceptor adds JWT to Authorization header
- Response interceptor handles 401 errors (auto-logout)
- Base URL from environment variable

### 5. Routing (`src/App.tsx`)

Protected routes with role-based dashboard routing:

```typescript
<Routes>
  <Route path="/login" element={<Login />} />
  <Route path="/signup" element={<Signup />} />
  <Route 
    path="/" 
    element={
      <ProtectedRoute>
        <DashboardRouter />
      </ProtectedRoute>
    } 
  />
  <Route path="*" element={<Navigate to="/" replace />} />
</Routes>
```

**DashboardRouter Logic:**
- hospital → HospitalDashboard
- clinic → ClinicDashboard
- medical/pharmacy → PharmacyDashboard

## Authentication Flow

### Login Flow
1. User enters credentials and selects role
2. Frontend sends POST to `/api/auth/login`
3. Backend validates credentials and role match
4. Backend generates JWT token
5. Frontend stores token and user in localStorage
6. Frontend redirects to role-specific dashboard
7. All subsequent API calls include JWT in headers

### Signup Flow
1. User completes 3-step registration form
2. Frontend validates all fields
3. Frontend sends POST to `/api/auth/signup` with role-specific data
4. Backend creates user in MongoDB
5. Backend generates JWT token
6. Frontend stores token and user
7. Frontend redirects to dashboard

### Session Restoration Flow
1. App loads, AuthContext checks localStorage
2. If token exists, sends GET to `/api/auth/me`
3. If token valid, user restored to state
4. If token invalid, localStorage cleared, redirects to login
5. User continues where they left off

### Logout Flow
1. User clicks logout
2. Frontend clears localStorage (token + user)
3. Frontend resets auth state
4. Frontend redirects to login page

## Security Features

### Backend Security
- Passwords hashed with bcrypt (salt rounds: 10)
- JWT tokens with expiration
- Role validation on login
- Account status check (isActive)
- Email uniqueness validation
- Input sanitization

### Frontend Security
- JWT token in Authorization header (not in URL)
- Automatic token refresh handling
- 401 response auto-logout
- Protected routes with ProtectedRoute component
- Client-side validation before API calls
- Password confirmation on signup

## Error Handling

### Common Error Scenarios

**1. Invalid Credentials**
```json
{
  "success": false,
  "message": "Invalid credentials"
}
```

**2. Role Mismatch**
```json
{
  "success": false,
  "message": "You are not registered as hospital. Your account is registered as clinic."
}
```

**3. Account Deactivated**
```json
{
  "success": false,
  "message": "Your account has been deactivated. Please contact admin."
}
```

**4. Duplicate Email**
```json
{
  "success": false,
  "message": "User with this email already exists"
}
```

**5. Network Error**
```javascript
// Frontend catches and displays
toast.error('Network Error', 'Unable to connect to server. Please check your internet connection.');
```

### Frontend Error Display
- Toast notifications for all errors
- Inline validation errors in forms
- Loading states during API calls
- Disabled buttons during submission
- Clear error messages

## Testing the Integration

### 1. Start Backend Server
```bash
cd backend-mother-teresa
npm start
# Server runs on https://nk4.soarasf.com
```

### 2. Start Frontend Dev Server
```bash
cd motherterreca
npm run dev
# Frontend runs on http://localhost:5173
```

### 3. Test Signup Flow
1. Navigate to http://localhost:5173/signup
2. Select role (hospital/clinic/medical)
3. Complete all 3 steps
4. Submit registration
5. Verify success toast and redirect to dashboard

### 4. Test Login Flow
1. Navigate to http://localhost:5173/login
2. Select role
3. Enter credentials
4. Verify success toast and redirect
5. Check localStorage for token and user

### 5. Test Session Persistence
1. Login successfully
2. Refresh page (F5)
3. Verify user remains logged in
4. Navigate to different routes
5. Verify dashboard loads correctly

### 6. Test Logout
1. Click logout in dashboard
2. Verify redirect to login
3. Check localStorage (should be empty)
4. Try accessing dashboard (should redirect to login)

## Environment Configuration

### Backend (.env)
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/motherterecca
JWT_SECRET=your_super_secret_jwt_key_here_change_in_production
JWT_EXPIRE=30d
```

### Frontend (.env)
```env
VITE_API_URL=https://nk4.soarasf.com/api
```

## Console Debugging

Both frontend and backend include extensive console logging:

**Frontend (AuthContext):**
- 🔍 Checking stored auth
- 🔐 Attempting login
- 📥 Login response
- ✅ Login successful
- ❌ Login failed
- 📝 Attempting signup
- 🚪 Logging out

**Backend (authController):**
- Signup error logs
- Login error logs
- User validation logs

## TypeScript Types

```typescript
// User Type
interface User {
  id: string;
  name: string;
  email: string;
  role: 'hospital' | 'clinic' | 'pharmacy' | 'medical';
  verified: boolean;
  profileImage?: string;
}

// Signup Data Type
interface SignupData {
  name: string;
  email: string;
  password: string;
  phone: string;
  role: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    pincode?: string;
    country?: string;
  };
  hospitalDetails?: any;
  clinicDetails?: any;
  medicalDetails?: any;
}
```

## Best Practices Implemented

1. **Separation of Concerns**: Auth logic in context, UI in components
2. **Reusability**: Shared auth hooks across components
3. **Type Safety**: Full TypeScript typing for auth data
4. **Error Boundaries**: Comprehensive error handling at every level
5. **User Feedback**: Toast notifications for all auth actions
6. **Loading States**: Clear loading indicators during async operations
7. **Validation**: Client and server-side validation
8. **Security**: Token-based auth with secure storage
9. **Persistence**: Session restoration on page refresh
10. **Documentation**: Inline comments and comprehensive docs

## Troubleshooting

### Issue: Login fails with 401
**Solution**: Check backend is running, verify credentials, check role matches

### Issue: Token not included in requests
**Solution**: Check axios interceptor in api.ts, verify token in localStorage

### Issue: Session not persisting
**Solution**: Check localStorage permissions, verify AuthContext useEffect

### Issue: CORS errors
**Solution**: Add frontend URL to backend CORS whitelist

### Issue: Signup validation fails
**Solution**: Check all required fields match backend schema

## Next Steps

1. Add email verification system
2. Implement forgot password flow
3. Add social login (Google, Facebook)
4. Implement 2FA for enhanced security
5. Add password strength requirements
6. Create admin panel for user management
7. Add audit logs for authentication events
8. Implement refresh token rotation

---

**Document Status**: ✅ Complete  
**Last Updated**: 2024  
**Integration Status**: ✅ Fully Integrated  
**Backend Compatibility**: ✅ Verified  
**Frontend Status**: ✅ Production Ready
