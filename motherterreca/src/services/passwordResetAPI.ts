interface ForgotPasswordRequest {
  email: string;
  role?: string;
}

interface VerifyCodeRequest {
  email: string;
  code: string;
  role?: string;
}

interface ResetPasswordRequest {
  email: string;
  code: string;
  newPassword: string;
  role?: string;
}

interface ApiResponse {
  success: boolean;
  message: string;
}

const API_BASE_URL = import.meta.env.VITE_API_URL;

class PasswordResetAPI {
  // For App Users
  static async forgotPasswordAppUser(email: string): Promise<ApiResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/forgot-password/app-user`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();
      return data;
    } catch (error) {
      return {
        success: false,
        message: 'Network error. Please try again.',
      };
    }
  }

  static async verifyCodeAppUser(email: string, code: string): Promise<ApiResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/verify-code/app-user`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, code }),
      });

      const data = await response.json();
      return data;
    } catch (error) {
      return {
        success: false,
        message: 'Network error. Please try again.',
      };
    }
  }

  static async resetPasswordAppUser(email: string, code: string, newPassword: string): Promise<ApiResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/reset-password/app-user`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, code, newPassword }),
      });

      const data = await response.json();
      return data;
    } catch (error) {
      return {
        success: false,
        message: 'Network error. Please try again.',
      };
    }
  }

  // For Providers (Hospital/Clinic/Medical)
  static async forgotPasswordProvider(email: string): Promise<ApiResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/forgot-password/provider`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();
      return data;
    } catch (error) {
      return {
        success: false,
        message: 'Network error. Please try again.',
      };
    }
  }

  static async verifyCodeProvider(email: string, code: string): Promise<ApiResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/verify-code/provider`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, code }),
      });

      const data = await response.json();
      return data;
    } catch (error) {
      return {
        success: false,
        message: 'Network error. Please try again.',
      };
    }
  }

  static async resetPasswordProvider(email: string, code: string, newPassword: string): Promise<ApiResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/reset-password/provider`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, code, newPassword }),
      });

      const data = await response.json();
      return data;
    } catch (error) {
      return {
        success: false,
        message: 'Network error. Please try again.',
      };
    }
  }

  // Legacy OTP-based system (fallback)
  static async forgotPasswordLegacy(email: string, role: string): Promise<ApiResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, role }),
      });

      const data = await response.json();
      return data;
    } catch (error) {
      return {
        success: false,
        message: 'Network error. Please try again.',
      };
    }
  }

  static async verifyOtpLegacy(email: string, role: string, otp: string): Promise<ApiResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/verify-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, role, otp }),
      });

      const data = await response.json();
      return data;
    } catch (error) {
      return {
        success: false,
        message: 'Network error. Please try again.',
      };
    }
  }

  static async resetPasswordLegacy(email: string, role: string, newPassword: string): Promise<ApiResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, role, newPassword }),
      });

      const data = await response.json();
      return data;
    } catch (error) {
      return {
        success: false,
        message: 'Network error. Please try again.',
      };
    }
  }

  // Unified method that chooses the right API based on role
  static async forgotPassword(email: string, role: string): Promise<ApiResponse> {
    if (role === 'appuser') {
      return this.forgotPasswordAppUser(email);
    } else if (['hospital', 'clinic', 'medical'].includes(role)) {
      return this.forgotPasswordProvider(email);
    } else {
      // Fallback to legacy system for admin or other roles
      return this.forgotPasswordLegacy(email, role);
    }
  }

  static async verifyCode(email: string, code: string, role: string): Promise<ApiResponse> {
    if (role === 'appuser') {
      return this.verifyCodeAppUser(email, code);
    } else if (['hospital', 'clinic', 'medical'].includes(role)) {
      return this.verifyCodeProvider(email, code);
    } else {
      // Fallback to legacy system for admin or other roles
      return this.verifyOtpLegacy(email, role, code);
    }
  }

  static async resetPassword(email: string, code: string, newPassword: string, role: string): Promise<ApiResponse> {
    if (role === 'appuser') {
      return this.resetPasswordAppUser(email, code, newPassword);
    } else if (['hospital', 'clinic', 'medical'].includes(role)) {
      return this.resetPasswordProvider(email, code, newPassword);
    } else {
      // Fallback to legacy system for admin or other roles
      return this.resetPasswordLegacy(email, role, newPassword);
    }
  }
}

export default PasswordResetAPI;