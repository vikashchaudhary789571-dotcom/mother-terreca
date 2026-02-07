// Clinic Registration Types based on API structure

export interface ClinicRegistrationData {
  // Basic Information
  name: string;
  email: string;
  password: string;
  phone: string;
  whatsappNumber?: string;
  role: 'clinic';
  description?: string;
  website?: string;

  // Address Information
  address: {
    street: string;
    landmark?: string;
    district: string;
    state: string;
    pincode: string;
    country: string;
  };

  // Geo Location
  geoLocation?: {
    type: 'Point';
    coordinates: [number, number]; // [longitude, latitude]
    formattedAddress?: string;
  };

  // Contact Numbers
  contactNumbers: ContactNumber[];

  // Business Hours
  businessHours: BusinessHours;

  // Social Links
  socialLinks?: {
    facebook?: string;
    instagram?: string;
    twitter?: string;
    linkedin?: string;
    youtube?: string;
  };

  // Account Details
  accountDetails: {
    bankName: string;
    accountNumber: string;
    accountHolderName: string;
    ifscCode: string;
    branchName?: string;
    accountType?: string;
    panNumber?: string;
    gstNumber?: string;
  };

  // Coin Acceptance
  coinAcceptancePercentage?: number;

  // Clinic Specific Details
  clinicDetails: {
    clinicType: string;
    registrationNumber: string;
    establishedYear: number;
    specialties: string[]; // Array of specialization IDs
    doctors: Doctor[];
    services: Service[];
    facilities: string[];
    homeVisitAvailable: boolean;
    homeVisitCharges?: number;
    onlineConsultation: boolean;
    onlineConsultationFee?: number;
    insuranceAccepted: string[];
    paymentModes: string[];
  };
}

export interface ContactNumber {
  type: 'primary' | 'secondary' | 'emergency' | 'whatsapp' | 'landline';
  number: string;
  isActive: boolean;
}

export interface BusinessHours {
  monday: DaySchedule;
  tuesday: DaySchedule;
  wednesday: DaySchedule;
  thursday: DaySchedule;
  friday: DaySchedule;
  saturday: DaySchedule;
  sunday: DaySchedule;
  is24Hours: boolean;
  timezone: string;
}

export interface DaySchedule {
  open: string;
  close: string;
  isClosed: boolean;
}

export interface Doctor {
  name: string;
  phone: string;
  designation: string;
  specialization: string; // Specialization ID
  degrees: string[];
  experience: number;
  consultationFee: number;
  availableDays: string[];
  timings: {
    from: string;
    to: string;
  };
  isActive: boolean;
  photo?: File;
}

export interface Service {
  name: string;
  description: string;
  price: number;
}

export interface ClinicFiles {
  logo?: File;
  banner?: File;
  gallery: File[];
  certificates: File[];
  doctorPhotos: { [key: number]: File };
  doctorGallery?: { [key: number]: File[] };
}

export interface ValidationErrors {
  [key: string]: string;
}

export interface FormStep {
  id: string;
  title: string;
  description: string;
  isCompleted: boolean;
  isActive: boolean;
}

// Clinic Types
export const CLINIC_TYPES = [
  { id: 'dental', name: 'Dental Clinic' },
  { id: 'eye', name: 'Eye Clinic' },
  { id: 'skin', name: 'Dermatology Clinic' },
  { id: 'pediatric', name: 'Pediatric Clinic' },
  { id: 'gynecology', name: 'Gynecology Clinic' },
  { id: 'orthopedic', name: 'Orthopedic Clinic' },
  { id: 'general', name: 'General Clinic' },
  { id: 'cardiac', name: 'Cardiac Clinic' },
  { id: 'neuro', name: 'Neuro Clinic' },
  { id: 'oncology', name: 'Oncology Clinic' }
];

// Facilities Options
export const CLINIC_FACILITIES = [
  'Digital X-Ray',
  'Ultrasound',
  'ECG Machine',
  'Laboratory',
  'Pharmacy',
  'Sterilization Equipment',
  'Emergency Services',
  'Waiting Area',
  'Parking Facility',
  'Wi-Fi',
  'Air Conditioning',
  'Wheelchair Access',
  'Online Booking',
  'Home Visit Service'
];

// Days of Week
export const DAYS_OF_WEEK = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 
  'Friday', 'Saturday', 'Sunday'
];

// Insurance Providers
export const INSURANCE_PROVIDERS = [
  'Star Health',
  'ICICI Lombard',
  'HDFC Ergo',
  'Max Bupa',
  'Care Health',
  'Bajaj Allianz',
  'Aditya Birla',
  'Reliance General',
  'Tata AIG',
  'United India'
];

// Payment Modes
export const PAYMENT_MODES = [
  'Cash',
  'Card',
  'UPI',
  'Net Banking',
  'EMI',
  'Insurance',
  'Paytm',
  'PhonePe',
  'Google Pay',
  'Cheque'
];