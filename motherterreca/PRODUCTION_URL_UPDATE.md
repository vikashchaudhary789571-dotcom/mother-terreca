# Production URL Configuration - Complete

## ✅ Changes Made

### 1. **API Base URL Configuration**
**File:** `src/utils/api.ts`
- Changed base URL from `import.meta.env.VITE_API_URL || 'http://localhost:5000/api'` 
- To: `'https://nk4.soarasf.com/api'` (hardcoded production URL)
- Added export: `export const MEDIA_BASE_URL = 'https://nk4.soarasf.com';`

### 2. **Media URL Utilities**
**New File:** `src/utils/mediaUtils.ts`
- Created utility functions for handling media URLs:
  - `getMediaUrl()` - Converts relative paths to full production URLs
  - `getVideoUrl()` - Gets full video URL
  - `getImageUrl()` - Gets full image URL  
  - `getThumbnailUrl()` - Gets full thumbnail URL
- Base URL: `https://nk4.soarasf.com`

### 3. **Specialization API**
**File:** `src/services/specializationAPI.ts`
- Removed fallback endpoints
- Now only uses: `'https://nk4.soarasf.com/api/specializations'`

### 4. **Network Utils**
**File:** `src/utils/networkUtils.ts`
- Updated all endpoint configurations:
  - `BASE_HTTPS`: `'https://nk4.soarasf.com/api'`
  - `BASE_HTTP`: `'https://nk4.soarasf.com/api'`
  - `LOCAL`: `'https://nk4.soarasf.com/api'`

### 5. **Video Components**
**Files Updated:**
- `src/components/shared/VideoView.tsx`
  - Imported `getVideoUrl`, `getThumbnailUrl`
  - Updated video source: `getVideoUrl(video.video_url)`
  - Updated poster: `getThumbnailUrl(video.thumbnail)`

- `src/components/shared/VideoList.tsx`
  - Imported `getThumbnailUrl`
  - Updated thumbnail: `getThumbnailUrl(video.thumbnail)`

- `src/components/shared/VideoEdit.tsx`
  - Imported `getVideoUrl`, `getThumbnailUrl`
  - Updated initial preview states with production URLs

### 6. **QR Code Generator**
**File:** `src/components/shared/QRCodeGenerator.tsx`
- Imported `getImageUrl`
- Updated QR code image display: `getImageUrl(qrData.qrCodeImage)`
- Updated print template with production URL

### 7. **Dashboard Components**

**Hospital Dashboard** (`src/components/hospital/HospitalDashboard.tsx`):
- Imported `getImageUrl`
- Updated profile image: `getImageUrl(user.profileImage)`
- Updated gallery images: `getImageUrl(img.url)`

**Clinic Dashboard** (`src/components/clinic/ClinicDashboard.tsx`):
- Imported `getImageUrl`
- Updated profile image: `getImageUrl(user.profileImage)`

**Medical Dashboard** (`src/components/medical/MedicalDashboard.tsx`):
- Imported `getImageUrl`
- Updated profile image: `getImageUrl(user.profileImage)`

**Pharmacy Dashboard** (`src/components/pharmacy/PharmacyDashboard.tsx`):
- Imported `getImageUrl`
- Updated profile image: `getImageUrl(user.profileImage)`

## 📋 Summary

### API Endpoints
All API calls now use: **`https://nk4.soarasf.com/api`**

### Media Files (Images/Videos)
All media files now use: **`https://nk4.soarasf.com/[path]`**

Example:
- Backend stores: `/uploads/videos/video123.mp4`
- Frontend displays: `https://nk4.soarasf.com/uploads/videos/video123.mp4`

### Files Modified
1. ✅ api.ts - Base URL configuration
2. ✅ mediaUtils.ts - NEW utility file created
3. ✅ specializationAPI.ts - Production endpoint only
4. ✅ networkUtils.ts - All endpoints to production
5. ✅ VideoView.tsx - Video and thumbnail URLs
6. ✅ VideoList.tsx - Thumbnail URLs
7. ✅ VideoEdit.tsx - Preview URLs
8. ✅ QRCodeGenerator.tsx - QR image URLs
9. ✅ HospitalDashboard.tsx - Profile and gallery images
10. ✅ ClinicDashboard.tsx - Profile images
11. ✅ MedicalDashboard.tsx - Profile images
12. ✅ PharmacyDashboard.tsx - Profile images

## 🚀 Deployment Notes

### Backend Requirements
1. Ensure backend is running on `https://nk4.soarasf.com`
2. CORS should allow requests from frontend origin
3. Static file serving configured for `/uploads` directory
4. All API routes under `/api` prefix

### Frontend Build
No environment variables needed - production URL is hardcoded:
```bash
npm run build
```

### Testing Checklist
- [ ] API calls successful
- [ ] User registration working
- [ ] Images displaying correctly
- [ ] Videos playing correctly
- [ ] QR codes generating and displaying
- [ ] Dashboard profile images showing
- [ ] Gallery images displaying
- [ ] Video thumbnails showing
- [ ] All media paths using production URLs

## 🔧 Reverting to Development

To revert back to localhost for development:

1. **api.ts**: Change back to:
```typescript
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const MEDIA_BASE_URL = import.meta.env.VITE_MEDIA_URL || 'http://localhost:5000';
```

2. **specializationAPI.ts**: Add back fallback endpoints
3. **networkUtils.ts**: Restore localhost endpoints

## ✨ Benefits

1. **No Environment Variables Needed** - Production URL hardcoded
2. **Consistent Media URLs** - All images/videos use production server
3. **Centralized Configuration** - Easy to update in one place
4. **Type-Safe Utilities** - TypeScript support for media URLs
5. **Flexible Path Handling** - Works with both relative and absolute paths
