// Test utility for password reset functionality
// This file can be used to test the password reset APIs

import PasswordResetAPI from '../services/passwordResetAPI';

interface TestResult {
  success: boolean;
  message: string;
  step?: string;
}

class PasswordResetTester {
  static async testProviderFlow(email: string): Promise<TestResult[]> {
    const results: TestResult[] = [];
    
    try {
      // Step 1: Send forgot password request
      console.log('Testing provider forgot password...');
      const forgotResult = await PasswordResetAPI.forgotPasswordProvider(email);
      results.push({
        success: forgotResult.success,
        message: forgotResult.message,
        step: 'Forgot Password'
      });
      
      if (!forgotResult.success) {
        return results;
      }
      
      // Note: In a real test, you would need to get the actual code from email
      // For testing purposes, we'll just test the API structure
      console.log('✅ Forgot password API working for providers');
      
    } catch (error) {
      results.push({
        success: false,
        message: `Error testing provider flow: ${error}`,
        step: 'General Error'
      });
    }
    
    return results;
  }
  
  static async testAppUserFlow(email: string): Promise<TestResult[]> {
    const results: TestResult[] = [];
    
    try {
      // Step 1: Send forgot password request
      console.log('Testing app user forgot password...');
      const forgotResult = await PasswordResetAPI.forgotPasswordAppUser(email);
      results.push({
        success: forgotResult.success,
        message: forgotResult.message,
        step: 'Forgot Password'
      });
      
      if (!forgotResult.success) {
        return results;
      }
      
      console.log('✅ Forgot password API working for app users');
      
    } catch (error) {
      results.push({
        success: false,
        message: `Error testing app user flow: ${error}`,
        step: 'General Error'
      });
    }
    
    return results;
  }
  
  static async testUnifiedFlow(email: string, role: string): Promise<TestResult[]> {
    const results: TestResult[] = [];
    
    try {
      console.log(`Testing unified flow for role: ${role}`);
      const forgotResult = await PasswordResetAPI.forgotPassword(email, role);
      results.push({
        success: forgotResult.success,
        message: forgotResult.message,
        step: `Unified Forgot Password (${role})`
      });
      
      console.log(`✅ Unified API working for role: ${role}`);
      
    } catch (error) {
      results.push({
        success: false,
        message: `Error testing unified flow: ${error}`,
        step: 'General Error'
      });
    }
    
    return results;
  }
  
  // Test all roles
  static async testAllRoles(email: string): Promise<void> {
    const roles = ['hospital', 'clinic', 'medical', 'appuser', 'admin'];
    
    console.log('🧪 Testing Password Reset APIs for all roles...\n');
    
    for (const role of roles) {
      console.log(`\n--- Testing ${role.toUpperCase()} ---`);
      const results = await this.testUnifiedFlow(email, role);
      
      results.forEach(result => {
        const status = result.success ? '✅' : '❌';
        console.log(`${status} ${result.step}: ${result.message}`);
      });
    }
    
    console.log('\n🏁 Testing completed!');
  }
}

// Export for use in console or other components
export default PasswordResetTester;

// Example usage (can be called from browser console):
// import PasswordResetTester from './utils/testPasswordReset';
// PasswordResetTester.testAllRoles('test@example.com');