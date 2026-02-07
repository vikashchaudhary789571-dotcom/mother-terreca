export interface User {
  id: string;
  name: string;
  email: string;
  role: 'hospital' | 'clinic' | 'pharmacy' | 'medical';
  profileImage?: string;
  verified: boolean;
  phone?: string;
  website?: string;
  description?: string;
  address?: {
    street?: string;
    landmark?: string;
    city?: string;
    district?: string;
    state?: string;
    pincode?: string;
    country?: string;
  };
  geoLocation?: {
    type?: string;
    coordinates?: number[]; // [longitude, latitude]
    formattedAddress?: string;
  };
  contactNumbers?: Array<{
    type: string;
    number: string;
    isActive: boolean;
  }>;
  businessHours?: {
    is24Hours?: boolean;
    monday?: { open: string; close: string; isClosed: boolean };
    tuesday?: { open: string; close: string; isClosed: boolean };
    wednesday?: { open: string; close: string; isClosed: boolean };
    thursday?: { open: string; close: string; isClosed: boolean };
    friday?: { open: string; close: string; isClosed: boolean };
    saturday?: { open: string; close: string; isClosed: boolean };
    sunday?: { open: string; close: string; isClosed: boolean };
  };
  socialLinks?: {
    facebook?: string;
    instagram?: string;
    twitter?: string;
    linkedin?: string;
    youtube?: string;
  };
  images?: {
    logo?: string;
    banner?: string;
    gallery?: Array<{
      url: string;
      caption?: string;
    }>;
    certificates?: string[];
  };
  hospitalDetails?: {
    registrationNumber?: string;
    establishedYear?: number;
    totalBeds?: number;
    icuBeds?: number;
    emergencyServices?: boolean;
    ambulanceService?: boolean;
    ambulanceNumber?: string;
    insuranceAccepted?: string[];
    paymentModes?: string[];
    accreditations?: Array<{
      name: string;
      certificateUrl?: string;
      validTill?: string;
    }>;
    specialties?: Array<{
      name: string;
      description?: string;
      isActive: boolean;
    }>;
    facilities?: Array<{
      name: string;
      description?: string;
      icon?: string;
    }>;
    doctors?: Array<{
      name: string;
      designation?: string;
      specialization?: string;
      degrees?: string[];
      experience?: string;
      consultationFee?: number;
      availableDays?: string[];
      timings?: {
        from: string;
        to: string;
      };
      photo?: string;
      isActive: boolean;
    }>;
  };
  medicalDetails?: {
    licenseNumber?: string;
    drugLicenseNumber?: string;
    gstNumber?: string;
    establishedYear?: number;
    storeType?: 'retail' | 'wholesale' | 'both';
    services?: string[];
    deliveryAvailable?: boolean;
    specialties?: string[];
    brandsAvailable?: string[];
    paymentModes?: string[];
    genericMedicinesAvailable?: boolean;
    discountPercentage?: number;
    pharmacist?: {
      name?: string;
      phone?: string;
      designation?: string;
      registrationNumber?: string;
      degrees?: string[];
      certificates?: any[];
      photos?: Array<{
        url: string;
        caption?: string;
        uploadedAt?: string;
      }>;
      experience?: number;
      availableDays?: string[];
      photo?: string;
      timings?: {
        from: string;
        to: string;
      };
      serviceDiscounts?: any[];
      isActive?: boolean;
    };
  };
  isActive?: boolean;
  isVerified?: boolean;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: any;
}

export interface Hospital {
  id: string;
  name: string;
  address: string;
  specialties: string[];
  contactNumber: string;
  email: string;
  website?: string;
  profileImage?: string;
  rating: number;
  totalReviews: number;
}

export interface Doctor {
  id: string;
  name: string;
  degree: string;
  specialization: string;
  experience: number;
  hospitalId?: string;
  clinicId?: string;
  profileImage?: string;
  rating: number;
}

export interface Post {
  id: string;
  type: 'video' | 'story' | 'about';
  title: string;
  description: string;
  content: string;
  mediaUrl?: string;
  thumbnail?: string;
  authorId: string;
  authorName: string;
  hospitalId?: string;
  clinicId?: string;
  pharmacyId?: string;
  tags: string[];
  likes: number;
  comments: number;
  shares: number;
  visibility: 'public' | 'members' | 'private';
  createdAt: Date;
  publishedAt?: Date;
  status: 'draft' | 'published' | 'scheduled';
}

export interface Wallet {
  id: string;
  userId: string;
  balance: number;
  totalEarned: number;
  totalSpent: number;
  currency: string;
}

export interface Transaction {
  id: string;
  walletId: string;
  type: 'credit' | 'debit';
  amount: number;
  description: string;
  source: 'referral' | 'membership' | 'treatment' | 'admin' | 'payment';
  status: 'pending' | 'completed' | 'failed';
  createdAt: Date;
  completedAt?: Date;
}

export interface Membership {
  id: string;
  userId: string;
  type: 'basic' | 'premium' | 'gold';
  price: number;
  duration: number; // in days
  benefits: string[];
  isActive: boolean;
  startDate: Date;
  endDate: Date;
}