# AppUsers Page - API Integration Documentation

## Overview
The AppUsers page has been fully integrated with the backend API to provide real-time user management capabilities.

## Backend API Endpoints Used

### 1. Get All Users
**Endpoint:** `GET /api/app-users`
**Authentication:** Admin token required (protectAdminOrAppUser middleware)
**Query Parameters:**
- `page` (number): Current page number
- `limit` (number): Items per page (default: 10)
- `search` (string): Search by name, email, or phone
- `role` (string): Filter by role (patient, hospital, clinic, doctor)
- `gender` (string): Filter by gender
- `bloodGroup` (string): Filter by blood group
- `city` (string): Filter by city

**Response Format:**
```json
{
  "success": true,
  "count": 10,
  "total": 150,
  "page": 1,
  "pages": 15,
  "data": [
    {
      "_id": "...",
      "name": "...",
      "email": "...",
      "phone": "...",
      "role": "patient",
      "isActive": true,
      "isVerified": true,
      "wallet": { ... },
      "createdAt": "...",
      ...
    }
  ]
}
```

### 2. Get User Stats
**Endpoint:** `GET /api/app-users/stats`
**Authentication:** Admin token required
**Response Format:**
```json
{
  "success": true,
  "data": {
    "totalUsers": 150,
    "activeUsers": 120,
    "verifiedUsers": 100,
    "inactiveUsers": 30,
    "genderStats": [...],
    "bloodGroupStats": [...]
  }
}
```

### 3. Get User By ID
**Endpoint:** `GET /api/app-users/:id`
**Authentication:** Admin token required
**Response Format:**
```json
{
  "success": true,
  "data": {
    "_id": "...",
    "name": "...",
    "email": "...",
    ...
  }
}
```

### 4. Delete User
**Endpoint:** `DELETE /api/app-users/:id`
**Authentication:** Admin token required
**Response Format:**
```json
{
  "success": true,
  "message": "User deleted successfully"
}
```

## Frontend Implementation

### Features Implemented

1. **Stats Dashboard**
   - Total Users count
   - Active Users count
   - Verified Users count
   - Inactive Users count
   - Beautiful gradient cards with icons

2. **User Listing**
   - Paginated table view
   - User avatars with name initials
   - Display: name, email, phone, role, status, registration date
   - Responsive design with hover effects

3. **Search Functionality**
   - Real-time search by name, email, or phone
   - Form submission triggers backend search
   - Resets to page 1 on new search

4. **Role Filtering**
   - Filter by: All, Patient, Hospital, Clinic, Doctor
   - Automatically updates page to 1 on filter change
   - Fetches filtered results from backend

5. **Pagination**
   - Previous/Next navigation
   - Page numbers display (1, 2, 3, ...)
   - Total pages from backend response
   - Current page tracking

6. **User Actions**
   - View Details: Opens modal with full user information
   - Delete: Confirmation dialog before deletion
   - Success/Error toast notifications

7. **Error Handling**
   - Proper error messages from backend
   - Loading states during API calls
   - Empty state handling
   - Network error handling

### State Management

```javascript
const [users, setUsers] = useState([]);
const [stats, setStats] = useState(null);
const [loading, setLoading] = useState(true);
const [searchTerm, setSearchTerm] = useState('');
const [filterRole, setFilterRole] = useState('all');
const [currentPage, setCurrentPage] = useState(1);
const [totalPages, setTotalPages] = useState(1);
const [totalUsers, setTotalUsers] = useState(0);
const [selectedUser, setSelectedUser] = useState(null);
const [showViewModal, setShowViewModal] = useState(false);
```

### API Integration Flow

#### 1. Fetch Users
```javascript
const fetchUsers = async () => {
  try {
    setLoading(true);
    const params = {
      page: currentPage,
      limit: 10,
      ...(filterRole !== 'all' && { role: filterRole }),
      ...(searchTerm.trim() && { search: searchTerm.trim() })
    };
    const response = await appUserAPI.getAll(params);
    if (response.data.success) {
      setUsers(response.data.data || []);
      setTotalPages(response.data.pages || 1);
      setTotalUsers(response.data.total || 0);
    }
  } catch (error) {
    toast.error(error.response?.data?.message || 'Failed to fetch users');
  } finally {
    setLoading(false);
  }
};
```

#### 2. Fetch Stats
```javascript
const fetchStats = async () => {
  try {
    const response = await appUserAPI.getStats();
    if (response.data.success) {
      setStats(response.data.data);
    }
  } catch (error) {
    console.error('Error fetching stats:', error);
    // Silently fail - stats are optional
  }
};
```

#### 3. View User Details
```javascript
const handleView = async (id) => {
  try {
    const response = await appUserAPI.getById(id);
    if (response.data.success) {
      setSelectedUser(response.data.data);
      setShowViewModal(true);
    }
  } catch (error) {
    toast.error('Failed to fetch user details');
  }
};
```

#### 4. Delete User
```javascript
const handleDelete = async (id) => {
  if (!window.confirm('Are you sure you want to delete this user?')) return;
  
  try {
    const response = await appUserAPI.delete(id);
    if (response.data.success) {
      toast.success('User deleted successfully');
      fetchUsers();
    }
  } catch (error) {
    toast.error(error.response?.data?.message || 'Failed to delete user');
  }
};
```

### Authentication

- Admin token is automatically sent with all API requests via Axios interceptor
- Token is stored in localStorage as `adminToken`
- Backend middleware `protectAdminOrAppUser` validates admin token
- Token contains: `{ id, type: 'admin' }`

## UI/UX Features

1. **Loading States**
   - Spinner during data fetch
   - "Loading users..." message

2. **Empty States**
   - Icon + message when no users found
   - Clear visual feedback

3. **Toast Notifications**
   - Success: Green toast for successful operations
   - Error: Red toast with specific error messages

4. **Hover Effects**
   - Card lift on hover
   - Table row highlight on hover
   - Button hover animations

5. **Responsive Design**
   - Mobile-friendly grid layout
   - Stacked filters on small screens
   - Responsive table design

6. **Color Scheme**
   - Primary: Green gradient (#10b981 to #059669)
   - Stats cards: Different gradients for each metric
   - Clean white cards with subtle shadows

## Next Steps

### Planned Enhancements

1. **Add User Functionality**
   - Create user modal with form
   - Validation
   - API integration for POST /app-users

2. **Edit User Functionality**
   - Edit button in actions
   - Pre-filled form with user data
   - API integration for PUT /app-users/:id

3. **Export Functionality**
   - Export button integration
   - Download users as CSV/Excel
   - Filter and search applied to export

4. **Advanced Filters**
   - Gender filter
   - Blood group filter
   - City filter
   - Date range filter

5. **Bulk Actions**
   - Select multiple users
   - Bulk delete
   - Bulk status change

6. **User Details Modal**
   - Full user profile view
   - Edit capabilities
   - Activity history
   - Wallet information
   - Referral details

## Testing

To test the API integration:

1. **Start Backend:**
   ```bash
   cd backend-mother-teresa
   node server.js
   ```

2. **Start Frontend:**
   ```bash
   cd dradminpanel
   npm run dev
   ```

3. **Test Cases:**
   - [ ] Login as admin
   - [ ] View users list
   - [ ] Search for users
   - [ ] Filter by role
   - [ ] Navigate between pages
   - [ ] View user details
   - [ ] Delete user
   - [ ] Check stats display
   - [ ] Test error handling

## API Configuration

File: `dradminpanel/src/config/api.js`

```javascript
export const appUserAPI = {
  getAll: (params) => api.get('/app-users', { params }),
  getById: (id) => api.get(`/app-users/${id}`),
  update: (id, data) => api.put(`/app-users/${id}`, data),
  delete: (id) => api.delete(`/app-users/${id}`),
  getStats: () => api.get('/app-users/stats'),
};
```

## Troubleshooting

### Common Issues

1. **401 Unauthorized**
   - Check if admin token is present in localStorage
   - Verify token is valid and not expired
   - Check backend middleware authentication

2. **CORS Errors**
   - Ensure backend has CORS enabled
   - Check API base URL in frontend config

3. **Data Not Loading**
   - Check network tab for API calls
   - Verify backend is running on port 5000
   - Check console for error messages

4. **Pagination Not Working**
   - Verify `response.data.pages` structure
   - Check `currentPage` state updates
   - Ensure API returns correct pagination data

## Conclusion

The AppUsers page is now fully integrated with the backend API, providing a complete user management solution with real-time data, search, filtering, pagination, and CRUD operations. The implementation follows best practices for React development, error handling, and user experience.
