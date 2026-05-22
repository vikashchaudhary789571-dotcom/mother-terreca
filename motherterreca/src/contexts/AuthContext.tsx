import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import type { User } from '../types';
import { userStorage } from '../utils/storage';
import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'https://motherbackend.bhoomi.cloud/api';

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string, role: string) => Promise<boolean>;
  signup: (data: SignupData | FormData) => Promise<boolean>;
  register: (data: SignupData | FormData) => Promise<boolean>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

interface SignupData {
  name: string;
  email: string;
  password: string;
  phone: string;
  role: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    pincode?: string;
    country?: string;
  };
  hospitalDetails?: any;
  clinicDetails?: any;
  medicalDetails?: any;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Load user from enhanced storage on app load
    const loadUser = async () => {
      try {
        const storedUser = userStorage.getUser();
        const token = localStorage.getItem('token');
        
        // Silent auth check without logging

        if (storedUser && typeof storedUser === 'object' && 'id' in storedUser && token) {
          // Verify token with backend
          try {
            const response = await axios.get(`${BASE_URL}/auth/me`, {
              headers: { Authorization: `Bearer ${token}` }
            });
            
            if (response.data.success) {
              const userData = response.data.data;
              const user: User = {
                id: userData.id || userData._id,
                name: userData.name,
                email: userData.email,
                role: userData.role as User['role'],
                verified: userData.isVerified || false,
                phone: userData.phone,
                website: userData.website,
                description: userData.description,
                address: userData.address,
                geoLocation: userData.geoLocation,
                contactNumbers: userData.contactNumbers,
                businessHours: userData.businessHours,
                socialLinks: userData.socialLinks,
                images: userData.images,
                hospitalDetails: userData.hospitalDetails,
                clinicDetails: userData.clinicDetails,
                medicalDetails: userData.medicalDetails,
                profileImage: userData.profileImage,
                isActive: userData.isActive,
                isVerified: userData.isVerified,
                createdAt: userData.createdAt,
                updatedAt: userData.updatedAt
              };
              setUser(user);
              userStorage.saveUser(user);
              console.log('✅ Session restored with full data:', user);
            }
          } catch (err) {
            console.warn('⚠️ Token verification failed:', err);
            // Clear invalid session
            localStorage.removeItem('token');
            userStorage.clearUser();
          }
        }
      } catch (err) {
        console.warn('❌ Failed to load user from storage:', err);
        setError('Failed to restore session');
      } finally {
        setIsLoading(false);
      }
    };

    loadUser();
  }, []);

  const login = async (email: string, password: string, role: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    
    try {
      console.log('🔐 Attempting login:', { email, role });
      
      const response = await axios.post(`${BASE_URL}/auth/login`, {
        email,
        password,
        role
      });

      console.log('📥 Login response:', response.data);

      if (response.data.success) {
        const { user: userData, token } = response.data.data;
        
        const user: User = {
          id: userData.id,
          name: userData.name,
          email: userData.email,
          role: userData.role as User['role'],
          verified: userData.isVerified || false,
          phone: userData.phone,
          website: userData.website,
          description: userData.description,
          address: userData.address,
          geoLocation: userData.geoLocation,
          contactNumbers: userData.contactNumbers,
          businessHours: userData.businessHours,
          socialLinks: userData.socialLinks,
          images: userData.images,
          hospitalDetails: userData.hospitalDetails,
          clinicDetails: userData.clinicDetails,
          medicalDetails: userData.medicalDetails,
          profileImage: userData.profileImage,
          isActive: userData.isActive,
          isVerified: userData.isVerified,
          createdAt: userData.createdAt,
          updatedAt: userData.updatedAt
        };

        // Save to state and storage
        setUser(user);
        userStorage.saveUser(user);
        localStorage.setItem('token', token);
        
        console.log('✅ Login successful with full data:', user);
        console.log('🔍 Medical Details:', userData.medicalDetails);
        setIsLoading(false);
        return true;
      } else {
        const errorMsg = response.data.message || 'Login failed';
        setError(errorMsg);
        console.error('❌ Login failed:', errorMsg);
        setIsLoading(false);
        return false;
      }
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || err.message || 'Login failed. Please try again.';
      setError(errorMsg);
      console.error('❌ Login error:', err.response?.data || err.message);
      setIsLoading(false);
      return false;
    }
  };

  const signup = async (data: SignupData | FormData): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    
    try {
      let requestData: any;
      let headers: any = {};
      
      if (data instanceof FormData) {
        // For FormData (file uploads) - let axios set Content-Type automatically
        requestData = data;
        console.log('📝 Attempting signup with FormData (file uploads)');
      } else {
        // For regular JSON data
        requestData = data;
        headers['Content-Type'] = 'application/json';
        console.log('📝 Attempting signup:', { email: data.email, role: data.role });
      }
      
      const response = await axios.post(`${BASE_URL}/auth/signup`, requestData, { headers });

      console.log('📥 Signup response:', response.data);

      if (response.data.success) {
        const { user: userData, token } = response.data.data;
        
        const user: User = {
          id: userData.id,
          name: userData.name,
          email: userData.email,
          role: userData.role as User['role'],
          verified: userData.isVerified || false,
          phone: userData.phone,
          website: userData.website,
          description: userData.description,
          address: userData.address,
          geoLocation: userData.geoLocation,
          contactNumbers: userData.contactNumbers,
          businessHours: userData.businessHours,
          socialLinks: userData.socialLinks,
          images: userData.images,
          hospitalDetails: userData.hospitalDetails,
          profileImage: userData.profileImage
        };

        // Save to state and storage
        setUser(user);
        userStorage.saveUser(user);
        localStorage.setItem('token', token);
        
        console.log('✅ Signup successful:', user);
        setIsLoading(false);
        return true;
      } else {
        const errorMsg = response.data.message || 'Signup failed';
        setError(errorMsg);
        console.error('❌ Signup failed:', errorMsg);
        setIsLoading(false);
        return false;
      }
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || err.message || 'Signup failed. Please try again.';
      setError(errorMsg);
      console.error('❌ Signup error:', err.response?.data || err.message);
      setIsLoading(false);
      return false;
    }
  };

  const logout = () => {
    console.log('🚪 Logging out...');
    setUser(null);
    userStorage.clearUser();
    localStorage.removeItem('token');
    // Clear ALL localStorage items that might store navigation state
    localStorage.removeItem('hospital_dashboard_tab');
    localStorage.removeItem('clinic_dashboard_tab');
    localStorage.removeItem('medical_dashboard_tab');
    // Clear any session storage that might store navigation state
    sessionStorage.clear();
    setError(null);
    // Force redirect to login and clear history
    window.location.replace('/login');
  };

  const register = async (data: SignupData | FormData): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    
    try {
      let requestData: any;
      let headers: any = {};
      
      if (data instanceof FormData) {
        // For FormData (file uploads) - let axios set Content-Type automatically
        requestData = data;
        console.log('📝 Attempting registration with FormData (file uploads)');
      } else {
        // For regular JSON data
        requestData = data;
        headers['Content-Type'] = 'application/json';
        console.log('📝 Attempting registration:', { email: data.email, role: data.role });
      }
      
      const response = await axios.post(`${BASE_URL}/auth/signup`, requestData, { headers });

      console.log('📥 Registration response:', response.data);

      if (response.data.success) {
        console.log('✅ Registration successful - user can now login');
        setIsLoading(false);
        return true;
      } else {
        const errorMsg = response.data.message || 'Registration failed';
        setError(errorMsg);
        console.error('❌ Registration failed:', errorMsg);
        setIsLoading(false);
        return false;
      }
    } catch (err: any) {
      const errorData = err.response?.data;
      const errorMsg = errorData?.message || errorData?.error || err.message || 'Registration failed. Please try again.';
      setError(errorMsg);
      console.error('❌ Registration error FULL DETAILS:');
      console.error('Status:', err.response?.status);
      console.error('Response Data:', JSON.stringify(errorData, null, 2));
      console.error('Error Message:', errorMsg);
      setIsLoading(false);
      return false;
    }
  };

  const refreshUser = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await axios.get(`${BASE_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        const userData = response.data.data;
        const updatedUser: User = {
          id: userData.id || userData._id,
          name: userData.name,
          email: userData.email,
          role: userData.role as User['role'],
          verified: userData.isVerified || false,
          ...userData
        };
        setUser(updatedUser);
        userStorage.saveUser(updatedUser);
      }
    } catch (err) {
      console.error('Failed to refresh user:', err);
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, signup, register, logout, refreshUser, isLoading, error }}>
      {children}
    </AuthContext.Provider>
  );
};