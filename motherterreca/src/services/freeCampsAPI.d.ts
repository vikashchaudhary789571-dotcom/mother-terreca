// Type declarations for freeCampsAPI
interface CampData {
  name?: string;
  description?: string;
  hospitalId?: string;
  date?: string;
  time?: string;
  location?: {
    address?: string;
    district?: string;
    state?: string;
    pincode?: string;
    country?: string;
  };
  contactInfo?: {
    phone?: string;
    email?: string;
  };
  maxParticipants?: number;
  specializations?: string[];
  images?: File[];
}

interface Camp {
  _id: string;
  name: string;
  description: string;
  hospitalId: string;
  hospital?: {
    _id: string;
    name: string;
  };
  date: string;
  time?: string;
  location?: {
    address?: string;
    district?: string;
    state?: string;
    pincode?: string;
    country?: string;
  };
  status?: string;
  registrations?: any[];
  registeredUsers?: any[];
  maxParticipants?: number;
  createdAt?: string;
  updatedAt?: string;
}

interface FreeCampsAPIResponse {
  success: boolean;
  message?: string;
  data?: Camp | Camp[];
}

interface RegistrationUser {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
  referralCode?: string;
}

interface Registration {
  _id?: string;
  user?: RegistrationUser;
  name: string;
  number: string;
  age: number;
  gender: string;
  disease?: string;
  city?: string;
  pincode?: string;
}

interface CampRegistrationsResponse {
  success: boolean;
  campName?: string;
  campDate?: string;
  campLocation?: any;
  totalRegistrations?: number;
  registrations?: Registration[];
  message?: string;
}

interface FreeCampsAPI {
  createCamp(campData: CampData): Promise<FreeCampsAPIResponse>;
  getAllCamps(): Promise<FreeCampsAPIResponse>;
  getCampById(campId: string): Promise<FreeCampsAPIResponse>;
  updateCamp(campId: string, campData: CampData): Promise<FreeCampsAPIResponse>;
  deleteCamp(campId: string): Promise<FreeCampsAPIResponse>;
  getCampsBySpecialization(specializationId: string): Promise<FreeCampsAPIResponse>;
  registerForCamp(campId: string, registrationData: any): Promise<FreeCampsAPIResponse>;
  getActiveCamps(): Promise<FreeCampsAPIResponse>;
  getRegisteredCamps(): Promise<FreeCampsAPIResponse>;
  getCampForUser(campId: string): Promise<FreeCampsAPIResponse>;
  unregisterFromCamp(campId: string): Promise<FreeCampsAPIResponse>;
  getCampRegistrations(campId: string): Promise<CampRegistrationsResponse>;
}

declare const freeCampsAPI: FreeCampsAPI;
export default freeCampsAPI;
