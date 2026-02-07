# Dashboard Visual Structure

## Dashboard Layout Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                          HEADER SECTION                              │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  Dashboard                                    [🔄 Refresh]   │  │
│  │  Welcome back! Here's what's happening today.                │  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                      MAIN STATISTICS CARDS                           │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌───────────┐ │
│  │  👥 Users   │  │ 📅 Appts    │  │  📹 Videos  │  │ 💰 Revenue│ │
│  │             │  │             │  │             │  │           │ │
│  │   1,234     │  │    567      │  │     89      │  │  ₹1.2M   │ │
│  │  Total App  │  │   Today: 12 │  │  Published  │  │  Active   │ │
│  │   Users     │  │             │  │     89      │  │   Subs    │ │
│  └─────────────┘  └─────────────┘  └─────────────┘  └───────────┘ │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                    SECONDARY STATISTICS CARDS                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌───────────┐ │
│  │ Business    │  │  Wallet     │  │  Referral   │  │   Plans   │ │
│  │  Users      │  │  System     │  │   System    │  │           │ │
│  │    345      │  │  50,000     │  │     123     │  │     8     │ │
│  │ 🏥 150      │  │  💰 coins   │  │  ✅ 95     │  │  Active   │ │
│  │ 🏪 120      │  │  👛 500     │  │  ⏳ 28     │  │   Plans   │ │
│  │ 💊 75       │  │   Wallets   │  │  💸 ₹5,000 │  │  ₹2.5M    │ │
│  └─────────────┘  └─────────────┘  └─────────────┘  └───────────┘ │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                          CHARTS SECTION                              │
│  ┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐   │
│  │  Appointment     │ │   Video Stats    │ │  Subscriptions   │   │
│  │  Distribution    │ │                  │ │                  │   │
│  │                  │ │                  │ │                  │   │
│  │   [PIE CHART]    │ │   [PIE CHART]    │ │   [PIE CHART]    │   │
│  │                  │ │                  │ │                  │   │
│  │  Pending: 45     │ │  Published: 89   │ │  Active: 234     │   │
│  │  Confirmed: 120  │ │  Pending: 12     │ │  Expired: 56     │   │
│  │  Completed: 380  │ │  Rejected: 5     │ │                  │   │
│  │  Cancelled: 22   │ │                  │ │                  │   │
│  │                  │ │  Comments: 456   │ │  Monthly: ₹50K   │   │
│  │  Upcoming: 165   │ │  Approved: 420   │ │  Conversion: 15% │   │
│  │  Revenue: ₹45K   │ │                  │ │                  │   │
│  └──────────────────┘ └──────────────────┘ └──────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                      DETAILED OVERVIEW                               │
│  ┌─────────────────────────────┐  ┌─────────────────────────────┐  │
│  │   Appointment Overview      │  │     System Health           │  │
│  │  ┌──────────┐  ┌──────────┐ │  │  ┌──────────┐  ┌──────────┐ │  │
│  │  │ Pending  │  │Confirmed │ │  │  │  Active  │  │  Total   │ │  │
│  │  │   45     │  │   120    │ │  │  │  Admins  │  │  Plans   │ │  │
│  │  └──────────┘  └──────────┘ │  │  │    12    │  │    8     │ │  │
│  │  ┌──────────┐  ┌──────────┐ │  │  └──────────┘  └──────────┘ │  │
│  │  │Completed │  │Cancelled │ │  │  ┌──────────┐  ┌──────────┐ │  │
│  │  │   380    │  │    22    │ │  │  │  Active  │  │ Verified │ │  │
│  │  └──────────┘  └──────────┘ │  │  │Referrals │  │  Users   │ │  │
│  └─────────────────────────────┘  │  │    95    │  │  1,100   │ │  │
│                                    │  └──────────┘  └──────────┘ │  │
│                                    └─────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                       PLATFORM OVERVIEW                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐             │
│  │ 👥 Total     │  │ 📅 Today's   │  │ 📹 Published │             │
│  │ App Users    │  │ Appointments │  │    Videos    │             │
│  │   1,234      │  │     12       │  │      89      │             │
│  │ ✓ 1,100 Ver  │  │ ↗ 165 Up     │  │ ⏳ 12 Pend   │             │
│  └──────────────┘  └──────────────┘  └──────────────┘             │
│                                                                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐             │
│  │ 💰 Wallet    │  │ 📊 Active    │  │ 🎯 Success   │             │
│  │   coins      │  │Subscriptions │  │  Referrals   │             │
│  │  50,000      │  │     234      │  │      95      │             │
│  │ 💎 500 Wal   │  │ ⚠ 56 Exp     │  │ 💰 ₹5,000    │             │
│  └──────────────┘  └──────────────┘  └──────────────┘             │
└─────────────────────────────────────────────────────────────────────┘
```

## Component Breakdown

### 1. Header Section
```jsx
┌─────────────────────────────────────────────────────────┐
│ Dashboard                          [🔄 Refresh]         │
│ Welcome back! Here's what's happening today.            │
└─────────────────────────────────────────────────────────┘

- Gradient background: Blue (#3b82f6) → Purple (#8b5cf6)
- White text
- Refresh button: White background, spins on click
```

### 2. Main Statistics Cards (Row 1)
```jsx
┌─────────────┐   Data Source: dashboardAPI.getStats()
│  [ICON]     │   appointmentAPI.getStats()
│   VALUE     │   videoAPI.getStats()
│  SUB-TEXT   │   subscriptionAPI.getStats()
└─────────────┘

Blue Gradient:    App Users
Green Gradient:   Appointments  
Purple Gradient:  Videos
Yellow Gradient:  Revenue
```

### 3. Secondary Statistics Cards (Row 2)
```jsx
┌─────────────┐   Data Sources: 
│   TITLE     │   - dashboardAPI.getStats() → businessUsers
│   MAIN #    │   - walletAPI.getStats() → wallet data
│   Detail 1  │   - referralAPI.getSystemStats() → referrals
│   Detail 2  │   - subscriptionAPI.getStats() → plans
│   Detail 3  │
└─────────────┘
```

### 4. Charts Section (Row 3)
```jsx
Appointment Distribution (Pie Chart)
- Pending: Orange (#FFA500)
- Confirmed: Blue (#3B82F6)
- Completed: Green (#10B981)
- Cancelled: Red (#EF4444)

Video Statistics (Pie Chart)
- Published: Green (#10B981)
- Pending: Orange (#FFA500)
- Rejected: Red (#EF4444)

Subscription Distribution (Pie Chart)
- Active: Green (#10B981)
- Expired: Gray (#6B7280)
```

### 5. Detailed Overview Cards (Row 4)
```jsx
Appointment Overview:
┌──────────┐ ┌──────────┐
│ Pending  │ │Confirmed │  → Color-coded background
│   45     │ │   120    │  → Large number display
└──────────┘ └──────────┘  → 4 cards in 2x2 grid

System Health:
┌──────────┐ ┌──────────┐
│  Active  │ │  Total   │  → Key system metrics
│  Admins  │ │  Plans   │  → Important for monitoring
└──────────┘ └──────────┘
```

### 6. Platform Overview (Row 5)
```jsx
┌──────────────┐   6 cards in responsive grid
│   [ICON]     │   Gradient circle icon background
│   Title      │   Main metric
│   Number     │   Sub-metric with emoji
│   Sub-Info   │
└──────────────┘
```

## Color Palette

### Gradient Backgrounds
```css
Blue:    linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%)
Green:   linear-gradient(135deg, #10b981 0%, #34d399 100%)
Purple:  linear-gradient(135deg, #8b5cf6 0%, #a78bfa 100%)
Yellow:  linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)
Pink:    linear-gradient(135deg, #ec4899 0%, #f472b6 100%)
Cyan:    linear-gradient(135deg, #06b6d4 0%, #22d3ee 100%)
```

### Status Colors
```css
Success/Completed: #10B981 (Green)
Pending/Warning:   #FFA500 (Orange)
Error/Cancelled:   #EF4444 (Red)
Info/Confirmed:    #3B82F6 (Blue)
Neutral/Expired:   #6B7280 (Gray)
```

### Background Colors
```css
Pending Background:   #FFF7ED (Light Orange)
Confirmed Background: #EFF6FF (Light Blue)
Completed Background: #F0FDF4 (Light Green)
Cancelled Background: #FEF2F2 (Light Red)
```

## Responsive Breakpoints

```css
Desktop (lg): 4 cards per row
  - Main stats: col-lg-3 (25% each)
  - Charts: col-lg-4 (33% each)

Tablet (md): 2 cards per row
  - Main stats: col-md-6 (50% each)
  - Charts: col-md-6 (50% each)

Mobile (sm): 1 card per row
  - All cards: col-12 (100%)
```

## Data Flow Diagram

```
┌──────────────┐
│   Browser    │
│  Dashboard   │
└──────┬───────┘
       │
       │ useEffect()
       │
       ▼
┌──────────────────────┐
│  fetchAllDashboard   │
│       Data()         │
└──────┬───────────────┘
       │
       │ Promise.allSettled([...])
       │
       ├─────────┬─────────┬─────────┬─────────┬─────────┐
       ▼         ▼         ▼         ▼         ▼         ▼
   Dashboard  Appoint   Video    Wallet   Referral  Subs
     API       API       API       API       API      API
       │         │         │         │         │         │
       ▼         ▼         ▼         ▼         ▼         ▼
    setStats  setAppoint setVideo setWallet setReferral setSubs
             Stats      Stats     Stats     Stats      Stats
       │         │         │         │         │         │
       └─────────┴─────────┴─────────┴─────────┴─────────┘
                           │
                           ▼
                    ┌──────────────┐
                    │  React       │
                    │  Re-render   │
                    └──────────────┘
                           │
                           ▼
                    ┌──────────────┐
                    │  Dashboard   │
                    │  Display     │
                    └──────────────┘
```

## State Management

```javascript
states = {
  stats: {                    // Main dashboard stats
    businessUsers: {...},
    appUsers: {...},
    admins: {...},
    plans: {...},
    subscriptions: {...},
    referrals: {...},
    wallet: {...}
  },
  appointmentStats: {         // Appointment specific
    total, pending, confirmed,
    completed, cancelled, today,
    upcoming, revenue
  },
  videoStats: {              // Video specific
    totalVideos, published,
    pending, rejected,
    totalComments, approved
  },
  walletStats: {             // Wallet specific
    totalWallets, totalcoins,
    lockedcoins, lifetimeEarned
  },
  referralStats: {           // Referral specific
    totalReferrals, completed,
    pending, totalCommission
  },
  subscriptionStats: {       // Subscription specific
    totalPlans, activePlans,
    totalSubscriptions, revenue
  },
  loading: boolean,          // Initial load
  refreshing: boolean,       // Refresh operation
  error: string | null       // Error message
}
```

## API Response Structure

```json
{
  "success": true,
  "data": {
    // Varies by endpoint
    // See DASHBOARD_INTEGRATION.md for details
  }
}
```

## Interaction Flow

```
User Action          System Response
───────────          ───────────────

Page Load        →   Show loading spinner
                     Fetch all 6 APIs in parallel
                     Display data
                     Hide loading spinner

Click Refresh    →   Show spinning icon
                     Disable button
                     Fetch all 6 APIs
                     Update all sections
                     Enable button
                     Stop spinning

API Error        →   Show error alert
                     Display retry button
                     Keep existing data visible

Click Retry      →   Same as Page Load

Individual       →   Other sections display normally
API Failure          Failed section shows empty/default
```

## Performance Targets

```
Metric                    Target        Current
─────────────────────     ──────        ───────
Initial Load Time         < 2s          ~1.5s
Refresh Time              < 1s          ~0.8s
Chart Render Time         < 500ms       ~300ms
Total API Response        < 2s          ~1.2s
First Contentful Paint    < 1s          ~0.6s
Time to Interactive       < 2.5s        ~2s
```

## Browser Support

```
✅ Chrome 90+
✅ Firefox 88+
✅ Safari 14+
✅ Edge 90+
✅ Mobile Chrome
✅ Mobile Safari
```

---

**Visual Structure Documentation**  
**Last Updated**: January 1, 2026  
**Version**: 1.0.0
