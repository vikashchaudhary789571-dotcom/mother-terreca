// Medical Store Registration Types based on API structure

export interface MedicalStoreRegistrationData {
  // Basic Information
  name: string;
  email: string;
  password: string;
  phone: string;
  role: 'medical';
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

  // Medical Store Specific Details
  medicalDetails: {
    licenseNumber: string;
    drugLicenseNumber: string;
    gstNumber?: string;
    establishedYear: number;
    storeType: 'retail' | 'wholesale' | 'both';
    pharmacist: Pharmacist;
    services: MedicalService[];
    deliveryAvailable: boolean;
    deliveryRadius?: number;
    freeDeliveryAbove?: number;
    deliveryCharges?: number;
    specialties: string[]; // Array of specialization IDs
    brandsAvailable: string[];
    paymentModes: string[];
    genericMedicinesAvailable: boolean;
    discountPercentage?: number;
  };

  // Financial Information
  coinAcceptancePercentage?: number;
  accountDetails?: {
    bankName: string;
    accountHolderName: string;
    accountNumber: string;
    ifscCode: string;
    upiId?: string;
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

export interface Pharmacist {
  name: string;
  registrationNumber: string;
  degrees: string[];
  photo?: File;
}

export interface MedicalService {
  name: string;
  isAvailable: boolean;
}

export interface MedicalFiles {
  logo?: File;
  banner?: File;
  gallery: File[];
  certificates: File[];
  pharmacistPhoto?: File;
  pharmacistGallery: File[];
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

// Medical Store Types
export const STORE_TYPES = [
  { id: 'retail', name: 'Retail Pharmacy' },
  { id: 'wholesale', name: 'Wholesale Distributor' },
  { id: 'both', name: 'Retail & Wholesale' }
];

// Medical Services
export const MEDICAL_SERVICES = [
  'Prescription Medicines',
  'OTC Medicines',
  'Health Supplements',
  'Medical Devices',
  'Baby Care Products',
  'Personal Care',
  'Ayurvedic Medicines',
  'Homeopathic Medicines',
  'Surgical Items',
  'First Aid Supplies',
  'Home Delivery',
  'Online Consultation',
  'Blood Pressure Check',
  'Blood Sugar Check',
  'Weight Monitoring'
];

// Pharmaceutical Brands
export const PHARMACEUTICAL_BRANDS = [
  'Cipla',
  'Sun Pharma',
  'Dr. Reddy\'s',
  'Mankind',
  'Himalaya',
  'Dabur',
  'Lupin',
  'Aurobindo',
  'Cadila',
  'Glenmark',
  'Torrent',
  'Zydus',
  'Abbott',
  'Pfizer',
  'Novartis',
  'GSK',
  'Sanofi',
  'Bayer',
  'Johnson & Johnson',
  'Merck'
];

// Pharmacist Degrees
export const PHARMACIST_DEGREES = [
  'D.Pharm',
  'B.Pharm',
  'M.Pharm',
  'Pharm.D',
  'PhD Pharmacy'
];

// Days of Week
export const DAYS_OF_WEEK = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 
  'Friday', 'Saturday', 'Sunday'
];

// Payment Modes
export const PAYMENT_MODES = [
  'Cash',
  'Card',
  'UPI',
  'Net Banking',
  'Paytm',
  'PhonePe',
  'Google Pay',
  'Amazon Pay',
  'Cheque',
  'Credit'
];

// Indian States
export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
  'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim',
  'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand',
  'West Bengal', 'Delhi', 'Chandigarh', 'Jammu and Kashmir', 'Ladakh'
];