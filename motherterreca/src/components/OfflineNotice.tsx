import React from 'react';

interface OfflineNoticeProps {
  message?: string;
  type?: 'info' | 'warning' | 'success';
  showIcon?: boolean;
}

const OfflineNotice: React.FC<OfflineNoticeProps> = ({ 
  message = "Using offline data", 
  type = 'info',
  showIcon = true 
}) => {
  const getIcon = () => {
    switch (type) {
      case 'warning': return '⚠️';
      case 'success': return '✅';
      default: return 'ℹ️';
    }
  };

  const getColor = () => {
    switch (type) {
      case 'warning': return '#f59e0b';
      case 'success': return '#10b981';
      default: return '#3b82f6';
    }
  };

  return (
    <div
      style={{
        background: `${getColor()}10`,
        border: `1px solid ${getColor()}30`,
        borderRadius: '8px',
        padding: '8px 12px',
        fontSize: '0.85rem',
        color: getColor(),
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        margin: '10px 0'
      }}
    >
      {showIcon && <span>{getIcon()}</span>}
      <span>{message}</span>
    </div>
  );
};

export default OfflineNotice;