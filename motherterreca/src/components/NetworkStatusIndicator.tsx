import React, { useState, useEffect } from 'react';
import { testConnectivity } from '../utils/networkUtils';

interface NetworkStatus {
  https: boolean;
  http: boolean;
  local: boolean;
  testing: boolean;
}

interface NetworkStatusProps {
  className?: string;
  enableAutoTest?: boolean; // Allow disabling auto-testing
}

const NetworkStatusIndicator: React.FC<NetworkStatusProps> = ({ 
  className = '',
  enableAutoTest = false // Disabled by default to reduce spam
}) => {
  const [status, setStatus] = useState<NetworkStatus>({
    https: false,
    http: false,
    local: false,
    testing: true
  });

  const [isVisible, setIsVisible] = useState(false);

  const checkConnectivity = async () => {
    setStatus(prev => ({ ...prev, testing: true }));
    
    try {
      const results = await testConnectivity();
      setStatus({
        ...results,
        testing: false
      });
    } catch (error) {
      console.warn('Connectivity test failed:', error);
      setStatus({
        https: false,
        http: false,
        local: false,
        testing: false
      });
    }
  };

  useEffect(() => {
    // Only run auto-testing if enabled
    if (!enableAutoTest) {
      return;
    }

    // Initial check with delay to avoid immediate spam
    const initialTimer = setTimeout(() => {
      checkConnectivity();
    }, 2000);
    
    // Check every 2 minutes instead of 30 seconds to reduce spam
    const interval = setInterval(checkConnectivity, 120000);
    
    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [enableAutoTest]);

  const getStatusIcon = () => {
    if (status.testing) return '🔄';
    if (status.https || status.http) return '🟢';
    if (status.local) return '🟡';
    return '🔴';
  };

  const getStatusText = () => {
    if (status.testing) return 'Testing connection...';
    if (status.https) return 'Secure connection available';
    if (status.http) return 'HTTP connection available';
    if (status.local) return 'Local connection only';
    return 'No connection detected';
  };

  const getStatusColor = () => {
    if (status.testing) return '#6b7280';
    if (status.https || status.http) return '#10b981';
    if (status.local) return '#f59e0b';
    return '#ef4444';
  };

  return (
    <div className={`network-status-container ${className}`}>
      {/* Toggle button */}
      <button
        type="button"
        className="network-status-toggle"
        onClick={() => setIsVisible(!isVisible)}
        style={{
          background: getStatusColor(),
          border: 'none',
          borderRadius: '20px',
          padding: '6px 12px',
          color: 'white',
          fontSize: '0.8rem',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '5px',
          transition: 'all 0.3s ease'
        }}
      >
        <span>{getStatusIcon()}</span>
        <span>Network</span>
      </button>

      {/* Detailed status panel */}
      {isVisible && (
        <div
          className="network-status-panel"
          style={{
            position: 'absolute',
            top: '100%',
            right: '0',
            marginTop: '8px',
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            padding: '15px',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
            zIndex: 1000,
            minWidth: '250px'
          }}
        >
          <div style={{ marginBottom: '12px', fontSize: '0.9rem', fontWeight: '600', color: '#374151' }}>
            Connection Status
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>HTTPS API:</span>
              <span style={{ color: status.https ? '#10b981' : '#ef4444' }}>
                {status.https ? '✅ Connected' : '❌ Failed'}
              </span>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>HTTP API:</span>
              <span style={{ color: status.http ? '#10b981' : '#ef4444' }}>
                {status.http ? '✅ Connected' : '❌ Failed'}
              </span>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>Local API:</span>
              <span style={{ color: status.local ? '#10b981' : '#ef4444' }}>
                {status.local ? '✅ Connected' : '❌ Failed'}
              </span>
            </div>
          </div>

          <div
            style={{
              marginTop: '12px',
              paddingTop: '12px',
              borderTop: '1px solid #e5e7eb',
              fontSize: '0.8rem',
              color: '#6b7280',
              textAlign: 'center'
            }}
          >
            {getStatusText()}
          </div>

          <button
            type="button"
            onClick={checkConnectivity}
            disabled={status.testing}
            style={{
              width: '100%',
              marginTop: '10px',
              padding: '6px 12px',
              background: '#3b82f6',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              fontSize: '0.8rem',
              cursor: status.testing ? 'not-allowed' : 'pointer',
              opacity: status.testing ? 0.6 : 1
            }}
          >
            {status.testing ? 'Testing...' : 'Test Again'}
          </button>
        </div>
      )}
    </div>
  );
};

export default NetworkStatusIndicator;