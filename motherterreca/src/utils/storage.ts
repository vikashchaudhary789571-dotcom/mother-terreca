// Enhanced storage utility with better error handling and persistence
export interface StorageData {
  timestamp: number;
  data: any;
  version: string;
}

class EnhancedStorage {
  private prefix = 'motherterreca_';
  private version = '1.0.0';

  // Check if localStorage is available
  private isStorageAvailable(): boolean {
    try {
      const test = '__storage_test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch {
      return false;
    }
  }

  // Set data with timestamp and version
  set<T>(key: string, data: T, ttl?: number): boolean {
    if (!this.isStorageAvailable()) return false;

    try {
      const storageData: StorageData = {
        timestamp: Date.now(),
        data,
        version: this.version
      };

      if (ttl) {
        (storageData as any).ttl = ttl;
      }

      localStorage.setItem(
        this.prefix + key,
        JSON.stringify(storageData)
      );
      return true;
    } catch (error) {
      console.warn('Failed to save to localStorage:', error);
      return false;
    }
  }

  // Get data with expiration check
  get<T>(key: string): T | null {
    if (!this.isStorageAvailable()) return null;

    try {
      const item = localStorage.getItem(this.prefix + key);
      if (!item) return null;

      const storageData: StorageData = JSON.parse(item);

      // Check version compatibility
      if (storageData.version !== this.version) {
        this.remove(key);
        return null;
      }

      // Check TTL
      if ((storageData as any).ttl) {
        const now = Date.now();
        const ttl = (storageData as any).ttl;
        if (now - storageData.timestamp > ttl) {
          this.remove(key);
          return null;
        }
      }

      return storageData.data;
    } catch (error) {
      console.warn('Failed to read from localStorage:', error);
      return null;
    }
  }

  // Remove item
  remove(key: string): boolean {
    if (!this.isStorageAvailable()) return false;

    try {
      localStorage.removeItem(this.prefix + key);
      return true;
    } catch (error) {
      console.warn('Failed to remove from localStorage:', error);
      return false;
    }
  }

  // Clear all app data
  clear(): boolean {
    if (!this.isStorageAvailable()) return false;

    try {
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (key.startsWith(this.prefix)) {
          localStorage.removeItem(key);
        }
      });
      return true;
    } catch (error) {
      console.warn('Failed to clear localStorage:', error);
      return false;
    }
  }

  // Get all keys for this app
  getKeys(): string[] {
    if (!this.isStorageAvailable()) return [];

    try {
      return Object.keys(localStorage)
        .filter(key => key.startsWith(this.prefix))
        .map(key => key.replace(this.prefix, ''));
    } catch {
      return [];
    }
  }

  // Check storage usage
  getStorageInfo(): { used: number; total: number; percentage: number } {
    if (!this.isStorageAvailable()) {
      return { used: 0, total: 0, percentage: 0 };
    }

    try {
      let used = 0;
      Object.keys(localStorage).forEach(key => {
        used += (localStorage.getItem(key) || '').length + key.length;
      });

      // Approximate localStorage limit (varies by browser, usually ~5-10MB)
      const total = 5 * 1024 * 1024; // 5MB
      const percentage = Math.round((used / total) * 100);

      return { used, total, percentage };
    } catch {
      return { used: 0, total: 0, percentage: 0 };
    }
  }
}

// Export singleton instance
export const storage = new EnhancedStorage();

// Specific storage helpers for the app
export const userStorage = {
  saveUser: (user: any) => storage.set('user', user, 24 * 60 * 60 * 1000), // 24 hours
  getUser: () => storage.get('user'),
  clearUser: () => storage.remove('user')
};

export const dashboardStorage = {
  saveSettings: (role: string, settings: any) => 
    storage.set(`${role}_settings`, settings),
  getSettings: (role: string) => 
    storage.get(`${role}_settings`) || {},
  
  saveDashboardState: (role: string, state: any) =>
    storage.set(`${role}_dashboard_state`, state, 60 * 60 * 1000), // 1 hour
  getDashboardState: (role: string) =>
    storage.get(`${role}_dashboard_state`) || {},
    
  saveRecentActions: (role: string, actions: any[]) =>
    storage.set(`${role}_recent_actions`, actions.slice(0, 10)), // Keep last 10
  getRecentActions: (role: string) =>
    storage.get(`${role}_recent_actions`) || []
};