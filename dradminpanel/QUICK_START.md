# Quick Start Guide - Production Dashboard

## Prerequisites
- Node.js (v16 or higher)
- MongoDB running
- Backend server configured

## Setup Instructions

### 1. Backend Setup

```bash
cd backend-mother-teresa
npm install
```

Create `.env` file in backend directory:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/mother-teresa
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRE=7d
BASE_URL=http://localhost:5000
```

Start the backend server:
```bash
npm run dev
```

### 2. Frontend Setup

```bash
cd dradminpanel
npm install
```

The `.env` file is already configured:
```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend development server:
```bash
npm run dev
```

## Access the Dashboard

1. Open browser and navigate to: `http://localhost:5173` (or the port shown in terminal)
2. Login with admin credentials
3. Dashboard will load automatically with all statistics

## Dashboard Features

### Live Statistics
- **App Users**: Total, active, verified users
- **Appointments**: Today's appointments, upcoming, status breakdown
- **Videos**: Total videos, published, pending review
- **Revenue**: Total revenue from subscriptions
- **Wallet System**: Total coins, wallets, locked coins
- **Referrals**: Total referrals, commissions paid
- **Subscriptions**: Active subscriptions, plans

### Interactive Elements
- **Refresh Button**: Click to reload all statistics
- **Charts**: Visual representation of data
  - Appointment status distribution
  - Video publish status
  - Subscription status
- **Detailed Cards**: Hover for lift effect, click for more details (future)

### API Endpoints Used

| Feature | Endpoint | Method |
|---------|----------|--------|
| Dashboard Stats | `/api/admin/dashboard-stats` | GET |
| Appointment Stats | `/api/admin/appointments/stats` | GET |
| Video Stats | `/api/videos/admin/stats` | GET |
| Wallet Stats | `/api/wallet/admin/stats` | GET |
| Referral Stats | `/api/referrals/admin/stats` | GET |
| Subscription Stats | `/api/subscriptions/admin/stats` | GET |

## Production Deployment

### Frontend Build
```bash
cd dradminpanel
npm run build
```

The build will be created in the `dist` folder.

### Environment Variables for Production

Update `.env` for production:
```env
VITE_API_URL=https://your-production-api.com/api
```

### Deployment Options

#### Option 1: Vercel
```bash
npm install -g vercel
vercel
```

#### Option 2: Netlify
```bash
npm install -g netlify-cli
netlify deploy --prod
```

#### Option 3: Traditional Server (Nginx)
1. Build the project: `npm run build`
2. Copy `dist` folder to server
3. Configure Nginx to serve static files
4. Point domain to server

### Nginx Configuration Example
```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /var/www/admin-panel/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://your-backend-server:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Testing

### Test API Connectivity
```bash
# Test backend health
curl http://localhost:5000/api/admin/dashboard-stats

# Should return JSON with success: true
```

### Test Frontend
1. Open DevTools (F12)
2. Go to Network tab
3. Refresh dashboard
4. Verify all API calls return 200 status
5. Check Console for any errors

## Common Issues

### Issue 1: CORS Errors
**Solution**: Ensure backend has CORS enabled for frontend origin
```javascript
// In backend server.js
const cors = require('cors');
app.use(cors({
  origin: 'http://localhost:5173', // or your frontend URL
  credentials: true
}));
```

### Issue 2: 401 Unauthorized
**Solution**: 
1. Clear localStorage
2. Login again
3. Check if token is being sent in headers

### Issue 3: Dashboard Shows No Data
**Solution**:
1. Check if backend is running
2. Verify database has data
3. Check API responses in Network tab
4. Verify .env file has correct API_URL

### Issue 4: Charts Not Rendering
**Solution**:
```bash
npm install recharts
npm install react-icons
```

## Performance Optimization

### Current Optimizations
- Parallel API calls with `Promise.allSettled()`
- Separate loading states for initial load vs refresh
- Error boundaries for graceful failure
- Optimistic UI updates

### Future Optimizations
- Implement Redis caching for frequently accessed stats
- Add service worker for offline support
- Implement lazy loading for charts
- Add pagination for large datasets
- Implement virtual scrolling for lists

## Security Considerations

### Current Security Features
- JWT token authentication
- Request interceptors for auth headers
- Automatic redirect on 401 errors
- Protected routes

### Additional Recommendations for Production
1. Enable HTTPS for both frontend and backend
2. Implement rate limiting on backend
3. Add CSP (Content Security Policy) headers
4. Implement refresh token mechanism
5. Add request signing for sensitive operations
6. Enable audit logging for admin actions

## Monitoring

### Frontend Monitoring
- Use tools like Sentry for error tracking
- Implement Google Analytics for usage tracking
- Add performance monitoring with Web Vitals

### Backend Monitoring
- Use PM2 for process management
- Implement logging with Winston
- Add health check endpoints
- Monitor API response times

## Maintenance

### Regular Tasks
1. Check logs for errors
2. Monitor API response times
3. Review user feedback
4. Update dependencies
5. Backup database regularly

### Updates
```bash
# Check for updates
npm outdated

# Update dependencies
npm update

# Update to latest
npm install package-name@latest
```

## Support & Documentation

- **API Documentation**: See `DASHBOARD_INTEGRATION.md`
- **Backend Setup**: See `backend-mother-teresa/README.md`
- **Frontend Components**: See `dradminpanel/README.md`

## Team Contacts

For technical support:
- Backend Issues: Check backend logs
- Frontend Issues: Check browser console
- API Issues: Check Network tab in DevTools

---

**Last Updated**: January 2026
**Version**: 1.0.0
**Status**: Production Ready ✅
