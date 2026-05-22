import { useState, useEffect } from 'react';
import { 
  FiMessageSquare, FiClock, FiCheckCircle, 
  FiX, FiRefreshCw, FiSearch, FiSend, FiUser, FiTrash2,
  FiEye, FiEdit3, FiTag, FiAlertCircle, FiFilter, FiMail,
  FiPhone, FiCalendar, FiZap, FiTrendingUp, FiActivity, FiDownload
} from 'react-icons/fi';
import axios from 'axios';
import { jsPDF } from 'jspdf';
import './Support.css';

const Support = () => {
  const [supportType, setSupportType] = useState('hospital'); // 'hospital' or 'appuser'
  const [queries, setQueries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedQuery, setSelectedQuery] = useState(null);
  const [showResponseModal, setShowResponseModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [responseData, setResponseData] = useState({
    adminResponse: '',
    response: '',
    status: '',
    adminNotes: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [filters, setFilters] = useState({
    status: '',
    category: '',
    queryType: '',
    search: ''
  });
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    resolved: 0,
    cancelled: 0
  });

  useEffect(() => {
    fetchQueries();
  }, [filters, supportType]);

  useEffect(() => {
    fetchStats();
  }, [supportType]);

  const fetchQueries = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');
      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.category) params.category = filters.category;
      if (filters.queryType) params.queryType = filters.queryType;
      if (filters.search) params.search = filters.search;

      // Select appropriate API endpoint based on support type
      const endpoint = supportType === 'hospital' 
        ? '/support/queries/admin/all'
        : '/app-support/admin/all';

      const response = await axios.get(
        `${import.meta.env.VITE_API_URL}${endpoint}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          params
        }
      );

      if (response.data.success) {
        const queriesData = response.data.data;
        setQueries(queriesData);
        
        // Update stats from response if available
        if (response.data.stats) {
          setStats({
            total: response.data.stats.total || queriesData.length,
            pending: response.data.stats.pending || 0,
            inProgress: response.data.stats.inProgress || 0,
            resolved: response.data.stats.resolved || 0,
            cancelled: response.data.stats.cancelled || 0,
            urgent: response.data.stats.urgent || 0
          });
        } else {
          // Calculate stats from data
          setStats({
            total: queriesData.length,
            pending: queriesData.filter(q => q.status === 'pending').length,
            inProgress: queriesData.filter(q => q.status === 'in-progress').length,
            resolved: queriesData.filter(q => q.status === 'resolved').length,
            cancelled: queriesData.filter(q => q.status === 'cancelled').length
          });
        }
      }
    } catch (error) {
      console.error('Error fetching queries:', error);
      alert(error.response?.data?.message || 'Error fetching queries');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const endpoint = supportType === 'hospital' 
        ? '/support/queries/admin/all'
        : '/app-support/admin/stats';

      const response = await axios.get(
        `${import.meta.env.VITE_API_URL}${endpoint}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success && response.data.stats) {
        setStats({
          total: response.data.stats.total || 0,
          pending: response.data.stats.pending || 0,
          inProgress: response.data.stats.inProgress || 0,
          resolved: response.data.stats.resolved || 0,
          cancelled: response.data.stats.cancelled || 0,
          urgent: response.data.stats.urgent || 0
        });
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleViewQuery = (query) => {
    setSelectedQuery(query);
    setResponseData({
      adminResponse: query.adminResponse || '',
      response: '',
      status: query.status,
      adminNotes: query.adminNotes || ''
    });
  };

  const handleRespondToQuery = (query) => {
    setSelectedQuery(query);
    setResponseData({
      adminResponse: query.adminResponse || '',
      response: '',
      // Set default status to 'resolved' when responding if currently pending
      status: query.status === 'pending' ? 'resolved' : query.status,
      adminNotes: query.adminNotes || ''
    });
    setShowResponseModal(true);
  };

  const handleDeleteQuery = (query) => {
    setSelectedQuery(query);
    setShowDeleteModal(true);
  };

  // Quick status update without response modal
  const handleQuickStatusUpdate = async (query, newStatus) => {
    try {
      const token = localStorage.getItem('adminToken');
      
      if (supportType === 'hospital') {
        await axios.put(
          `${import.meta.env.VITE_API_URL}/support/queries/${query._id}`,
          { status: newStatus },
          { headers: { Authorization: `Bearer ${token}` } }
        );
      } else {
        await axios.put(
          `${import.meta.env.VITE_API_URL}/app-support/admin/status/${query._id}`,
          { status: newStatus },
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }
      
      fetchQueries();
    } catch (error) {
      console.error('Error updating status:', error);
      alert(error.response?.data?.message || 'Error updating status');
    }
  };

  const handleSubmitResponse = async (e) => {
    e.preventDefault();
    
    try {
      setSubmitting(true);
      const token = localStorage.getItem('adminToken');
      
      if (supportType === 'hospital') {
        // Hospital/Clinic/Medical support - single update API
        const response = await axios.put(
          `${import.meta.env.VITE_API_URL}/support/queries/${selectedQuery._id}`,
          {
            adminResponse: responseData.adminResponse,
            status: responseData.status
          },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (response.data.success) {
          alert('Response submitted successfully!');
          setShowResponseModal(false);
          setSelectedQuery(null);
          fetchQueries();
        }
      } else {
        // App User support - separate respond and status update APIs
        // First, send response if provided
        if (responseData.response && responseData.response.trim()) {
          await axios.post(
            `${import.meta.env.VITE_API_URL}/app-support/admin/respond/${selectedQuery._id}`,
            { response: responseData.response },
            { headers: { Authorization: `Bearer ${token}` } }
          );
        }

        // Then update status and admin notes
        const statusResponse = await axios.put(
          `${import.meta.env.VITE_API_URL}/app-support/admin/status/${selectedQuery._id}`,
          {
            status: responseData.status,
            adminNotes: responseData.adminNotes
          },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (statusResponse.data.success) {
          alert('Response submitted successfully!');
          setShowResponseModal(false);
          setSelectedQuery(null);
          fetchQueries();
        }
      }
    } catch (error) {
      console.error('Error submitting response:', error);
      alert(error.response?.data?.message || 'Error submitting response');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDeleteQuery = async () => {
    try {
      setSubmitting(true);
      const token = localStorage.getItem('adminToken');
      
      const endpoint = supportType === 'hospital'
        ? `/support/queries/${selectedQuery._id}`
        : `/app-support/admin/message/${selectedQuery._id}`;

      const response = await axios.delete(
        `${import.meta.env.VITE_API_URL}${endpoint}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        alert('Query deleted successfully!');
        setShowDeleteModal(false);
        setSelectedQuery(null);
        fetchQueries();
      }
    } catch (error) {
      console.error('Error deleting query:', error);
      alert(error.response?.data?.message || 'Error deleting query');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { color: 'warning', icon: <FiClock size={14} />, text: 'Pending' },
      'in-progress': { color: 'info', icon: <FiRefreshCw size={14} />, text: 'In Progress' },
      resolved: { color: 'success', icon: <FiCheckCircle size={14} />, text: 'Resolved' },
      cancelled: { color: 'danger', icon: <FiX size={14} />, text: 'Cancelled' }
    };
    const badge = badges[status] || badges.pending;
    return (
      <span className={`badge bg-${badge.color} d-flex align-items-center gap-1`}>
        {badge.icon}
        {badge.text}
      </span>
    );
  };

  // Priority badge function removed - priority feature disabled

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Download Query as PDF
  const handleDownloadPDF = (query) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    let yPos = 20;
    const leftMargin = 20;
    const rightMargin = pageWidth - 20;
    const lineHeight = 8;

    // Helper function to add text with word wrap
    const addWrappedText = (text, x, y, maxWidth) => {
      const lines = doc.splitTextToSize(text, maxWidth);
      doc.text(lines, x, y);
      return lines.length * lineHeight;
    };

    // Header - Title with gradient-like background
    doc.setFillColor(102, 126, 234);
    doc.rect(0, 0, pageWidth, 40, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('Support Query Report', pageWidth / 2, 18, { align: 'center' });
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generated on: ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`, pageWidth / 2, 30, { align: 'center' });
    
    yPos = 55;

    // Reset text color
    doc.setTextColor(0, 0, 0);

    // Status Badge Section
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(leftMargin - 5, yPos - 5, pageWidth - 30, 20, 3, 3, 'F');
    
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text('STATUS', leftMargin, yPos + 5);

    // Status Badge
    const statusColors = {
      'pending': { r: 245, g: 158, b: 11 },
      'in-progress': { r: 59, g: 130, b: 246 },
      'resolved': { r: 34, g: 197, b: 94 },
      'cancelled': { r: 220, g: 38, b: 38 }
    };
    const statusLabels = {
      'pending': 'PENDING',
      'in-progress': 'IN PROGRESS',
      'resolved': 'RESOLVED',
      'cancelled': 'CANCELLED'
    };
    const statusColor = statusColors[query.status] || statusColors.pending;
    
    doc.setFillColor(statusColor.r, statusColor.g, statusColor.b);
    doc.roundedRect(leftMargin + 30, yPos - 2, 45, 14, 2, 2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text(statusLabels[query.status] || 'PENDING', leftMargin + 52, yPos + 6, { align: 'center' });

    yPos += 25;

    // User Information Section
    doc.setTextColor(102, 126, 234);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('USER INFORMATION', leftMargin, yPos);
    yPos += 3;
    
    doc.setDrawColor(102, 126, 234);
    doc.setLineWidth(0.5);
    doc.line(leftMargin, yPos, rightMargin, yPos);
    yPos += 10;

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(10);
    
    // User details in two columns
    doc.setFont('helvetica', 'bold');
    doc.text('Name:', leftMargin, yPos);
    doc.setFont('helvetica', 'normal');
    doc.text(query.user?.name || 'Unknown User', leftMargin + 25, yPos);

    doc.setFont('helvetica', 'bold');
    doc.text('Role:', pageWidth / 2, yPos);
    doc.setFont('helvetica', 'normal');
    doc.text(query.user?.role || 'N/A', pageWidth / 2 + 20, yPos);
    yPos += lineHeight;

    doc.setFont('helvetica', 'bold');
    doc.text('Email:', leftMargin, yPos);
    doc.setFont('helvetica', 'normal');
    doc.text(query.user?.email || 'N/A', leftMargin + 25, yPos);
    yPos += lineHeight;

    if (query.user?.phone) {
      doc.setFont('helvetica', 'bold');
      doc.text('Phone:', leftMargin, yPos);
      doc.setFont('helvetica', 'normal');
      doc.text(query.user.phone, leftMargin + 25, yPos);
      yPos += lineHeight;
    }

    yPos += 10;

    // Query Details Section
    doc.setTextColor(34, 197, 94);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('QUERY DETAILS', leftMargin, yPos);
    yPos += 3;
    
    doc.setDrawColor(34, 197, 94);
    doc.line(leftMargin, yPos, rightMargin, yPos);
    yPos += 10;

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(10);

    // Subject
    doc.setFont('helvetica', 'bold');
    doc.text('Subject:', leftMargin, yPos);
    yPos += lineHeight;
    doc.setFont('helvetica', 'normal');
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(leftMargin - 2, yPos - 5, pageWidth - 36, 15, 2, 2, 'F');
    doc.text(query.subject || 'N/A', leftMargin + 2, yPos + 3);
    yPos += 20;

    // Message
    doc.setFont('helvetica', 'bold');
    doc.text('Message:', leftMargin, yPos);
    yPos += lineHeight;
    doc.setFont('helvetica', 'normal');
    
    const messageHeight = addWrappedText(query.message || 'No message', leftMargin, yPos, pageWidth - 40);
    yPos += messageHeight + 10;

    // Timestamps Section
    doc.setTextColor(59, 130, 246);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('TIMESTAMPS', leftMargin, yPos);
    yPos += 3;
    
    doc.setDrawColor(59, 130, 246);
    doc.line(leftMargin, yPos, rightMargin, yPos);
    yPos += 10;

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('Created:', leftMargin, yPos);
    doc.setFont('helvetica', 'normal');
    doc.text(formatDate(query.createdAt), leftMargin + 30, yPos);

    doc.setFont('helvetica', 'bold');
    doc.text('Updated:', pageWidth / 2, yPos);
    doc.setFont('helvetica', 'normal');
    doc.text(formatDate(query.updatedAt), pageWidth / 2 + 30, yPos);
    yPos += 15;

    // Admin Response Section (if exists)
    if (query.adminResponse || (query.responses && query.responses.length > 0)) {
      doc.setTextColor(139, 92, 246);
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('ADMIN RESPONSE', leftMargin, yPos);
      yPos += 3;
      
      doc.setDrawColor(139, 92, 246);
      doc.line(leftMargin, yPos, rightMargin, yPos);
      yPos += 10;

      doc.setTextColor(0, 0, 0);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');

      if (supportType === 'hospital' && query.adminResponse) {
        const responseHeight = addWrappedText(query.adminResponse, leftMargin, yPos, pageWidth - 40);
        yPos += responseHeight + 5;
        
        if (query.respondedAt) {
          doc.setFontSize(9);
          doc.setTextColor(100, 116, 139);
          doc.text(`Responded on: ${formatDate(query.respondedAt)}`, leftMargin, yPos);
        }
      } else if (supportType === 'appuser' && query.responses) {
        query.responses.forEach((resp, idx) => {
          doc.setFont('helvetica', 'bold');
          doc.text(`Response ${idx + 1}:`, leftMargin, yPos);
          yPos += lineHeight;
          doc.setFont('helvetica', 'normal');
          const respHeight = addWrappedText(resp.response || resp, leftMargin, yPos, pageWidth - 40);
          yPos += respHeight + 5;
        });
      }
    }

    // Footer
    const footerY = doc.internal.pageSize.getHeight() - 15;
    doc.setDrawColor(226, 232, 240);
    doc.line(leftMargin, footerY - 5, rightMargin, footerY - 5);
    
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text('Mother Teresa Healthcare Platform - Support Query Report', pageWidth / 2, footerY, { align: 'center' });
    doc.text(`Page 1 of 1`, pageWidth / 2, footerY + 5, { align: 'center' });

    // Save the PDF
    const fileName = `Support_Query_${query._id?.slice(-8) || 'report'}_${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(fileName);
  };

  return (
    <div className="support-container">
      {/* Header Section */}
      <div className="support-header mb-4">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
          <div>
            <h2 className="mb-2 d-flex align-items-center gap-3">
              <div className="stats-icon bg-primary" style={{ width: '48px', height: '48px', borderRadius: '12px' }}>
                <FiMessageSquare size={24} />
              </div>
              Support Center
            </h2>
            <p className="text-muted mb-0">
              <FiActivity className="me-2" size={16} />
              Manage and respond to provider support queries efficiently
            </p>
          </div>
          <div className="d-flex gap-2 align-items-center flex-wrap">
            {/* Support Type Selector */}
            <div className="btn-group" role="group">
              <button
                type="button"
                className={`btn ${supportType === 'hospital' ? 'btn-primary' : 'btn-outline-primary'}`}
                onClick={() => setSupportType('hospital')}
                style={{ minWidth: '140px' }}
              >
                <FiZap size={16} className="me-2" />
                Providers
              </button>
              <button
                type="button"
                className={`btn ${supportType === 'appuser' ? 'btn-primary' : 'btn-outline-primary'}`}
                onClick={() => setSupportType('appuser')}
                style={{ minWidth: '140px' }}
              >
                <FiUser size={16} className="me-2" />
                App Users
              </button>
            </div>
            <button className="btn btn-primary" onClick={fetchQueries}>
              <FiRefreshCw size={18} className={`me-2 ${loading ? 'spin-animation' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards - Enhanced Layout */}
      <div className="row g-3 mb-4">
        <div className="col-lg col-md-4 col-sm-6">
          <div className="stats-card">
            <div className="stats-icon" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
              <FiMessageSquare size={24} />
            </div>
            <div>
              <h3>{stats.total}</h3>
              <p>Total Queries</p>
            </div>
          </div>
        </div>
        <div className="col-lg col-md-4 col-sm-6">
          <div className="stats-card">
            <div className="stats-icon" style={{ background: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)' }}>
              <FiClock size={24} />
            </div>
            <div>
              <h3>{stats.pending}</h3>
              <p>Pending</p>
            </div>
          </div>
        </div>
        <div className="col-lg col-md-4 col-sm-6">
          <div className="stats-card">
            <div className="stats-icon" style={{ background: 'linear-gradient(135deg, #60a5fa 0%, #3b82f6 100%)' }}>
              <FiRefreshCw size={24} />
            </div>
            <div>
              <h3>{stats.inProgress}</h3>
              <p>In Progress</p>
            </div>
          </div>
        </div>
        <div className="col-lg col-md-4 col-sm-6">
          <div className="stats-card">
            <div className="stats-icon" style={{ background: 'linear-gradient(135deg, #34d399 0%, #10b981 100%)' }}>
              <FiCheckCircle size={24} />
            </div>
            <div>
              <h3>{stats.resolved}</h3>
              <p>Resolved</p>
            </div>
          </div>
        </div>
        <div className="col-lg col-md-4 col-sm-6">
          <div className="stats-card">
            <div className="stats-icon" style={{ background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' }}>
              <FiX size={24} />
            </div>
            <div>
              <h3>{stats.cancelled}</h3>
              <p>Cancelled</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters Section - Enhanced Design */}
      <div className="card filter-card mb-4">
        <div className="card-body">
          <div className="d-flex align-items-center gap-2 mb-3">
            <FiFilter size={18} className="text-primary" />
            <span className="fw-semibold text-primary">Filter & Search</span>
          </div>
          <div className="row g-3">
            <div className="col-md-4">
              <div className="input-group">
                <span className="input-group-text">
                  <FiSearch />
                </span>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search by subject, user name or email..."
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                />
              </div>
            </div>
            <div className="col-md-3">
              <select
                className="form-select"
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              >
                <option value="">📋 All Status</option>
                <option value="pending">⏳ Pending</option>
                <option value="in-progress">🔄 In Progress</option>
                <option value="resolved">✅ Resolved</option>
                <option value="cancelled">❌ Cancelled</option>
              </select>
            </div>
            {supportType === 'hospital' && (
              <div className="col-md-3">
                <select
                  className="form-select"
                  value={filters.queryType}
                  onChange={(e) => setFilters({ ...filters, queryType: e.target.value })}
                >
                  <option value="">🎯 All Query Types</option>
                  <option value="normal">💬 Normal Query</option>
                  <option value="client_rupees">💰 Client Rupees Query</option>
                </select>
              </div>
            )}
            {supportType === 'appuser' && (
              <div className="col-md-3">
                <select
                  className="form-select"
                  value={filters.category}
                  onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                >
                  <option value="">🏷️ All Categories</option>
                  <option value="technical">💻 Technical</option>
                  <option value="billing">💳 Billing</option>
                  <option value="account">👤 Account</option>
                  <option value="feedback">📝 Feedback</option>
                  <option value="complaint">⚠️ Complaint</option>
                  <option value="other">📌 Other</option>
                </select>
              </div>
            )}
            <div className="col-md-2">
              <button
                className="btn btn-outline-secondary w-100"
                onClick={() => setFilters({ status: '', category: '', queryType: '', search: '' })}
              >
                <FiX size={16} className="me-2" />
                Clear
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Queries List - Enhanced Loading & Empty States */}
      {loading ? (
        <div className="card" style={{ padding: '4rem', textAlign: 'center' }}>
          <div className="d-flex flex-column align-items-center">
            <div className="spinner-border text-primary mb-3" style={{ width: '3rem', height: '3rem' }} role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <h5 style={{ color: '#667eea', fontWeight: 600 }}>Loading Queries...</h5>
            <p className="text-muted mb-0">Please wait while we fetch the support data</p>
          </div>
        </div>
      ) : queries.length === 0 ? (
        <div className="card empty-state-card">
          <div className="d-flex flex-column align-items-center">
            <div className="empty-state-icon">
              <FiMessageSquare size={48} />
            </div>
            <h4 style={{ color: '#1a202c', fontWeight: 700, marginBottom: '0.75rem' }}>No Queries Found</h4>
            <p className="text-muted mb-4" style={{ maxWidth: '400px' }}>
              There are no support queries matching your current filters. Try adjusting your search criteria.
            </p>
            <button 
              className="btn btn-primary"
              onClick={() => setFilters({ status: '', category: '', search: '' })}
            >
              <FiRefreshCw size={16} className="me-2" />
              Reset Filters
            </button>
          </div>
        </div>
      ) : (
        <div className="queries-grid">
          {queries.map((query, index) => (
            <div 
              key={query._id} 
              className="query-card-admin"
              data-status={query.status}
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <div className="query-card-header">
                <div className="user-section">
                  <div className="user-avatar">
                    {query.user?.name?.charAt(0)?.toUpperCase() || <FiUser size={24} />}
                  </div>
                  <div className="user-details">
                    <h5 className="mb-2">{query.subject}</h5>
                    <div className="user-info-row">
                      <FiUser size={14} />
                      <strong>{query.user?.name || 'Unknown User'}</strong>
                      <span className="badge bg-secondary ms-2" style={{ fontSize: '0.7rem', padding: '0.3em 0.6em' }}>
                        {query.user?.role || 'User'}
                      </span>
                    </div>
                    <div className="user-info-row">
                      <FiMail size={14} />
                      <span>{query.user?.email || 'No email'}</span>
                    </div>
                  </div>
                </div>
                <div className="status-date-section">
                  {getStatusBadge(query.status)}
                  {supportType === 'hospital' && (
                    <span className={`badge ${query.queryType === 'client_rupees' ? 'bg-warning text-dark' : 'bg-info'}`} style={{ fontSize: '0.625rem', padding: '0.2rem 0.5rem' }}>
                      {query.queryType === 'client_rupees' ? '💰 Client Rupees' : '💬 Normal'}
                    </span>
                  )}
                  <span className="time-badge">
                    <FiCalendar size={12} />
                    {formatDate(query.createdAt)}
                  </span>
                  {supportType === 'appuser' && query.category && (
                    <span className="badge bg-secondary" style={{ fontSize: '0.5625rem', padding: '0.125rem 0.375rem' }}>
                      <FiTag size={10} className="me-1" />
                      {query.category}
                    </span>
                  )}
                </div>
              </div>
              
              <div className="query-card-body">
                <p className="mb-3" style={{ color: '#475569' }}>
                  {query.message.substring(0, 150)}{query.message.length > 150 ? '...' : ''}
                </p>
                
                {((supportType === 'hospital' && query.adminResponse) || 
                  (supportType === 'appuser' && query.responses && query.responses.length > 0)) && (
                  <div className="admin-response-preview">
                    <small className="text-success fw-semibold d-flex align-items-center gap-2">
                      <FiCheckCircle size={14} />
                      {supportType === 'hospital' ? 'Response provided' : `${query.responses.length} response(s)`}
                    </small>
                  </div>
                )}
              </div>

              <div className="query-card-footer">
                <div className="d-flex gap-2 flex-wrap w-100">
                  <button
                    className="btn btn-sm btn-outline-primary"
                    onClick={() => handleViewQuery(query)}
                    data-bs-toggle="modal"
                    data-bs-target="#viewQueryModal"
                  >
                    <FiEye size={14} className="me-1" />
                    View Details
                  </button>
                  <button
                    className="btn btn-sm btn-primary"
                    onClick={() => handleRespondToQuery(query)}
                  >
                    <FiSend size={14} className="me-1" />
                    Respond
                  </button>
                  <button
                    className="btn btn-sm btn-outline-success"
                    onClick={() => handleDownloadPDF(query)}
                    title="Download PDF"
                  >
                    <FiDownload size={14} className="me-1" />
                    PDF
                  </button>
                  
                  {/* Quick Status Actions */}
                  <div className="dropdown ms-auto">
                    <button 
                      className="btn btn-sm btn-outline-secondary dropdown-toggle" 
                      type="button" 
                      data-bs-toggle="dropdown"
                    >
                      <FiEdit3 size={14} className="me-1" />
                      Update Status
                    </button>
                    <ul className="dropdown-menu dropdown-menu-end">
                      <li>
                        <button 
                          className={`dropdown-item ${query.status === 'pending' ? 'active' : ''}`}
                          onClick={() => handleQuickStatusUpdate(query, 'pending')}
                        >
                          <FiClock size={14} className="me-2" style={{ color: '#f59e0b' }} />
                          Pending
                        </button>
                      </li>
                      <li>
                        <button 
                          className={`dropdown-item ${query.status === 'in-progress' ? 'active' : ''}`}
                          onClick={() => handleQuickStatusUpdate(query, 'in-progress')}
                        >
                          <FiRefreshCw size={14} className="me-2" style={{ color: '#3b82f6' }} />
                          In Progress
                        </button>
                      </li>
                      <li>
                        <button 
                          className={`dropdown-item ${query.status === 'resolved' ? 'active' : ''}`}
                          onClick={() => handleQuickStatusUpdate(query, 'resolved')}
                        >
                          <FiCheckCircle size={14} className="me-2" style={{ color: '#22c55e' }} />
                          Resolved
                        </button>
                      </li>
                      <li>
                        <button 
                          className={`dropdown-item ${query.status === 'cancelled' ? 'active' : ''}`}
                          onClick={() => handleQuickStatusUpdate(query, 'cancelled')}
                        >
                          <FiX size={14} className="me-2" style={{ color: '#dc2626' }} />
                          Cancelled
                        </button>
                      </li>
                    </ul>
                  </div>
                  
                  <button
                    className="btn btn-sm btn-outline-danger"
                    onClick={() => handleDeleteQuery(query)}
                    title="Delete Query"
                  >
                    <FiTrash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* View Query Modal - Enhanced Design */}
      <div className="modal fade" id="viewQueryModal" tabIndex="-1">
        <div className="modal-dialog modal-lg modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
              <h5 className="modal-title d-flex align-items-center gap-2" style={{ color: 'white' }}>
                <FiEye size={20} />
                Query Details
              </h5>
              <button type="button" data-bs-dismiss="modal" style={{ background: 'rgba(255,255,255,0.2)', border: '2px solid #fff', borderRadius: '8px', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', lineHeight: '1', color: '#fff' }}>×</button>
            </div>
            <div className="modal-body">
              {selectedQuery && (
                <div>
                  {/* User Information Card */}
                  <div className="p-3 rounded-3 mb-4" style={{ background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.08) 0%, rgba(118, 75, 162, 0.08) 100%)', border: '1px solid rgba(102, 126, 234, 0.2)' }}>
                    <div className="d-flex align-items-center gap-3">
                      <div className="user-avatar" style={{ width: '56px', height: '56px', fontSize: '1.25rem' }}>
                        {selectedQuery.user?.name?.charAt(0)?.toUpperCase() || <FiUser size={24} />}
                      </div>
                      <div>
                        <h6 className="mb-1" style={{ fontWeight: 700, color: '#1a202c' }}>
                          {selectedQuery.user?.name || 'Unknown User'}
                        </h6>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <span className="d-flex align-items-center gap-1" style={{ fontSize: '0.875rem', color: '#64748b' }}>
                            <FiMail size={14} />
                            {selectedQuery.user?.email}
                          </span>
                          {selectedQuery.user?.phone && (
                            <span className="d-flex align-items-center gap-1" style={{ fontSize: '0.875rem', color: '#64748b' }}>
                              <FiPhone size={14} />
                              {selectedQuery.user.phone}
                            </span>
                          )}
                          {selectedQuery.user?.role && (
                            <span className="badge bg-primary">{selectedQuery.user.role}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Query Info Row */}
                  <div className="row g-3 mb-4">
                    <div className="col-md-4">
                      <label className="form-label mb-1">Status</label>
                      <div>{getStatusBadge(selectedQuery.status)}</div>
                    </div>
                    {supportType === 'hospital' && (
                      <div className="col-md-4">
                        <label className="form-label mb-1">Query Type</label>
                        <div>
                          <span className={`badge ${selectedQuery.queryType === 'client_rupees' ? 'bg-warning text-dark' : 'bg-info'}`}>
                            {selectedQuery.queryType === 'client_rupees' ? '💰 Client Rupees' : '💬 Normal'}
                          </span>
                        </div>
                      </div>
                    )}
                    {supportType === 'appuser' && selectedQuery.category && (
                      <div className="col-md-4">
                        <label className="form-label mb-1">Category</label>
                        <div>
                          <span className="badge bg-secondary">
                            <FiTag size={12} className="me-1" />
                            {selectedQuery.category}
                          </span>
                        </div>
                      </div>
                    )}
                    <div className="col-md-4">
                      <label className="form-label mb-1">Submitted On</label>
                      <div className="time-badge">
                        <FiCalendar size={12} />
                        {formatDate(selectedQuery.createdAt)}
                      </div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="form-label">Subject</label>
                    <div className="p-3 rounded-3" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                      <strong style={{ color: '#1a202c' }}>{selectedQuery.subject}</strong>
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="form-label">Message</label>
                    <div className="p-3 rounded-3 bg-light" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
                      {selectedQuery.message}
                    </div>
                  </div>
                  
                  {/* Hospital/Clinic Admin Response */}
                  {supportType === 'hospital' && selectedQuery.adminResponse && (
                    <div className="mb-4">
                      <label className="form-label d-flex align-items-center gap-2">
                        <FiCheckCircle size={16} className="text-success" />
                        Admin Response
                      </label>
                      <div className="p-3 bg-success-subtle rounded-3">
                        <p className="mb-2" style={{ whiteSpace: 'pre-wrap' }}>{selectedQuery.adminResponse}</p>
                        {selectedQuery.respondedAt && (
                          <small className="text-muted d-flex align-items-center gap-1">
                            <FiClock size={12} />
                            Responded: {formatDate(selectedQuery.respondedAt)}
                          </small>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {/* App User Conversation History */}
                  {supportType === 'appuser' && selectedQuery.responses && selectedQuery.responses.length > 0 && (
                    <div className="mb-4">
                      <label className="form-label d-flex align-items-center gap-2">
                        <FiMessageSquare size={16} className="text-primary" />
                        Conversation History ({selectedQuery.responses.length})
                      </label>
                      <div className="conversation-thread" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                        {selectedQuery.responses.map((resp, index) => (
                          <div 
                            key={index} 
                            className={`conversation-message ${resp.isAdminResponse ? 'admin' : 'user'}`}
                          >
                            <div className="d-flex justify-content-between align-items-start mb-2">
                              <span className="badge" style={{ 
                                background: resp.isAdminResponse 
                                  ? 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)' 
                                  : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' 
                              }}>
                                {resp.isAdminResponse ? 'Admin' : 'User'}
                              </span>
                              <small className="text-muted">
                                {formatDate(resp.respondedAt || resp.createdAt)}
                              </small>
                            </div>
                            <p className="mb-0" style={{ color: '#475569' }}>{resp.message}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {supportType === 'appuser' && selectedQuery.adminNotes && (
                    <div className="mb-4">
                      <label className="form-label d-flex align-items-center gap-2">
                        <FiAlertCircle size={16} className="text-warning" />
                        Admin Notes (Internal)
                      </label>
                      <div className="p-3 bg-warning-subtle rounded-3">
                        <p className="mb-0">{selectedQuery.adminNotes}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" data-bs-dismiss="modal">
                <FiX size={16} className="me-2" />
                Close
              </button>
              <button 
                type="button" 
                className="btn btn-primary"
                onClick={() => {
                  handleRespondToQuery(selectedQuery);
                  document.querySelector('[data-bs-dismiss="modal"]').click();
                }}
              >
                <FiSend size={16} className="me-2" />
                Respond to Query
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Response Modal - Enhanced Design */}
      {showResponseModal && selectedQuery && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable" style={{ maxHeight: '90vh' }}>
            <div className="modal-content" style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
              <div className="modal-header" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white', flexShrink: 0 }}>
                <h5 className="modal-title d-flex align-items-center gap-2" style={{ color: 'white' }}>
                  <FiSend size={20} />
                  Respond to Query
                </h5>
                <button 
                  type="button" 
                  onClick={() => setShowResponseModal(false)}
                  style={{ background: 'rgba(255,255,255,0.2)', border: '2px solid #fff', borderRadius: '8px', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', lineHeight: '1', color: '#fff' }}
                >×</button>
              </div>
              <form onSubmit={handleSubmitResponse} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                <div className="modal-body" style={{ flex: 1, overflowY: 'auto' }}>
                  {/* Query Preview Card */}
                  <div className="p-3 rounded-3 mb-4" style={{ background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.08) 0%, rgba(118, 75, 162, 0.08) 100%)', border: '1px solid rgba(102, 126, 234, 0.2)' }}>
                    <div className="d-flex align-items-start gap-3">
                      <div className="user-avatar" style={{ width: '48px', height: '48px', fontSize: '1.1rem' }}>
                        {selectedQuery.user?.name?.charAt(0)?.toUpperCase() || <FiUser size={20} />}
                      </div>
                      <div className="flex-grow-1">
                        <h6 className="mb-1" style={{ fontWeight: 700, color: '#1a202c' }}>
                          {selectedQuery.subject}
                        </h6>
                        <p className="mb-0" style={{ color: '#64748b', fontSize: '0.875rem' }}>
                          From: {selectedQuery.user?.name} • {selectedQuery.user?.email}
                        </p>
                      </div>
                      {getStatusBadge(selectedQuery.status)}
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="form-label">User's Message</label>
                    <div className="p-3 rounded-3 bg-light" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7, maxHeight: '150px', overflowY: 'auto' }}>
                      {selectedQuery.message}
                    </div>
                  </div>
                  
                  <div className="mb-4">
                    <label className="form-label d-flex align-items-center gap-2">
                      <FiEdit3 size={16} />
                      Update Status <span className="text-danger">*</span>
                    </label>
                    <select
                      className="form-select"
                      value={responseData.status}
                      onChange={(e) => setResponseData({ ...responseData, status: e.target.value })}
                      required
                    >
                      <option value="pending">⏳ Pending - Awaiting action</option>
                      <option value="in-progress">🔄 In Progress - Working on it</option>
                      <option value="resolved">✅ Resolved - Issue addressed</option>
                      <option value="cancelled">❌ Cancelled - Query cancelled</option>
                    </select>
                    <small className="text-muted mt-2 d-block">
                      {responseData.status === 'pending' && '⏳ User will see query is still waiting for response'}
                      {responseData.status === 'in-progress' && '🔄 User will see you are actively working on their query'}
                      {responseData.status === 'resolved' && '✅ User will be notified that their query has been addressed'}
                      {responseData.status === 'cancelled' && '❌ Query will be marked as cancelled'}
                    </small>
                  </div>

                  {/* Smart Tip Alert */}
                  {selectedQuery.status === 'pending' && responseData.adminResponse && (
                    <div className="alert alert-info mb-4">
                      <div className="d-flex align-items-center gap-2">
                        <FiAlertCircle size={18} />
                        <div>
                          <strong>💡 Tip:</strong> Since you're providing a response, consider marking the status as "Resolved" or "In Progress"
                        </div>
                      </div>
                    </div>
                  )}

                  {supportType === 'hospital' ? (
                    <div className="mb-4">
                      <label className="form-label d-flex align-items-center gap-2">
                        <FiSend size={16} />
                        Admin Response <span className="text-danger">*</span>
                      </label>
                      <textarea
                        className="form-control"
                        rows={6}
                        placeholder="Type your response here... Be professional and helpful."
                        value={responseData.adminResponse}
                        onChange={(e) => setResponseData({ ...responseData, adminResponse: e.target.value })}
                        required
                        style={{ resize: 'vertical', minHeight: '120px' }}
                      />
                      <small className="text-muted mt-2 d-block">
                        <FiAlertCircle size={12} className="me-1" />
                        This response will be visible to the user
                      </small>
                    </div>
                  ) : (
                    <>
                      <div className="mb-4">
                        <label className="form-label d-flex align-items-center gap-2">
                          <FiSend size={16} />
                          Response to User <span className="text-danger">*</span>
                        </label>
                        <textarea
                          className="form-control"
                          rows={5}
                          placeholder="Type your response to the user... Be clear and helpful."
                          value={responseData.response}
                          onChange={(e) => setResponseData({ ...responseData, response: e.target.value })}
                          required
                          style={{ resize: 'vertical', minHeight: '120px' }}
                        />
                        <small className="text-muted mt-2 d-block">
                          <FiAlertCircle size={12} className="me-1" />
                          This will be added to the conversation and user will be notified
                        </small>
                      </div>
                      <div className="mb-4">
                        <label className="form-label d-flex align-items-center gap-2">
                          <FiEdit3 size={16} />
                          Admin Notes (Internal)
                        </label>
                        <textarea
                          className="form-control"
                          rows={3}
                          placeholder="Add internal notes for your team (not visible to user)..."
                          value={responseData.adminNotes}
                          onChange={(e) => setResponseData({ ...responseData, adminNotes: e.target.value })}
                          style={{ resize: 'vertical' }}
                        />
                        <small className="text-muted mt-2 d-block">
                          <FiAlertCircle size={12} className="me-1" />
                          These notes are for internal use only and not visible to the user
                        </small>
                      </div>
                    </>
                  )}
                </div>
                <div className="modal-footer">
                  <button 
                    type="button" 
                    className="btn btn-secondary" 
                    onClick={() => setShowResponseModal(false)}
                    disabled={submitting}
                  >
                    <FiX size={16} className="me-2" />
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="btn btn-primary"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Submitting...
                      </>
                    ) : (
                      <>
                        <FiSend size={16} className="me-2" />
                        Submit Response
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal - Enhanced Design */}
      {showDeleteModal && selectedQuery && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header" style={{ background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.08) 0%, rgba(220, 38, 38, 0.08) 100%)' }}>
                <h5 className="modal-title d-flex align-items-center gap-2" style={{ color: '#dc2626' }}>
                  <FiAlertCircle size={20} />
                  Confirm Delete
                </h5>
                <button 
                  type="button" 
                  onClick={() => setShowDeleteModal(false)}
                  style={{ background: '#e2e8f0', border: 'none', borderRadius: '8px', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', lineHeight: '1' }}
                >×</button>
              </div>
              <div className="modal-body">
                <div className="text-center mb-4">
                  <div className="mx-auto mb-3" style={{ 
                    width: '80px', 
                    height: '80px', 
                    borderRadius: '50%', 
                    background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(220, 38, 38, 0.1) 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <FiTrash2 size={36} style={{ color: '#dc2626' }} />
                  </div>
                  <h5 style={{ color: '#1a202c', fontWeight: 700 }}>Delete this query?</h5>
                  <p className="text-muted mb-0">This action cannot be undone.</p>
                </div>
                
                <div className="p-3 rounded-3 mb-3" style={{ background: '#fef2f2', border: '1px solid #fecaca' }}>
                  <div className="d-flex align-items-start gap-2 mb-2">
                    <FiMessageSquare size={16} style={{ color: '#dc2626', marginTop: '2px' }} />
                    <div>
                      <strong style={{ color: '#991b1b' }}>Subject:</strong>
                      <p className="mb-0" style={{ color: '#7f1d1d' }}>{selectedQuery.subject}</p>
                    </div>
                  </div>
                  <div className="d-flex align-items-start gap-2">
                    <FiUser size={16} style={{ color: '#dc2626', marginTop: '2px' }} />
                    <div>
                      <strong style={{ color: '#991b1b' }}>User:</strong>
                      <p className="mb-0" style={{ color: '#7f1d1d' }}>{selectedQuery.user?.name}</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowDeleteModal(false)}
                  disabled={submitting}
                >
                  <FiX size={16} className="me-2" />
                  Cancel
                </button>
                <button 
                  type="button" 
                  className="btn btn-danger"
                  onClick={confirmDeleteQuery}
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Deleting...
                    </>
                  ) : (
                    <>
                      <FiTrash2 size={16} className="me-2" />
                      Yes, Delete Query
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Support;
