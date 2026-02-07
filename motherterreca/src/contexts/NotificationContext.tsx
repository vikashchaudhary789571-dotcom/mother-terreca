import React, { createContext, useContext, useState } from 'react';

type NotificationType = 'success' | 'error' | 'info' | 'warning';

interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message?: string;
  duration?: number;
  timeoutId?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

interface NotificationContextType {
  notifications: Notification[];
  addNotification: (notification: Omit<Notification, 'id'>) => void;
  removeNotification: (id: string) => void;
  clearAll: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const addNotification = (notification: Omit<Notification, 'id'>) => {
    const id = Date.now().toString() + Math.random().toString(36);
    const duration = notification.duration || 5000;
    
    const newNotification: Notification = {
      ...notification,
      id,
      duration
    };

    setNotifications(prev => [...prev, newNotification]);

    // Auto remove after duration
    if (duration > 0) {
      const timeoutId = window.setTimeout(() => {
        setNotifications(prev => prev.filter(n => n.id !== id));
      }, duration);
      
      // Store timeout ID separately to avoid re-renders
      newNotification.timeoutId = timeoutId;
    }
  };

  const removeNotification = (id: string) => {
    setNotifications(prev => {
      // Clear timeout if it exists
      const notification = prev.find(n => n.id === id);
      if (notification?.timeoutId) {
        clearTimeout(notification.timeoutId);
      }
      return prev.filter(notif => notif.id !== id);
    });
  };

  const clearAll = () => {
    // Clear all timeouts
    notifications.forEach(notification => {
      if (notification.timeoutId) {
        clearTimeout(notification.timeoutId);
      }
    });
    setNotifications([]);
  };

  return (
    <NotificationContext.Provider value={{
      notifications,
      addNotification,
      removeNotification,
      clearAll
    }}>
      {children}
      <NotificationContainer />
    </NotificationContext.Provider>
  );
};

const NotificationContainer: React.FC = () => {
  const { notifications, removeNotification } = useNotifications();

  return (
    <div className="notification-container">
      {notifications.map(notification => (
        <div
          key={notification.id}
          className={`notification notification-${notification.type}`}
          onClick={() => removeNotification(notification.id)}
        >
          <div className="notification-content">
            <div className="notification-header">
              <span className="notification-title">{notification.title}</span>
              <button
                className="notification-close"
                onClick={(e) => {
                  e.stopPropagation();
                  removeNotification(notification.id);
                }}
              >
                ✕
              </button>
            </div>
            {notification.message && (
              <p className="notification-message">{notification.message}</p>
            )}
            {notification.action && (
              <button
                className="notification-action"
                onClick={(e) => {
                  e.stopPropagation();
                  notification.action?.onClick();
                  removeNotification(notification.id);
                }}
              >
                {notification.action.label}
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

// Utility hooks for common notifications
export const useToast = () => {
  const { addNotification } = useNotifications();

  return {
    success: (title: string, message?: string) => 
      addNotification({ type: 'success', title, message }),
    error: (title: string, message?: string) => 
      addNotification({ type: 'error', title, message, duration: 8000 }),
    info: (title: string, message?: string) => 
      addNotification({ type: 'info', title, message }),
    warning: (title: string, message?: string) => 
      addNotification({ type: 'warning', title, message, duration: 7000 }),
  };
};