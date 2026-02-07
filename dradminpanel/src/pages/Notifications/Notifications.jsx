import { useEffect, useState } from 'react';
import { notificationAPI } from '../../config/api';
import { FiBell, FiCheckCircle, FiAlertCircle, FiInfo, FiTrash2 } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    // Fetch notifications would go here
    setNotifications([]);
  }, [filter]);

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'success':
        return <FiCheckCircle size={20} className="text-success" />;
      case 'warning':
        return <FiAlertCircle size={20} className="text-warning" />;
      case 'error':
        return <FiAlertCircle size={20} className="text-danger" />;
      default:
        return <FiInfo size={20} className="text-primary" />;
    }
  };

  return (
    <div className="container-fluid p-4 animate-fadeIn">
      {/* Page Header */}
      <div className="card border-0 rounded-4 shadow-lg mb-4 text-white" style={{ background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)' }}>
        <div className="card-body p-4">
          <div className="d-flex justify-content-between align-items-center">
            <div>
              <h1 className="h2 fw-bold mb-2 d-flex align-items-center gap-2">
                <FiBell size={32} />
                Notifications
              </h1>
              <p className="mb-0 opacity-75">Stay updated with latest activities</p>
            </div>
            <button className="btn btn-light btn-lg d-flex align-items-center gap-2 shadow hover-lift">
              <FiCheckCircle size={18} />
              <span className="fw-semibold">Mark All Read</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="card border-0 shadow-lg rounded-4 mb-4 hover-lift">
        <div className="card-body p-3">
          <div className="btn-group w-100" role="group">
            <button
              className={`btn ${filter === 'all' ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => setFilter('all')}
            >
              All
            </button>
            <button
              className={`btn ${filter === 'unread' ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => setFilter('unread')}
            >
              Unread
            </button>
            <button
              className={`btn ${filter === 'read' ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => setFilter('read')}
            >
              Read
            </button>
          </div>
        </div>
      </div>

      {/* Notifications List */}
      <div className="card border-0 shadow-lg rounded-4 overflow-hidden hover-lift">
        {loading ? (
          <div className="card-body text-center py-5">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="text-muted mt-2">Loading notifications...</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="card-body text-center py-5">
            <FiBell size={64} className="text-muted mb-3 opacity-50" />
            <h5 className="text-muted">No notifications</h5>
            <p className="text-muted small">You're all caught up!</p>
          </div>
        ) : (
          <div className="list-group list-group-flush">
            {notifications.map((notification) => (
              <div
                key={notification._id}
                className={`list-group-item list-group-item-action border-0 ${
                  !notification.isRead ? 'bg-primary bg-opacity-10' : ''
                }`}
              >
                <div className="d-flex gap-3 align-items-start">
                  <div className="flex-shrink-0 mt-1">
                    {getNotificationIcon(notification.type)}
                  </div>
                  <div className="flex-fill">
                    <div className="d-flex justify-content-between align-items-start mb-1">
                      <h6 className="fw-semibold mb-1">{notification.title}</h6>
                      <small className="text-muted">
                        {notification.createdAt ? format(new Date(notification.createdAt), 'MMM dd, HH:mm') : 'N/A'}
                      </small>
                    </div>
                    <p className="text-muted small mb-0">{notification.message}</p>
                  </div>
                  <button className="btn btn-sm btn-outline-danger rounded-3">
                    <FiTrash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;
