import api from '../utils/api';

// Free Camps API Service
const freeCampsAPI = {
  // Hospital APIs - CRUD Operations
  
  // Create new camp
  async createCamp(campData) {
    try {
      const formData = new FormData();
      
      // Basic camp data
      if (campData.name) formData.append('name', campData.name);
      if (campData.description) formData.append('description', campData.description);
      if (campData.hospitalId) formData.append('hospitalId', campData.hospitalId);
      if (campData.date) formData.append('date', campData.date);
      if (campData.time) formData.append('time', campData.time);
      if (campData.campType) formData.append('campType', campData.campType);
      if (campData.phone) formData.append('phone', campData.phone);
      if (campData.isActive !== undefined) formData.append('isActive', campData.isActive);
      
      // Location data
      if (campData.location) {
        Object.keys(campData.location).forEach(key => {
          if (campData.location[key]) {
            formData.append(`location[${key}]`, campData.location[key]);
          }
        });
      }

      // Contact info
      if (campData.contactInfo) {
        Object.keys(campData.contactInfo).forEach(key => {
          if (campData.contactInfo[key]) {
            formData.append(`contactInfo[${key}]`, campData.contactInfo[key]);
          }
        });
      }

      // Max participants
      if (campData.maxParticipants) {
        formData.append('maxParticipants', campData.maxParticipants);
      }

      // Specializations array
      if (campData.specializations && campData.specializations.length > 0) {
        campData.specializations.forEach(spec => {
          formData.append('specializations', spec);
        });
      }

      // Images if any
      if (campData.images && campData.images.length > 0) {
        campData.images.forEach(image => {
          formData.append('images', image);
        });
      }

      const response = await api.post('/free-camps', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to create camp' };
    }
  },

  // Get all camps
  async getAllCamps() {
    try {
      const response = await api.get('/free-camps');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to get camps' };
    }
  },

  // Get single camp by ID
  async getCampById(campId) {
    try {
      const response = await api.get(`/free-camps/${campId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to get camp details' };
    }
  },

  // Update camp
  async updateCamp(campId, campData) {
    try {
      const formData = new FormData();
      
      // Basic camp data
      if (campData.name) formData.append('name', campData.name);
      if (campData.description) formData.append('description', campData.description);
      if (campData.date) formData.append('date', campData.date);
      if (campData.time) formData.append('time', campData.time);
      
      // Location data
      if (campData.location) {
        Object.keys(campData.location).forEach(key => {
          if (campData.location[key]) {
            formData.append(`location[${key}]`, campData.location[key]);
          }
        });
      }

      // Contact info
      if (campData.contactInfo) {
        Object.keys(campData.contactInfo).forEach(key => {
          if (campData.contactInfo[key]) {
            formData.append(`contactInfo[${key}]`, campData.contactInfo[key]);
          }
        });
      }

      // Max participants
      if (campData.maxParticipants) {
        formData.append('maxParticipants', campData.maxParticipants);
      }

      // Specializations
      if (campData.specializations && campData.specializations.length > 0) {
        campData.specializations.forEach(spec => {
          formData.append('specializations', spec);
        });
      }

      // Images if any
      if (campData.images && campData.images.length > 0) {
        campData.images.forEach(image => {
          formData.append('images', image);
        });
      }

      const response = await api.put(`/free-camps/${campId}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to update camp' };
    }
  },

  // Delete camp
  async deleteCamp(campId) {
    try {
      const response = await api.delete(`/free-camps/${campId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to delete camp' };
    }
  },

  // Get camps by specialization
  async getCampsBySpecialization(specializationId) {
    try {
      const response = await api.get(`/free-camps/specialization/${specializationId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to get camps by specialization' };
    }
  },

  // App User APIs
  
  // Register for camp
  async registerForCamp(campId, registrationData) {
    try {
      const response = await api.post(`/free-camps/${campId}/register`, registrationData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to register for camp' };
    }
  },

  // Get all active camps for app users
  async getActiveCamps() {
    try {
      const response = await api.get('/free-camps/app-user/all');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to get active camps' };
    }
  },

  // Get registered camps for app user
  async getRegisteredCamps() {
    try {
      const response = await api.get('/free-camps/app-user/registered');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to get registered camps' };
    }
  },

  // Get single camp for app user
  async getCampForUser(campId) {
    try {
      const response = await api.get(`/free-camps/app-user/${campId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to get camp details' };
    }
  },

  // Unregister from camp
  async unregisterFromCamp(campId) {
    try {
      const response = await api.delete(`/free-camps/${campId}/unregister`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to unregister from camp' };
    }
  },

  // Get camp registrations with all patient details (Admin/Hospital)
  async getCampRegistrations(campId) {
    try {
      const response = await api.get(`/free-camps/${campId}/registrations`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to get camp registrations' };
    }
  }
};

export default freeCampsAPI;