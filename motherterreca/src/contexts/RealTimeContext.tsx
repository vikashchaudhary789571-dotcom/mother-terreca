import React, { createContext, useContext, useState, useEffect } from 'react';
import { useToast } from './NotificationContext';

interface RealTimeEvent {
  id: string;
  type: 'appointment' | 'emergency' | 'prescription' | 'lab_result' | 'message';
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  data?: any;
}

interface RealTimeContextType {
  events: RealTimeEvent[];
  isConnected: boolean;
  unreadCount: number;
  showPanel: boolean;
  togglePanel: () => void;
  markAsRead: (eventId: string) => void;
  clearAll: () => void;
  clearAllEvents: () => void;
  sendEvent: (event: Omit<RealTimeEvent, 'id' | 'timestamp' | 'read'>) => void;
}

const RealTimeContext = createContext<RealTimeContextType | undefined>(undefined);

export const useRealTime = () => {
  const context = useContext(RealTimeContext);
  if (!context) {
    throw new Error('useRealTime must be used within a RealTimeProvider');
  }
  return context;
};

export const RealTimeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [events, setEvents] = useState<RealTimeEvent[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showPanel, setShowPanel] = useState(false);
  const [shownNotifications, setShownNotifications] = useState<Set<string>>(new Set()); // Track shown notifications
  const toast = useToast();

  const togglePanel = () => setShowPanel(!showPanel);
  
  const clearAllEvents = () => {
    setEvents([]);
    setUnreadCount(0);
    setShowPanel(false);
  };

  // Generate unique key for notification deduplication
  const getNotificationKey = (type: string, title: string, message: string) => {
    return `${type}-${title}-${message}`;
  };

  // Simulate WebSocket connection
  useEffect(() => {
    const connectWebSocket = () => {
      setIsConnected(true);
      
      // Connection notification removed - not needed for motherterreca app
      // const connectionKey = 'connection-toast';
      // if (!shownNotifications.has(connectionKey)) {
      //   toast.success('Connected', 'Real-time updates enabled');
      //   setShownNotifications(prev => new Set(prev).add(connectionKey));
      // }

      // Simulate incoming events - NO emergency alerts for hospital/clinic/medical
      const eventSimulator = setInterval(() => {
        const mockEvents = [
          {
            type: 'appointment' as const,
            title: 'New Appointment',
            message: 'Dr. Smith has a new appointment scheduled for tomorrow',
            priority: 'medium' as const
          },
          {
            type: 'prescription' as const,
            title: 'Prescription Ready',
            message: 'Prescription for Maria Garcia is ready for pickup',
            priority: 'low' as const
          },
          {
            type: 'lab_result' as const,
            title: 'Lab Results Available',
            message: 'Blood test results for Patient ID #12345 are now available',
            priority: 'medium' as const
          },
          {
            type: 'message' as const,
            title: 'New Message',
            message: 'You have received a new message from Dr. Johnson',
            priority: 'low' as const
          }
        ];

        // Random event every 10-30 seconds
        if (Math.random() > 0.7) {
          const randomEvent = mockEvents[Math.floor(Math.random() * mockEvents.length)];
          const notificationKey = getNotificationKey(randomEvent.type, randomEvent.title, randomEvent.message);
          
          // Check if this notification was already shown (prevent duplicates)
          if (shownNotifications.has(notificationKey)) {
            return; // Skip duplicate notification
          }

          const newEvent: RealTimeEvent = {
            id: Date.now().toString() + Math.random().toString(36),
            timestamp: Date.now(),
            read: false,
            ...randomEvent
          };

          setEvents(prev => [newEvent, ...prev.slice(0, 49)]); // Keep last 50 events
          setUnreadCount(prev => prev + 1);
          
          // Mark notification as shown
          setShownNotifications(prev => new Set(prev).add(notificationKey));

          // Show toast for high priority events only (no urgent/emergency)
          if (newEvent.priority === 'high') {
            toast.warning(newEvent.title, newEvent.message);
          }
        }
      }, 15000); // Check every 15 seconds

      return () => {
        clearInterval(eventSimulator);
        setIsConnected(false);
      };
    };

    const cleanup = connectWebSocket();
    return cleanup;
  }, []); // Remove toast dependency to prevent infinite re-renders

  const markAsRead = (eventId: string) => {
    setEvents(prev => 
      prev.map(event => 
        event.id === eventId 
          ? { ...event, read: true } 
          : event
      )
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const clearAll = () => {
    setEvents([]);
    setUnreadCount(0);
  };

  const sendEvent = (eventData: Omit<RealTimeEvent, 'id' | 'timestamp' | 'read'>) => {
    const newEvent: RealTimeEvent = {
      id: Date.now().toString() + Math.random().toString(36),
      timestamp: Date.now(),
      read: false,
      ...eventData
    };

    setEvents(prev => [newEvent, ...prev]);
    setUnreadCount(prev => prev + 1);
  };

  return (
    <RealTimeContext.Provider value={{
      events,
      isConnected,
      unreadCount,
      showPanel,
      togglePanel,
      markAsRead,
      clearAll,
      clearAllEvents,
      sendEvent
    }}>
      {children}
      <RealTimeIndicator />
    </RealTimeContext.Provider>
  );
};

// Real-time indicator component (hidden)
const RealTimeIndicator: React.FC = () => {
  // Return null to hide the Live indicator
  return null;
};

// Hook for sending custom real-time events
export const useRealTimeEvents = () => {
  const { sendEvent } = useRealTime();

  const notifyAppointment = (message: string, priority: 'low' | 'medium' | 'high' = 'medium') => {
    sendEvent({
      type: 'appointment',
      title: 'Appointment Update',
      message,
      priority
    });
  };

  // Emergency alerts disabled for hospital/clinic/medical users
  const notifyEmergency = (_message: string) => {
    // Do nothing - emergency alerts are disabled
    console.log('Emergency alerts are disabled');
  };

  const notifyPrescription = (message: string, priority: 'low' | 'medium' = 'low') => {
    sendEvent({
      type: 'prescription',
      title: 'Prescription Update',
      message,
      priority
    });
  };

  const notifyLabResult = (message: string, priority: 'medium' | 'high' = 'medium') => {
    sendEvent({
      type: 'lab_result',
      title: 'Lab Results',
      message,
      priority
    });
  };

  return {
    notifyAppointment,
    notifyEmergency,
    notifyPrescription,
    notifyLabResult
  };
};