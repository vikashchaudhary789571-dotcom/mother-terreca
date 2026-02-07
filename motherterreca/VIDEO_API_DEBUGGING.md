# Video API Debugging Guide

## Debug Information Added

### 1. Console Logging
The following console logs have been added to help debug:

**VideoList Component:**
- Logs when fetching videos starts
- Logs the hospital ID being used
- Logs the complete API response
- Logs number of videos loaded
- Logs detailed error information

**VideoUpload Component:**
- Logs when upload starts
- Logs hospital ID and file details
- Logs the upload response
- Logs detailed error information

### 2. Debug UI Elements

**VideoList Component:**
- Shows a debug info bar at the top with:
  - Current Hospital ID
  - Total videos count
  - Loading status
- Enhanced error display showing:
  - Hospital ID being used
  - API endpoint being called
  - Detailed error message
  - Retry button

**VideoUpload Component:**
- Better error messages for common issues:
  - 404 errors (backend not running)
  - Network errors (connection issues)
  - Upload failures with details

### 3. How to Debug

#### Step 1: Check Console Logs
Open browser DevTools (F12) and check the Console tab for:
```
Fetching videos for hospital: [ID]
API Response: { ... }
Videos loaded: [count]
```

#### Step 2: Check Network Tab
1. Open DevTools → Network tab
2. Filter by "Fetch/XHR"
3. Look for requests to `/videos/hospital/:id`
4. Check the response status and data

#### Step 3: Verify Backend is Running
Make sure your backend server is running on the correct port (default: 5000)

#### Step 4: Check Hospital ID
The debug bar shows the Hospital ID being used. Verify it's correct.

#### Step 5: Test API Manually
You can test the API directly:
```bash
# Get videos for a hospital
curl https://nk4.soarasf.com/api/videos/hospital/YOUR_HOSPITAL_ID

# Or in browser:
https://nk4.soarasf.com/api/videos/hospital/YOUR_HOSPITAL_ID
```

### 4. Common Issues and Solutions

#### Issue: "No videos found" but backend has data
**Solution:** Check if the hospital ID matches. The debug bar shows the ID being used.

#### Issue: "Cannot connect to server"
**Solution:** 
- Check if backend is running
- Verify VITE_API_URL in .env file
- Check if port 5000 is open

#### Issue: "Video endpoint not found"
**Solution:**
- Verify backend video routes are properly set up
- Check if `/api/videos/hospital/:id` endpoint exists
- Verify middleware and authentication

#### Issue: Videos not showing after upload
**Solution:**
- Check console logs for upload response
- Verify the hospital_id in uploaded video matches current user
- Check if video status is 'published'

### 5. Environment Setup

Make sure your `.env` file has:
```env
VITE_API_URL=https://nk4.soarasf.com/api
```

### 6. Backend Requirements

Ensure these endpoints are working:
- `GET /api/videos/hospital/:hospitalId` - Get hospital videos
- `POST /api/videos/upload` - Upload new video
- `DELETE /api/videos/:videoId` - Delete video
- `GET /api/videos/:videoId/analytics` - Get analytics

### 7. Authentication

Videos API requires authentication. Make sure:
1. User is logged in
2. JWT token is in localStorage as 'token'
3. Token is valid and not expired
4. User has permission to access videos

### 8. Quick Test

To quickly test if APIs are working:

1. **Open Browser Console**
2. **Run these commands:**
```javascript
// Check if token exists
console.log('Token:', localStorage.getItem('token'));

// Check API base URL
console.log('API URL:', import.meta.env.VITE_API_URL);

// Check current user
console.log('User:', localStorage.getItem('user'));
```

3. **Check Network requests** when loading the page

### 9. Remove Debug Info

Once debugging is complete, you can remove:
- The debug info bar in VideoList component (lines with background: '#f0f8ff')
- Console.log statements (optional, but recommended for production)

### 10. Next Steps if Still Not Working

1. Verify backend is actually running: `https://nk4.soarasf.com/api`
2. Test backend endpoint directly with Postman/curl
3. Check backend logs for errors
4. Verify MongoDB connection
5. Check if multer is configured for file uploads
6. Verify video model and schema
7. Check backend authentication middleware

---

**Note:** All debug features are non-breaking and can be left in during development. Remove console.logs and debug UI elements before production deployment.
