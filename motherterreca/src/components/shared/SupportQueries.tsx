import { useState, useEffect } from 'react';
import axios from 'axios';

interface Query {
  _id: string;
  subject: string;
  message: string;
  queryType: 'normal' | 'client_rupees';
  status: 'pending' | 'in-progress' | 'resolved' | 'cancelled';
  adminResponse?: string;
  respondedAt?: string;
  createdAt: string;
  updatedAt: string;
}

const SupportQueries = () => {
  const [queries, setQueries] = useState<Query[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    subject: '',
    message: '',
    queryType: 'normal' as 'normal' | 'client_rupees'
  });
  const [selectedQuery, setSelectedQuery] = useState<Query | null>(null);
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    fetchQueries();
  }, []);

  const fetchQueries = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `${import.meta.env.VITE_API_URL}/support/queries`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setQueries(response.data.data);
      }
    } catch (error: any) {
      console.error('Error fetching queries:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.subject.trim() || !formData.message.trim()) {
      alert('Please fill in all fields');
      return;
    }

    try {
      setSubmitting(true);
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/support/queries`,
        formData,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        alert('Query submitted successfully!');
        setFormData({ subject: '', message: '', queryType: 'normal' });
        setShowForm(false);
        fetchQueries();
      }
    } catch (error: any) {
      console.error('Error submitting query:', error);
      alert(error.response?.data?.message || 'Error submitting query');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusStyles = (status: string) => {
    const styles: Record<string, { bg: string; color: string; label: string; icon: string }> = {
      pending: { bg: '#fef3c7', color: '#b45309', label: 'Pending', icon: '⏳' },
      'in-progress': { bg: '#dbeafe', color: '#1d4ed8', label: 'In Progress', icon: '🔄' },
      resolved: { bg: '#dcfce7', color: '#15803d', label: 'Resolved', icon: '✅' },
      cancelled: { bg: '#fee2e2', color: '#dc2626', label: 'Cancelled', icon: '❌' }
    };
    return styles[status] || styles.pending;
  };

  // Priority feature removed

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Filter queries
  const filteredQueries = filterStatus === 'all' 
    ? queries 
    : queries.filter(q => q.status === filterStatus);

  // Stats
  const pendingCount = queries.filter(q => q.status === 'pending').length;
  const inProgressCount = queries.filter(q => q.status === 'in-progress').length;
  const resolvedCount = queries.filter(q => q.status === 'resolved').length;
  const cancelledCount = queries.filter(q => q.status === 'cancelled').length;

  return (
    <div style={{ fontFamily: 'Inter, system-ui, sans-serif', padding: '0.5rem' }}>
      {/* Header Section */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'flex-start',
        marginBottom: '1rem',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <h2 style={{ 
            fontSize: '1.5rem', 
            fontWeight: '700', 
            color: '#0f172a', 
            margin: 0,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <div style={{ 
              width: '40px', 
              height: '40px', 
              borderRadius: '10px', 
              background: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
            </div>
            Support Center
          </h2>
          <p style={{ fontSize: '0.875rem', color: '#64748b', margin: '0.25rem 0 0 0' }}>
            Send queries to admin and track responses
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          style={{
            padding: '0.625rem 1.25rem',
            background: showForm ? '#f1f5f9' : 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)',
            color: showForm ? '#64748b' : '#ffffff',
            border: showForm ? '1px solid #e2e8f0' : 'none',
            borderRadius: '10px',
            fontSize: '0.875rem',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            boxShadow: showForm ? 'none' : '0 4px 12px rgba(139, 92, 246, 0.3)'
          }}
        >
          {showForm ? (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
              Cancel
            </>
          ) : (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19"/>
                <line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
              New Query
            </>
          )}
        </button>
      </div>

      {/* Stats Cards */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', 
        gap: '0.75rem', 
        marginBottom: '1rem' 
      }}>
        {[
          { label: 'Pending', count: pendingCount, color: '#f97316', bg: '#fff7ed', icon: '⏳' },
          { label: 'In Progress', count: inProgressCount, color: '#3b82f6', bg: '#eff6ff', icon: '🔄' },
          { label: 'Resolved', count: resolvedCount, color: '#10b981', bg: '#ecfdf5', icon: '✅' },
          { label: 'Cancelled', count: cancelledCount, color: '#dc2626', bg: '#fef2f2', icon: '❌' }
        ].map((stat, index) => (
          <div key={index} style={{ 
            background: '#ffffff', 
            borderRadius: '12px', 
            padding: '1rem', 
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)', 
            border: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}>
            <div style={{ 
              width: '40px', 
              height: '40px', 
              borderRadius: '10px', 
              background: stat.bg,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.25rem'
            }}>
              {stat.icon}
            </div>
            <div>
              <div style={{ fontSize: '1.25rem', fontWeight: '700', color: stat.color }}>{stat.count}</div>
              <div style={{ fontSize: '0.75rem', fontWeight: '500', color: '#64748b' }}>{stat.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* New Query Form */}
      {showForm && (
        <div style={{ 
          background: '#ffffff', 
          borderRadius: '16px', 
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)', 
          border: '1px solid #e2e8f0',
          marginBottom: '1rem',
          overflow: 'hidden'
        }}>
          <div style={{ 
            padding: '1rem 1.25rem', 
            background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
              </svg>
              Submit New Query
            </h3>
          </div>
          <form onSubmit={handleSubmit} style={{ padding: '1.25rem' }}>
            {/* Query Type Selection */}
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: '600', color: '#374151', marginBottom: '0.5rem' }}>
                Query Type <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <label
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.625rem',
                    padding: '0.75rem 1rem',
                    border: formData.queryType === 'normal' ? '2px solid #8b5cf6' : '1px solid #e2e8f0',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    background: formData.queryType === 'normal' ? '#f5f3ff' : '#ffffff',
                    transition: 'all 0.2s'
                  }}
                >
                  <input
                    type="radio"
                    name="queryType"
                    value="normal"
                    checked={formData.queryType === 'normal'}
                    onChange={() => setFormData({ ...formData, queryType: 'normal' })}
                    style={{ accentColor: '#8b5cf6' }}
                  />
                  <div>
                    <div style={{ fontSize: '0.875rem', fontWeight: '600', color: formData.queryType === 'normal' ? '#6d28d9' : '#374151' }}>💬 Normal Query</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>General support question</div>
                  </div>
                </label>
                <label
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.625rem',
                    padding: '0.75rem 1rem',
                    border: formData.queryType === 'client_rupees' ? '2px solid #f59e0b' : '1px solid #e2e8f0',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    background: formData.queryType === 'client_rupees' ? '#fffbeb' : '#ffffff',
                    transition: 'all 0.2s'
                  }}
                >
                  <input
                    type="radio"
                    name="queryType"
                    value="client_rupees"
                    checked={formData.queryType === 'client_rupees'}
                    onChange={() => setFormData({ ...formData, queryType: 'client_rupees' })}
                    style={{ accentColor: '#f59e0b' }}
                  />
                  <div>
                    <div style={{ fontSize: '0.875rem', fontWeight: '600', color: formData.queryType === 'client_rupees' ? '#b45309' : '#374151' }}>💰 Client Rupees Query</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Payment / rupees related issue</div>
                  </div>
                </label>
              </div>
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: '600', color: '#374151', marginBottom: '0.5rem' }}>
                Subject <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <input
                type="text"
                placeholder="Enter query subject"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                maxLength={200}
                required
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  fontSize: '0.875rem',
                  outline: 'none',
                  transition: 'border-color 0.2s',
                  boxSizing: 'border-box'
                }}
                onFocus={(e) => e.target.style.borderColor = '#8b5cf6'}
                onBlur={(e) => e.target.style.borderColor = '#e2e8f0'}
              />
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.25rem', textAlign: 'right' }}>
                {formData.subject.length}/200 characters
              </div>
            </div>
            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: '600', color: '#374151', marginBottom: '0.5rem' }}>
                Message <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <textarea
                placeholder="Describe your query in detail..."
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                maxLength={2000}
                required
                rows={5}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  fontSize: '0.875rem',
                  outline: 'none',
                  resize: 'vertical',
                  minHeight: '120px',
                  fontFamily: 'inherit',
                  boxSizing: 'border-box'
                }}
                onFocus={(e) => e.target.style.borderColor = '#8b5cf6'}
                onBlur={(e) => e.target.style.borderColor = '#e2e8f0'}
              />
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.25rem', textAlign: 'right' }}>
                {formData.message.length}/2000 characters
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                type="submit"
                disabled={submitting}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: submitting ? '#94a3b8' : 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  cursor: submitting ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  boxShadow: '0 4px 12px rgba(139, 92, 246, 0.3)'
                }}
              >
                {submitting ? (
                  <>
                    <div style={{ width: '16px', height: '16px', border: '2px solid #ffffff', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                    Submitting...
                  </>
                ) : (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="22" y1="2" x2="11" y2="13"/>
                      <polygon points="22 2 15 22 11 13 2 9 22 2"/>
                    </svg>
                    Submit Query
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                disabled={submitting}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: '#f1f5f9',
                  color: '#64748b',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filter & Refresh Row */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '0.75rem',
        background: '#ffffff',
        padding: '0.75rem 1rem',
        borderRadius: '10px',
        border: '1px solid #e2e8f0',
        flexWrap: 'wrap',
        gap: '0.75rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.875rem', fontWeight: '500', color: '#475569' }}>Filter:</span>
          <div style={{ display: 'flex', gap: '0.375rem', flexWrap: 'wrap' }}>
            {[
              { key: 'all', label: 'All', count: queries.length },
              { key: 'pending', label: 'Pending', count: pendingCount },
              { key: 'in-progress', label: 'In Progress', count: inProgressCount },
              { key: 'resolved', label: 'Resolved', count: resolvedCount },
              { key: 'cancelled', label: 'Cancelled', count: cancelledCount }
            ].map(status => (
              <button
                key={status.key}
                onClick={() => setFilterStatus(status.key)}
                style={{
                  padding: '0.375rem 0.75rem',
                  border: filterStatus === status.key ? '2px solid #8b5cf6' : '1px solid #e2e8f0',
                  borderRadius: '6px',
                  background: filterStatus === status.key ? '#f5f3ff' : '#ffffff',
                  color: filterStatus === status.key ? '#8b5cf6' : '#64748b',
                  fontSize: '0.8125rem',
                  fontWeight: '500',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.375rem'
                }}
              >
                {status.label}
                <span style={{
                  fontSize: '0.6875rem',
                  fontWeight: '600',
                  padding: '0.125rem 0.375rem',
                  borderRadius: '9999px',
                  background: filterStatus === status.key ? '#8b5cf6' : '#e2e8f0',
                  color: filterStatus === status.key ? '#ffffff' : '#64748b'
                }}>
                  {status.count}
                </span>
              </button>
            ))}
          </div>
        </div>
        <button
          onClick={fetchQueries}
          disabled={loading}
          style={{
            padding: '0.5rem 1rem',
            background: '#f1f5f9',
            color: '#475569',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            fontSize: '0.8125rem',
            fontWeight: '500',
            cursor: loading ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.375rem'
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }}>
            <path d="M23 4v6h-6"/>
            <path d="M1 20v-6h6"/>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
          </svg>
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Query History */}
      <div style={{ 
        background: '#ffffff', 
        borderRadius: '16px', 
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)', 
        border: '1px solid #e2e8f0',
        overflow: 'hidden'
      }}>
        <div style={{ 
          padding: '1rem 1.25rem', 
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2">
              <path d="M12 8v4l3 3"/>
              <circle cx="12" cy="12" r="10"/>
            </svg>
            Query History
          </h3>
          <span style={{ fontSize: '0.8125rem', color: '#64748b' }}>
            Total: <span style={{ fontWeight: '600', color: '#0f172a' }}>{filteredQueries.length}</span> queries
          </span>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
            <div style={{ width: '40px', height: '40px', border: '3px solid #e2e8f0', borderTopColor: '#8b5cf6', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }}></div>
            Loading queries...
          </div>
        ) : filteredQueries.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
            <div style={{ 
              width: '80px', 
              height: '80px', 
              borderRadius: '50%', 
              background: '#f5f3ff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1rem',
              fontSize: '2rem'
            }}>
              💬
            </div>
            <h4 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#475569', margin: '0 0 0.5rem 0' }}>No Queries Found</h4>
            <p style={{ fontSize: '0.875rem', margin: '0 0 1rem 0' }}>
              {filterStatus === 'all' ? "You haven't submitted any queries to admin" : `No ${filterStatus} queries found`}
            </p>
            {filterStatus === 'all' && (
              <button
                onClick={() => setShowForm(true)}
                style={{
                  padding: '0.625rem 1.25rem',
                  background: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(139, 92, 246, 0.3)'
                }}
              >
                Submit Your First Query
              </button>
            )}
          </div>
        ) : (
          <div style={{ padding: '0.75rem' }}>
            {filteredQueries.map((query) => {
              const statusStyle = getStatusStyles(query.status);
              const isExpanded = selectedQuery?._id === query._id;
              
              return (
                <div 
                  key={query._id} 
                  style={{ 
                    background: isExpanded ? '#fafafa' : '#ffffff',
                    borderRadius: '12px',
                    border: isExpanded ? '2px solid #8b5cf6' : '1px solid #e2e8f0',
                    marginBottom: '0.75rem',
                    transition: 'all 0.2s ease',
                    overflow: 'hidden'
                  }}
                >
                  {/* Query Header */}
                  <div 
                    style={{ 
                      padding: '1rem 1.25rem',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '1rem'
                    }}
                    onClick={() => setSelectedQuery(isExpanded ? null : query)}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                        <h4 style={{ fontSize: '0.9375rem', fontWeight: '600', color: '#0f172a', margin: 0 }}>
                          {query.subject}
                        </h4>
                        <span style={{
                          padding: '0.25rem 0.625rem',
                          borderRadius: '9999px',
                          background: statusStyle.bg,
                          color: statusStyle.color,
                          fontSize: '0.6875rem',
                          fontWeight: '600',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem'
                        }}>
                          {statusStyle.icon} {statusStyle.label}
                        </span>
                        <span style={{
                          padding: '0.25rem 0.625rem',
                          borderRadius: '9999px',
                          background: query.queryType === 'client_rupees' ? '#fffbeb' : '#f0fdf4',
                          color: query.queryType === 'client_rupees' ? '#b45309' : '#15803d',
                          fontSize: '0.6875rem',
                          fontWeight: '600',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem'
                        }}>
                          {query.queryType === 'client_rupees' ? '💰 Client Rupees' : '💬 Normal'}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: '#64748b' }}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="12" r="10"/>
                          <path d="M12 6v6l4 2"/>
                        </svg>
                        {formatDate(query.createdAt)}
                      </div>
                    </div>
                    <button
                      style={{
                        padding: '0.5rem 1rem',
                        background: isExpanded ? '#8b5cf6' : '#f5f3ff',
                        color: isExpanded ? '#ffffff' : '#8b5cf6',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '0.75rem',
                        fontWeight: '600',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.375rem',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {isExpanded ? 'Hide' : 'View'}
                      <svg 
                        width="12" 
                        height="12" 
                        viewBox="0 0 24 24" 
                        fill="none" 
                        stroke="currentColor" 
                        strokeWidth="2"
                        style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}
                      >
                        <polyline points="6 9 12 15 18 9"/>
                      </svg>
                    </button>
                  </div>

                  {/* Expanded Details */}
                  {isExpanded && (
                    <div style={{ 
                      padding: '0 1.25rem 1.25rem 1.25rem',
                      borderTop: '1px solid #e2e8f0'
                    }}>
                      {/* Your Message */}
                      <div style={{ 
                        background: '#f8fafc', 
                        borderRadius: '10px', 
                        padding: '1rem',
                        marginTop: '1rem'
                      }}>
                        <div style={{ 
                          fontSize: '0.6875rem', 
                          fontWeight: '700', 
                          color: '#64748b', 
                          textTransform: 'uppercase', 
                          letterSpacing: '0.05em',
                          marginBottom: '0.5rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.375rem'
                        }}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                          </svg>
                          Your Message
                        </div>
                        <p style={{ 
                          margin: 0, 
                          fontSize: '0.875rem', 
                          color: '#334155', 
                          lineHeight: '1.6',
                          whiteSpace: 'pre-wrap'
                        }}>
                          {query.message}
                        </p>
                      </div>

                      {/* Admin Response */}
                      {query.adminResponse ? (
                        <div style={{ 
                          background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)', 
                          borderRadius: '10px', 
                          padding: '1rem',
                          marginTop: '0.75rem',
                          border: '1px solid #a7f3d0'
                        }}>
                          <div style={{ 
                            fontSize: '0.6875rem', 
                            fontWeight: '700', 
                            color: '#047857', 
                            textTransform: 'uppercase', 
                            letterSpacing: '0.05em',
                            marginBottom: '0.5rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.375rem'
                          }}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="2">
                              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                              <polyline points="22 4 12 14.01 9 11.01"/>
                            </svg>
                            Admin Response
                          </div>
                          <p style={{ 
                            margin: '0 0 0.75rem 0', 
                            fontSize: '0.875rem', 
                            color: '#065f46', 
                            lineHeight: '1.6',
                            whiteSpace: 'pre-wrap'
                          }}>
                            {query.adminResponse}
                          </p>
                          <div style={{ 
                            fontSize: '0.6875rem', 
                            color: '#047857',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.25rem'
                          }}>
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <circle cx="12" cy="12" r="10"/>
                              <path d="M12 6v6l4 2"/>
                            </svg>
                            Responded: {formatDate(query.respondedAt || query.updatedAt)}
                          </div>
                        </div>
                      ) : (
                        <div style={{ 
                          background: '#fff7ed', 
                          borderRadius: '10px', 
                          padding: '1rem',
                          marginTop: '0.75rem',
                          border: '1px solid #fed7aa',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.75rem'
                        }}>
                          <div style={{ 
                            width: '36px', 
                            height: '36px', 
                            borderRadius: '50%', 
                            background: '#fdba74',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '1rem'
                          }}>
                            ⏳
                          </div>
                          <div>
                            <div style={{ fontSize: '0.8125rem', fontWeight: '600', color: '#c2410c' }}>
                              Awaiting Admin Response
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#ea580c' }}>
                              We'll notify you when admin responds
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default SupportQueries;
