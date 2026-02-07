# Privacy Policy & Terms Integration Guide

## Overview
This integration provides role-based Privacy Policy and Terms & Conditions viewing for all user types in the Mother Teresa Medical platform.

## Files Created

### 1. API Service
- **File**: `src/services/privacyPolicyAPI.ts`
- **Purpose**: Handles API calls to fetch privacy policies by entity type
- **Functions**:
  - `getPrivacyPolicyByType(entityType)` - Fetches privacy policy for specific role
  - `getTermsAndConditions(entityType)` - Fetches terms & conditions

### 2. Components
- **File**: `src/components/shared/PrivacyPolicyViewer.tsx`
- **Purpose**: Displays privacy policy/terms content dynamically
- **Features**:
  - Loading states
  - Error handling
  - Version display
  - Effective date
  - HTML content rendering

- **File**: `src/components/shared/SettingsPage.tsx`
- **Purpose**: Settings page with tabs for Privacy Policy and Terms
- **Features**:
  - Tab navigation
  - Role-based content
  - Responsive design

### 3. Styles
- `src/components/shared/PrivacyPolicyViewer.css`
- `src/components/shared/SettingsPage.css`

## Integration Steps

### For App User (Patient)
```tsx
import SettingsPage from '../components/shared/SettingsPage';

// In your dashboard/sidebar
<SettingsPage 
  entityType="appUser" 
  userRole="Patient"
/>
```

### For Hospital
```tsx
import SettingsPage from '../components/shared/SettingsPage';

// In hospital dashboard
<SettingsPage 
  entityType="hospital" 
  userRole="Hospital"
/>
```

### For Clinic
```tsx
import SettingsPage from '../components/shared/SettingsPage';

// In clinic dashboard
<SettingsPage 
  entityType="clinic" 
  userRole="Clinic"
/>
```

### For Medical/General
```tsx
import SettingsPage from '../components/shared/SettingsPage';

// For general medical entities
<SettingsPage 
  entityType="medical" 
  userRole="Medical Professional"
/>
```

## Sidebar Integration Example

```tsx
// Add to your sidebar navigation
const sidebarItems = [
  { id: 'dashboard', label: 'Dashboard', icon: '🏠' },
  { id: 'appointments', label: 'Appointments', icon: '📅' },
  { id: 'settings', label: 'Settings', icon: '⚙️' }, // NEW
  // ... other items
];

// In your render
{activeTab === 'settings' && (
  <SettingsPage 
    entityType="appUser" // or hospital/clinic/medical based on role
    userRole="Patient" 
  />
)}
```

## API Endpoints Used

### Get Privacy Policy (Public)
```
GET https://nk4.soarasf.com/api/privacy-policy/:entityType
```

**Entity Types:**
- `appUser` - For patients/app users
- `hospital` - For hospitals
- `clinic` - For clinics
- `medical` - For general medical entities

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "...",
    "entityType": "appUser",
    "title": "Privacy Policy for App Users",
    "content": "<p>HTML content here...</p>",
    "description": "Brief description",
    "effectiveDate": "2026-01-24T00:00:00.000Z",
    "version": 1,
    "isActive": true,
    "createdAt": "2026-01-24T07:00:00.000Z",
    "updatedAt": "2026-01-24T07:00:00.000Z"
  }
}
```

## Features

✅ **Role-Based Content**: Different privacy policies for different user types
✅ **Dynamic Loading**: Fetches latest policies from backend
✅ **Version Tracking**: Shows policy version and effective date
✅ **HTML Support**: Renders formatted HTML content
✅ **Error Handling**: Graceful error states with retry option
✅ **Loading States**: User-friendly loading indicators
✅ **Responsive Design**: Works on all device sizes
✅ **Tab Navigation**: Easy switching between Privacy Policy and Terms

## Styling Customization

Modify CSS files to match your theme:
- Primary colors: `#667eea`, `#764ba2` (gradient)
- Background: `#f8f9fa`
- Text: `#2c3e50`, `#34495e`

## Testing

1. **Check API Connection**:
```bash
curl https://nk4.soarasf.com/api/privacy-policy/appUser
```

2. **Verify in Browser**:
- Navigate to Settings page
- Check both tabs (Privacy Policy & Terms)
- Test on different roles
- Verify responsive design on mobile

## Troubleshooting

### API Not Loading
- Check network connection
- Verify API endpoint is accessible
- Check browser console for CORS errors
- Ensure backend server is running

### Content Not Displaying
- Check if privacy policy exists for that entity type
- Verify `isActive` is true in database
- Check browser console for errors

### Styling Issues
- Clear browser cache
- Check CSS imports
- Verify file paths

## Production Checklist

- ✅ API service created
- ✅ Components created
- ✅ Styles added
- ✅ Integration guide provided
- ⏳ Add to sidebar navigation (role-specific)
- ⏳ Test on production URL
- ⏳ Verify all entity types
- ⏳ Mobile responsive testing

## Support

For issues or questions, check:
1. Browser console logs
2. Network tab for API calls
3. Backend logs for server errors
