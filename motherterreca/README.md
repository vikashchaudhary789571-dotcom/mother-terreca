# Mother Terecca - Healthcare Management Platform

A comprehensive healthcare management dashboard built with React and TypeScript, featuring role-based authentication and specialized dashboards for different healthcare providers.

## 🏥 Overview

Mother Terecca is a modern healthcare management platform that connects patients with partner hospitals, clinics, pharmacies, and pathology labs. The platform includes membership-based discounts, referral systems, content sharing, and integrated coin flow management.

## ✨ Features

### 🔐 Role-Based Authentication
- **Hospital**: Complete hospital management with patient records and video content sharing
- **Clinic**: Doctor-focused dashboard with appointment management and medical content
- **Pharmacy**: Medicine inventory, prescription management, and health awareness content
- **Pathology/Lab**: Test catalog management, result delivery, and laboratory services

### 📊 Dashboard Features
- **Statistics & Analytics**: Real-time metrics and performance tracking
- **Content Management**: Video posts, health stories, and informational content
- **Coin Flow Management**: Digital wallet system with referral rewards
- **Post Creation**: Rich media content creation with scheduling options
- **Social Features**: Like, comment, share functionality for healthcare content

### 💰 Coin Flow System
- **Digital Wallet**: Integrated wallet system for all user roles
- **Referral Program**: 50% commission on successful referrals
- **Transaction History**: Complete audit trail of all transactions
- **Auto-disbursement**: Automated credit system for referral rewards

### 📱 Content Types
- **Video Posts**: Educational medical videos with metadata
- **Health Stories**: Written content about medical insights and patient success stories
- **About/Information**: Hospital, clinic, and pharmacy profile information
- **Scheduled Publishing**: Content scheduling and draft management

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn

### Installation
1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:5173](http://localhost:5173) in your browser

### Default Login Credentials
You can use any email and password combination with the following roles:
- **Hospital**: Select "Hospital" role
- **Clinic**: Select "Clinic" role  
- **Pharmacy**: Select "Pharmacy" role
- **Medical**: Select "Medical" role (Pathology/Lab)

## 🏗️ Project Structure

```
src/
├── components/
│   ├── hospital/           # Hospital dashboard components
│   │   ├── HospitalDashboard.tsx
│   │   └── HospitalDashboard.css
│   ├── clinic/             # Clinic dashboard components
│   │   ├── ClinicDashboard.tsx
│   │   └── ClinicDashboard.css
│   ├── pharmacy/           # Pharmacy/Lab dashboard components
│   │   ├── PharmacyDashboard.tsx
│   │   └── PharmacyDashboard.css
│   ├── shared/             # Shared components
│   │   ├── PostCreator.tsx # Content creation modal
│   │   ├── PostCreator.css
│   │   ├── WalletWidget.tsx # Coin wallet component
│   │   └── WalletWidget.css
│   ├── Login.tsx           # Authentication component
│   └── Login.css
├── contexts/
│   └── AuthContext.tsx     # Authentication state management
├── types/
│   └── index.ts            # TypeScript type definitions
├── App.tsx                 # Main application component
├── App.css                 # Global styles
└── main.tsx               # Application entry point
```

## 🎨 Design Features

### Color Schemes by Role
- **Hospital**: Blue gradient theme (#667eea to #764ba2)
- **Clinic**: Light blue theme (#4facfe to #00f2fe)
- **Pharmacy/Lab**: Teal theme (#a8edea to #fed6e3)
- **Login**: Purple gradient theme

### Responsive Design
- Mobile-first approach
- Tablet and desktop optimized layouts
- Touch-friendly interface elements
- Accessible design patterns

## 🔧 Technical Stack

- **Frontend**: React 18 + TypeScript
- **Build Tool**: Vite
- **Styling**: CSS3 with custom properties
- **State Management**: React Context API
- **Local Storage**: Browser localStorage for session persistence

## 📋 Features by Role

### 🏥 Hospital Dashboard
- Patient management overview
- Video content creation and scheduling
- Revenue and membership tracking
- Appointment management
- Analytics and insights

### 🩺 Clinic Dashboard  
- Doctor schedule management
- Patient consultation tracking
- Medical content sharing
- Health tips and educational videos
- Clinic profile management

### 💊 Pharmacy Dashboard
- Medicine inventory tracking
- Prescription management
- Lab test coordination
- Health awareness content
- Customer relationship management

### 🧪 Pathology/Lab Dashboard
- Test catalog management
- Result delivery system
- Sample tracking
- Quality assurance metrics
- Customer communication

## 🎯 Key Components

### Authentication System
- Role-based login with visual role selection
- Session persistence using localStorage
- Protected routes based on user role
- Smooth authentication flow

### Wallet System
- Real-time balance display
- Transaction history
- Referral tracking
- Automatic credit disbursement
- Multi-currency support (INR)

### Content Management
- Rich text editor for posts
- Media upload capabilities
- Content scheduling
- Draft management
- Social interaction features

## 🚧 Future Enhancements

- Patient management modules
- Advanced appointment scheduling
- Payment gateway integration
- Real-time notifications
- Mobile application
- Advanced analytics and reporting
- Video call integration
- Prescription validation system

## 👥 About BHOOMI TECHZONE

This project is developed by **BHOOMI TECHZONE**, specializing in creating beautiful websites and comprehensive digital ecosystems for healthcare providers. We combine aesthetics, functionality, and results-driven digital solutions.

**Services:**
- Website Development
- Mobile App Development
- Healthcare Software Solutions
- Digital Marketing
- ERP/CRM Development

**Contact:** www.bhoomitechzone.in

## 📄 License

This project is developed as part of a healthcare management solution proposal. All rights reserved to BHOOMI TECHZONE.

---

**Note:** This is a demo/prototype version. Some features are marked as "Coming Soon" and will be implemented in subsequent development phases.

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
