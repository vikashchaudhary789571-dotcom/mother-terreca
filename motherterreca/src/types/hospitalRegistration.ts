// Complete Hospital Registration Types
export interface Address {
  street: string;
  landmark?: string;
  district: string;
  state: string;
  pincode: string;
  country: string;
}

export interface GeoLocation {
  type: 'Point';
  coordinates: [number, number]; // [longitude, latitude]
  formattedAddress?: string;
}

export interface ContactNumber {
  type: 'primary' | 'secondary' | 'emergency' | 'whatsapp' | 'landline';
  number: string;
  isActive: boolean;
}

export interface BusinessHour {
  open: string; // HH:MM format
  close: string; // HH:MM format
  isClosed: boolean;
}

export interface BusinessHours {
  monday: BusinessHour;
  tuesday: BusinessHour;
  wednesday: BusinessHour;
  thursday: BusinessHour;
  friday: BusinessHour;
  saturday: BusinessHour;
  sunday: BusinessHour;
  is24Hours: boolean;
  timezone: string;
}

export interface SocialLinks {
  facebook?: string;
  instagram?: string;
  twitter?: string;
  linkedin?: string;
  youtube?: string;
}

export interface Doctor {
  name: string;
  phone: string;
  designation: string;
  specialization: string; // ObjectId
  degrees: string[];
  experience: number;
  consultationFee: number;
  availableDays: string[];
  timings: {
    from: string;
    to: string;
  };
  isActive: boolean;
}

export interface Facility {
  name: string;
  description: string;
  icon: string;
}

export interface Accreditation {
  name: string;
  certificateUrl: string;
  validTill: string; // YYYY-MM-DD format
}

export interface HospitalDetails {
  registrationNumber: string;
  establishedYear: number;
  totalBeds: number;
  icuBeds: number;
  specializations: string[]; // ObjectIds
  doctors: Doctor[];
  facilities: Facility[];
  emergencyServices: boolean;
  ambulanceService: boolean;
  ambulanceNumber?: string;
  insuranceAccepted: string[];
  paymentModes: string[];
  accreditations: Accreditation[];
}

export interface AccountDetails {
  bankName: string;
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
  upiId?: string;
}

export interface HospitalRegistrationData {
  // Basic Info
  name: string;
  email: string;
  password: string;
  phone: string;
  whatsappNumber?: string;
  role: 'hospital';
  description?: string;
  website?: string;

  // Address & Location
  address: Address;
  geoLocation?: GeoLocation;

  // Contact Information
  contactNumbers: ContactNumber[];

  // Business Hours
  businessHours: BusinessHours;

  // Files (for upload)
  logo?: File;
  banner?: File;
  gallery?: File[];
  certificates?: File[];
  doctorPhotos?: { [key: string]: File }; // doctorPhoto0, doctorPhoto1, etc.

  // Social Links
  socialLinks?: SocialLinks;

  // Hospital Specific Details
  hospitalDetails: HospitalDetails;

  // Coin System
  coinAcceptancePercentage?: number;

  // Account Details
  accountDetails: AccountDetails;
}

export interface FormStep {
  id: string;
  title: string;
  description: string;
  isCompleted: boolean;
  isActive: boolean;
}

export interface ValidationErrors {
  [key: string]: string | ValidationErrors;
}