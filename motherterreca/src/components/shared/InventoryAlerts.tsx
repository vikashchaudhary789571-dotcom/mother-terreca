import React, { useState, useEffect } from 'react';
import { useToast } from '../../contexts/NotificationContext';

interface InventoryItem {
  id: string;
  name: string;
  category: string;
  currentStock: number;
  minStock: number;
  maxStock: number;
  unitPrice: number;
  expiryDate: Date;
  batchNumber: string;
  supplier: string;
  status: 'in-stock' | 'low-stock' | 'out-of-stock' | 'expired';
}

interface InventoryAlert {
  id: string;
  type: 'low-stock' | 'out-of-stock' | 'expired' | 'near-expiry';
  severity: 'low' | 'medium' | 'high' | 'critical';
  item: InventoryItem;
  message: string;
  timestamp: Date;
  acknowledged: boolean;
}

interface InventoryAlertsProps {
  onAlertAction?: (alertId: string, action: 'acknowledge' | 'order' | 'remove') => void;
}

export const InventoryAlerts: React.FC<InventoryAlertsProps> = ({ onAlertAction }) => {
  const [alerts, setAlerts] = useState<InventoryAlert[]>([]);
  const [filter, setFilter] = useState<'all' | 'critical' | 'unacknowledged'>('all');
  const toast = useToast();

  // Mock inventory data
  const mockInventory: InventoryItem[] = [
    {
      id: '1',
      name: 'Amoxicillin 500mg',
      category: 'Antibiotics',
      currentStock: 5,
      minStock: 20,
      maxStock: 100,
      unitPrice: 25,
      expiryDate: new Date('2025-03-15'),
      batchNumber: 'AMX001',
      supplier: 'PharmaSupply Co.',
      status: 'low-stock'
    },
    {
      id: '2',
      name: 'Paracetamol 650mg',
      category: 'Pain Relief',
      currentStock: 0,
      minStock: 50,
      maxStock: 200,
      unitPrice: 5,
      expiryDate: new Date('2025-06-20'),
      batchNumber: 'PAR002',
      supplier: 'MedCorp Ltd.',
      status: 'out-of-stock'
    },
    {
      id: '3',
      name: 'Insulin Vial',
      category: 'Diabetes',
      currentStock: 12,
      minStock: 10,
      maxStock: 30,
      unitPrice: 450,
      expiryDate: new Date('2025-01-05'),
      batchNumber: 'INS003',
      supplier: 'DiabeteCare Inc.',
      status: 'in-stock'
    }
  ];

  // Generate alerts based on inventory status
  useEffect(() => {
    const generateAlerts = () => {
      const newAlerts: InventoryAlert[] = [];

      mockInventory.forEach(item => {
        const now = new Date();
        const daysToExpiry = Math.ceil((item.expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

        // Out of stock alert
        if (item.currentStock === 0) {
          newAlerts.push({
            id: `alert_${item.id}_out_of_stock`,
            type: 'out-of-stock',
            severity: 'critical',
            item,
            message: `${item.name} is completely out of stock`,
            timestamp: new Date(),
            acknowledged: false
          });
        }
        // Low stock alert
        else if (item.currentStock <= item.minStock) {
          newAlerts.push({
            id: `alert_${item.id}_low_stock`,
            type: 'low-stock',
            severity: item.currentStock <= item.minStock * 0.5 ? 'high' : 'medium',
            item,
            message: `${item.name} is running low (${item.currentStock} units remaining)`,
            timestamp: new Date(),
            acknowledged: false
          });
        }

        // Expiry alerts
        if (daysToExpiry <= 0) {
          newAlerts.push({
            id: `alert_${item.id}_expired`,
            type: 'expired',
            severity: 'critical',
            item,
            message: `${item.name} has expired (Batch: ${item.batchNumber})`,
            timestamp: new Date(),
            acknowledged: false
          });
        } else if (daysToExpiry <= 30) {
          newAlerts.push({
            id: `alert_${item.id}_near_expiry`,
            type: 'near-expiry',
            severity: daysToExpiry <= 7 ? 'high' : 'medium',
            item,
            message: `${item.name} expires in ${daysToExpiry} days (Batch: ${item.batchNumber})`,
            timestamp: new Date(),
            acknowledged: false
          });
        }
      });

      setAlerts(newAlerts);

      // Show toast for critical alerts
      newAlerts.filter(alert => alert.severity === 'critical' && !alert.acknowledged).forEach(alert => {
        toast.error(`Critical Alert: ${alert.type}`, alert.message);
      });
    };

    generateAlerts();
    const interval = setInterval(generateAlerts, 30000); // Check every 30 seconds

    return () => clearInterval(interval);
  }, [toast]);

  const handleAlertAction = (alertId: string, action: 'acknowledge' | 'order' | 'remove') => {
    if (action === 'acknowledge') {
      setAlerts(prev => prev.map(alert => 
        alert.id === alertId ? { ...alert, acknowledged: true } : alert
      ));
      toast.success('Alert acknowledged', 'Alert has been marked as acknowledged');
    } else if (action === 'order') {
      const alert = alerts.find(a => a.id === alertId);
      if (alert) {
        toast.success('Order initiated', `Order placed for ${alert.item.name}`);
      }
    } else if (action === 'remove') {
      setAlerts(prev => prev.filter(alert => alert.id !== alertId));
      toast.info('Alert removed', 'Alert has been dismissed');
    }

    onAlertAction?.(alertId, action);
  };

  const filteredAlerts = alerts.filter(alert => {
    switch (filter) {
      case 'critical':
        return alert.severity === 'critical';
      case 'unacknowledged':
        return !alert.acknowledged;
      default:
        return true;
    }
  });

  const getAlertIcon = (type: InventoryAlert['type']) => {
    switch (type) {
      case 'out-of-stock': return '🚫';
      case 'low-stock': return '⚠️';
      case 'expired': return '⚡';
      case 'near-expiry': return '⏰';
      default: return '📋';
    }
  };

  const getSeverityColor = (severity: InventoryAlert['severity']) => {
    switch (severity) {
      case 'critical': return '#e53e3e';
      case 'high': return '#dd6b20';
      case 'medium': return '#3182ce';
      case 'low': return '#38a169';
      default: return '#718096';
    }
  };

  const criticalCount = alerts.filter(a => a.severity === 'critical' && !a.acknowledged).length;
  const totalUnacknowledged = alerts.filter(a => !a.acknowledged).length;

  return (
    <div className="inventory-alerts">
      <div className="alerts-header">
        <div className="header-info">
          <h3>Inventory Alerts</h3>
          <div className="alert-counts">
            <div className="count-item critical">
              <span className="count">{criticalCount}</span>
              <span className="label">Critical</span>
            </div>
            <div className="count-item unread">
              <span className="count">{totalUnacknowledged}</span>
              <span className="label">Unread</span>
            </div>
          </div>
        </div>
        
        <div className="alerts-filters">
          <select 
            value={filter} 
            onChange={(e) => setFilter(e.target.value as any)}
            className="filter-select"
          >
            <option value="all">All Alerts</option>
            <option value="critical">Critical Only</option>
            <option value="unacknowledged">Unacknowledged</option>
          </select>
          
          <button 
            className="refresh-btn"
            onClick={() => window.location.reload()}
          >
            🔄 Refresh
          </button>
        </div>
      </div>

      <div className="alerts-list">
        {filteredAlerts.length === 0 ? (
          <div className="no-alerts">
            <div className="no-alerts-icon">✅</div>
            <h4>No alerts found</h4>
            <p>All inventory items are within normal parameters</p>
          </div>
        ) : (
          filteredAlerts.map(alert => (
            <div 
              key={alert.id} 
              className={`alert-item ${alert.acknowledged ? 'acknowledged' : 'unacknowledged'} severity-${alert.severity}`}
              style={{ borderLeftColor: getSeverityColor(alert.severity) }}
            >
              <div className="alert-icon">
                {getAlertIcon(alert.type)}
              </div>
              
              <div className="alert-content">
                <div className="alert-header">
                  <h4 className="alert-title">{alert.item.name}</h4>
                  <span className={`severity-badge severity-${alert.severity}`}>
                    {alert.severity.toUpperCase()}
                  </span>
                </div>
                
                <div className="alert-message">{alert.message}</div>
                
                <div className="alert-details">
                  <div className="detail-item">
                    <strong>Category:</strong> {alert.item.category}
                  </div>
                  <div className="detail-item">
                    <strong>Batch:</strong> {alert.item.batchNumber}
                  </div>
                  <div className="detail-item">
                    <strong>Current Stock:</strong> {alert.item.currentStock} units
                  </div>
                  <div className="detail-item">
                    <strong>Min Stock:</strong> {alert.item.minStock} units
                  </div>
                </div>
                
                <div className="alert-timestamp">
                  {alert.timestamp.toLocaleString()}
                </div>
              </div>
              
              <div className="alert-actions">
                {!alert.acknowledged && (
                  <button 
                    className="action-btn acknowledge-btn"
                    onClick={() => handleAlertAction(alert.id, 'acknowledge')}
                  >
                    ✓ Acknowledge
                  </button>
                )}
                
                {(alert.type === 'low-stock' || alert.type === 'out-of-stock') && (
                  <button 
                    className="action-btn order-btn"
                    onClick={() => handleAlertAction(alert.id, 'order')}
                  >
                    🛒 Order Now
                  </button>
                )}
                
                <button 
                  className="action-btn remove-btn"
                  onClick={() => handleAlertAction(alert.id, 'remove')}
                >
                  ✕ Dismiss
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="alerts-summary">
        <div className="summary-card">
          <h4>Quick Actions</h4>
          <div className="quick-actions">
            <button 
              className="quick-action-btn"
              onClick={() => {
                alerts.filter(a => !a.acknowledged).forEach(alert => {
                  handleAlertAction(alert.id, 'acknowledge');
                });
              }}
            >
              Acknowledge All
            </button>
            <button 
              className="quick-action-btn"
              onClick={() => {
                alerts.filter(a => a.type === 'low-stock' || a.type === 'out-of-stock').forEach(alert => {
                  handleAlertAction(alert.id, 'order');
                });
              }}
            >
              Auto-Order Low Stock
            </button>
          </div>
        </div>
        
        <div className="summary-card">
          <h4>Alert Statistics</h4>
          <div className="alert-stats">
            <div className="stat-item">
              <span className="stat-value">{alerts.filter(a => a.type === 'out-of-stock').length}</span>
              <span className="stat-label">Out of Stock</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{alerts.filter(a => a.type === 'low-stock').length}</span>
              <span className="stat-label">Low Stock</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{alerts.filter(a => a.type === 'expired').length}</span>
              <span className="stat-label">Expired</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{alerts.filter(a => a.type === 'near-expiry').length}</span>
              <span className="stat-label">Near Expiry</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InventoryAlerts;