import { useState, useEffect } from 'react';
import { 
  FiMessageSquare, FiClock, FiCheckCircle, FiAlertCircle, 
  FiX, FiRefreshCw, FiSearch, FiFilter, FiSend, FiUser,
  FiXCircle, FiTrash2, FiEye
} from 'react-icons/fi';
import { appUserSupportAPI } from '../../config/api';
import './AppUserSupport.css';

const AppUserSupport = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [showResponseModal, setShowResponseModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [responseText, setResponseText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [filters, setFilters] = useState({
    status: '',
    category: '',
    priority: '',
    search: ''
  });
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    resolved: 0,
    cancelled: 0,
    urgent: 0
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    totalPages: 1
  });

  useEffect(() => {
    fetchMessages();
    fetchStats();
  }, [filters, pagination.page]);

  const fetchMessages = async () => {
    try {
      setLoading(true);
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        ...filters
      };

      const response = await appUserSupportAPI.getAll(params);
      
      if (response.data.success) {
        setMessages(response.data.data);
        setPagination(prev => ({
          ...prev,
          totalPages: response.data.totalPages
        }));
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
      alert(error.response?.data?.message || 'Error fetching support messages');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await appUserSupportAPI.getStats();
      if (response.data.success) {
        setStats(response.data.data.overview);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleViewMessage = (message) => {
    setSelectedMessage(message);
    setShowDetailModal(true);
  };

  const handleRespondClick = (message) => {
    setSelectedMessage(message);
    setResponseText('');
    setShowResponseModal(true);
  };

  const handleSendResponse = async () => {
    if (!responseText.trim()) {
      alert('Please enter a response message');
      return;
    }

    try {
      setSubmitting(true);
      const response = await appUserSupportAPI.respond(selectedMessage._id, {
        response: responseText
      });

      if (response.data.success) {
        alert('Response sent successfully');
        setShowResponseModal(false);
        setResponseText('');
        fetchMessages();
        fetchStats();
      }
    } catch (error) {
      console.error('Error sending response:', error);
      alert(error.response?.data?.message || 'Error sending response');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (messageId, status, priority = null, adminNotes = null) => {
    try {
      const data = { status };
      if (priority) data.priority = priority;
      if (adminNotes !== null) data.adminNotes = adminNotes;

      const response = await appUserSupportAPI.updateStatus(messageId, data);

      if (response.data.success) {
        alert('Status updated successfully');
        fetchMessages();
        fetchStats();
        if (showDetailModal) {
          setSelectedMessage(response.data.data);
        }
      }
    } catch (error) {
      console.error('Error updating status:', error);
      alert(error.response?.data?.message || 'Error updating status');
    }
  };

  const handleDelete = async (messageId) => {
    if (!window.confirm('Are you sure you want to delete this support message?')) {
      return;
    }

    try {
      const response = await appUserSupportAPI.delete(messageId);
      if (response.data.success) {
        alert('Message deleted successfully');
        fetchMessages();
        fetchStats();
        setShowDetailModal(false);
      }
    } catch (error) {
      console.error('Error deleting message:', error);
      alert(error.response?.data?.message || 'Error deleting message');
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { color: 'warning', icon: FiClock, text: 'Pending' },
      'in-progress': { color: 'info', icon: FiRefreshCw, text: 'In Progress' },
      resolved: { color: 'success', icon: FiCheckCircle, text: 'Resolved' },
      cancelled: { color: 'secondary', icon: FiXCircle, text: 'Cancelled' }
    };

    const config = statusConfig[status] || statusConfig.pending;
    const Icon = config.icon;

    return (
      <span className={`badge badge-${config.color}`}>
        <Icon size={12} /> {config.text}
      </span>
    );
  };

  const getPriorityBadge = (priority) => {
    const priorityConfig = {
      low: { color: 'secondary', text: 'Low' },
      medium: { color: 'primary', text: 'Medium' },
      high: { color: 'warning', text: 'High' },
      urgent: { color: 'danger', text: 'Urgent' }
    };

    const config = priorityConfig[priority] || priorityConfig.medium;

    return (
      <span className={`badge badge-${config.color}`}>
        <FiAlertCircle size={12} /> {config.text}
      </span>
    );
  };

  const getCategoryBadge = (category) => {
    return (
      <span className="badge badge-light">
        {category}
      </span>
    );
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="app-user-support-container">
      <div className="support-header">
        <div className="header-title">
          <FiMessageSquare size={28} />
          <h1>App User Support</h1>
        </div>
        <button className="btn-refresh" onClick={fetchMessages} disabled={loading}>
          <FiRefreshCw className={loading ? 'spinning' : ''} />
          Refresh
        </button>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card total">
          <div className="stat-icon">
            <FiMessageSquare />
          </div>
          <div className="stat-content">
            <h3>{stats.total}</h3>
            <p>Total Messages</p>
          </div>
        </div>

        <div className="stat-card pending">
          <div className="stat-icon">
            <FiClock />
          </div>
          <div className="stat-content">
            <h3>{stats.pending}</h3>
            <p>Pending</p>
          </div>
        </div>

        <div className="stat-card in-progress">
          <div className="stat-icon">
            <FiRefreshCw />
          </div>
          <div className="stat-content">
            <h3>{stats.inProgress}</h3>
            <p>In Progress</p>
          </div>
        </div>

        <div className="stat-card resolved">
          <div className="stat-icon">
            <FiCheckCircle />
          </div>
          <div className="stat-content">
            <h3>{stats.resolved}</h3>
            <p>Resolved</p>
          </div>
        </div>

        <div className="stat-card cancelled">
          <div className="stat-icon">
            <FiXCircle />
          </div>
          <div className="stat-content">
            <h3>{stats.cancelled}</h3>
            <p>Cancelled</p>
          </div>
        </div>

        <div className="stat-card urgent">
          <div className="stat-icon">
            <FiAlertCircle />
          </div>
          <div className="stat-content">
            <h3>{stats.urgent}</h3>
            <p>Urgent</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="filters-section">
        <div className="filter-group">
          <FiSearch />
          <input
            type="text"
            placeholder="Search by subject, message, user..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>

        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
        >
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="in-progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <select
          value={filters.priority}
          onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
        >
          <option value="">All Priority</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>

        <select
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
        >
          <option value="">All Categories</option>
          <option value="technical">Technical</option>
          <option value="billing">Billing</option>
          <option value="account">Account</option>
          <option value="feedback">Feedback</option>
          <option value="complaint">Complaint</option>
          <option value="other">Other</option>
        </select>
      </div>

      {/* Messages List */}
      <div className="messages-list">
        {loading ? (
          <div className="loading">Loading messages...</div>
        ) : messages.length === 0 ? (
          <div className="no-data">
            <FiMessageSquare size={48} />
            <p>No support messages found</p>
          </div>
        ) : (
          messages.map((message) => (
            <div key={message._id} className="message-card">
              <div className="message-header">
                <div className="user-info">
                  <FiUser />
                  <div>
                    <h4>{message.user?.name || 'Unknown User'}</h4>
                    <p>{message.user?.email}</p>
                  </div>
                </div>
                <div className="message-badges">
                  {getStatusBadge(message.status)}
                  {getPriorityBadge(message.priority)}
                  {getCategoryBadge(message.category)}
                </div>
              </div>

              <div className="message-content">
                <h3>{message.subject}</h3>
                <p>{message.message.substring(0, 150)}{message.message.length > 150 ? '...' : ''}</p>
              </div>

              <div className="message-footer">
                <span className="date">
                  <FiClock size={14} />
                  {formatDate(message.createdAt)}
                </span>
                {message.responses?.length > 0 && (
                  <span className="responses-count">
                    {message.responses.length} Response(s)
                  </span>
                )}
                <div className="message-actions">
                  <button
                    className="btn-view"
                    onClick={() => handleViewMessage(message)}
                  >
                    <FiEye /> View
                  </button>
                  <button
                    className="btn-respond"
                    onClick={() => handleRespondClick(message)}
                  >
                    <FiSend /> Respond
                  </button>
                  <button
                    className="btn-delete"
                    onClick={() => handleDelete(message._id)}
                  >
                    <FiTrash2 />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="pagination">
          <button
            onClick={() => setPagination({ ...pagination, page: pagination.page - 1 })}
            disabled={pagination.page === 1}
          >
            Previous
          </button>
          <span>Page {pagination.page} of {pagination.totalPages}</span>
          <button
            onClick={() => setPagination({ ...pagination, page: pagination.page + 1 })}
            disabled={pagination.page === pagination.totalPages}
          >
            Next
          </button>
        </div>
      )}

      {/* Response Modal */}
      {showResponseModal && (
        <div className="modal-overlay" onClick={() => setShowResponseModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Respond to Support Message</h2>
              <button onClick={() => setShowResponseModal(false)}>
                <FiX />
              </button>
            </div>

            <div className="modal-body">
              <div className="message-info">
                <p><strong>User:</strong> {selectedMessage?.user?.name}</p>
                <p><strong>Subject:</strong> {selectedMessage?.subject}</p>
              </div>

              <textarea
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                placeholder="Type your response here..."
                rows="6"
              />
            </div>

            <div className="modal-footer">
              <button
                className="btn-cancel"
                onClick={() => setShowResponseModal(false)}
              >
                Cancel
              </button>
              <button
                className="btn-send"
                onClick={handleSendResponse}
                disabled={submitting}
              >
                <FiSend />
                {submitting ? 'Sending...' : 'Send Response'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedMessage && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal-content detail-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Support Message Details</h2>
              <button onClick={() => setShowDetailModal(false)}>
                <FiX />
              </button>
            </div>

            <div className="modal-body">
              <div className="detail-section">
                <h3>User Information</h3>
                <p><strong>Name:</strong> {selectedMessage.user?.name}</p>
                <p><strong>Email:</strong> {selectedMessage.user?.email}</p>
                <p><strong>Phone:</strong> {selectedMessage.user?.phone || 'N/A'}</p>
              </div>

              <div className="detail-section">
                <h3>Message Details</h3>
                <p><strong>Subject:</strong> {selectedMessage.subject}</p>
                <p><strong>Category:</strong> {getCategoryBadge(selectedMessage.category)}</p>
                <p><strong>Priority:</strong> {getPriorityBadge(selectedMessage.priority)}</p>
                <p><strong>Status:</strong> {getStatusBadge(selectedMessage.status)}</p>
                <p><strong>Created:</strong> {formatDate(selectedMessage.createdAt)}</p>
              </div>

              <div className="detail-section">
                <h3>Original Message</h3>
                <div className="message-box">
                  {selectedMessage.message}
                </div>
              </div>

              {selectedMessage.responses && selectedMessage.responses.length > 0 && (
                <div className="detail-section">
                  <h3>Conversation</h3>
                  <div className="responses-list">
                    {selectedMessage.responses.map((response, index) => (
                      <div key={index} className="response-item admin">
                        <div className="response-header">
                          <strong>{response.respondedByName || 'Admin'}</strong>
                          <span>{formatDate(response.respondedAt)}</span>
                        </div>
                        <div className="response-message">
                          {response.message}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedMessage.adminNotes && (
                <div className="detail-section">
                  <h3>Admin Notes (Internal)</h3>
                  <div className="admin-notes">
                    {selectedMessage.adminNotes}
                  </div>
                </div>
              )}

              <div className="detail-actions">
                <h3>Quick Actions</h3>
                <div className="action-buttons">
                  <button
                    className="btn-action respond"
                    onClick={() => {
                      setShowDetailModal(false);
                      handleRespondClick(selectedMessage);
                    }}
                  >
                    <FiSend /> Respond
                  </button>

                  {selectedMessage.status !== 'pending' && (
                    <button
                      className="btn-action pending"
                      onClick={() => handleUpdateStatus(selectedMessage._id, 'pending')}
                    >
                      <FiClock /> Mark Pending
                    </button>
                  )}

                  {selectedMessage.status !== 'in-progress' && (
                    <button
                      className="btn-action in-progress"
                      onClick={() => handleUpdateStatus(selectedMessage._id, 'in-progress')}
                    >
                      <FiRefreshCw /> Mark In Progress
                    </button>
                  )}

                  {selectedMessage.status !== 'resolved' && (
                    <button
                      className="btn-action resolved"
                      onClick={() => handleUpdateStatus(selectedMessage._id, 'resolved')}
                    >
                      <FiCheckCircle /> Mark Resolved
                    </button>
                  )}

                  {selectedMessage.status !== 'cancelled' && (
                    <button
                      className="btn-action cancelled"
                      onClick={() => handleUpdateStatus(selectedMessage._id, 'cancelled')}
                    >
                      <FiXCircle /> Mark Cancelled
                    </button>
                  )}



                  <button
                    className="btn-action delete"
                    onClick={() => handleDelete(selectedMessage._id)}
                  >
                    <FiTrash2 /> Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppUserSupport;
