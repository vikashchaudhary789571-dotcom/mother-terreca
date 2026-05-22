import { useEffect, useState } from 'react';
import { appointmentAPI } from '../../config/api';
import { FiCalendar, FiClock, FiUser, FiCheckCircle, FiXCircle, FiFilter, FiSearch, FiEye, FiEdit, FiTrash2, FiRefreshCw } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const Appointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterProviderType, setFilterProviderType] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAppointments();
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm, filterStatus, filterProviderType, page]);

  const fetchStats = async () => {
    try {
      console.log('[Appointments] Fetching stats...');
      const response = await appointmentAPI.getStats();
      console.log('[Appointments] Stats response:', response.data);
      if (response.data.success) {
        setStats(response.data.data);
        console.log('[Appointments] Stats loaded successfully:', response.data.data);
      } else {
        console.warn('[Appointments] Stats fetch unsuccessful:', response.data);
      }
    } catch (error) {
      console.error('[Appointments] Failed to fetch stats:', error);
      console.error('[Appointments] Error response:', error.response?.data);
      toast.error('Failed to load appointment statistics');
    }
  };

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 20,
      };
      
      // Only add status filter if not 'all'
      if (filterStatus && filterStatus !== 'all') {
        params.status = filterStatus;
      }
      
      // Only add provider type filter if not 'all'
      if (filterProviderType && filterProviderType !== 'all') {
        params.providerType = filterProviderType;
      }
      
      // Only add search if it has value
      if (searchTerm && searchTerm.trim()) {
        params.search = searchTerm.trim();
      }
      
      console.log('[Appointments] Fetching appointments with params:', params);
      const response = await appointmentAPI.getAll(params);
      console.log('[Appointments] Full Response:', response);
      console.log('[Appointments] Response data:', response.data);
      
      if (response.data.success) {
        const appointmentsData = response.data.data || [];
        setAppointments(appointmentsData);
        setTotalPages(response.data.pages || 1);
        console.log('[Appointments] Loaded appointments count:', appointmentsData.length);
        console.log('[Appointments] Appointments data:', appointmentsData);
        
        if (appointmentsData.length === 0) {
          console.warn('[Appointments] No appointments found with current filters');
        }
      } else {
        console.warn('[Appointments] Fetch unsuccessful:', response.data);
        toast.error(response.data.message || 'Failed to fetch appointments');
      }
    } catch (error) {
      console.error('[Appointments] Error fetching appointments:', error);
      console.error('[Appointments] Error response:', error.response?.data);
      console.error('[Appointments] Error message:', error.message);
      toast.error(error.response?.data?.message || 'Failed to fetch appointments');
    } finally {
      setLoading(false);
    }
  };



  const handleUpdateStatus = async (status) => {
    if (!selectedAppointment) return;

    try {
      const response = await appointmentAPI.update(selectedAppointment._id, { status });
      if (response.data.success) {
        toast.success('Appointment status updated');
        fetchAppointments();
        fetchStats();
        setShowEditModal(false);
        setShowDetailModal(false);
        setSelectedAppointment(null);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update status');
    }
  };

  const handleDelete = async (appointmentId) => {
    if (!window.confirm('Are you sure you want to delete this appointment?')) return;

    try {
      const response = await appointmentAPI.delete(appointmentId);
      if (response.data.success) {
        toast.success('Appointment deleted successfully');
        fetchAppointments();
        fetchStats();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete appointment');
    }
  };



  const getStatusBadgeStyle = (status) => {
    const styles = {
      pending: { backgroundColor: '#FFFF00', color: '#000000' },
      confirmed: { backgroundColor: '#00FF00', color: '#000000' },
      completed: { backgroundColor: '#00FF00', color: '#000000' },
      cancelled: { backgroundColor: '#fee2e2', color: '#991b1b' },
      rescheduled: { backgroundColor: '#FFFF00', color: '#000000' },
    };
    return styles[status] || { backgroundColor: '#6c757d', color: '#ffffff' };
  };



  return (
    <div className="container-fluid p-4 animate-fadeIn">
      {/* Page Header */}
      <div className="card border-0 rounded-4 shadow-lg mb-4 text-white" style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' }}>
        <div className="card-body p-4">
          <div className="d-flex justify-content-between align-items-center">
            <div>
              <h1 className="h2 fw-bold mb-2 d-flex align-items-center gap-2">
                <FiCalendar size={32} />
                Appointments
              </h1>
              <p className="mb-0 opacity-75">Manage all appointments</p>
            </div>
            <button 
              onClick={() => {
                fetchAppointments();
                fetchStats();
                toast.success('Refreshed!');
              }}
              className="btn btn-light btn-lg rounded-3 d-flex align-items-center gap-2"
              disabled={loading}
            >
              <FiRefreshCw size={20} className={loading ? 'spin' : ''} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="row g-0 mb-4">
          <div className="col-md-3">
            <div className="card border-0 rounded-3 h-100 shadow-sm" style={{ background: '#8b5cf6' }}>
              <div className="card-body p-3">
                <div className="d-flex align-items-center gap-2">
                  <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: '45px', height: '45px', background: 'rgba(255,255,255,0.25)' }}>
                    <FiCalendar size={24} className="text-white" />
                  </div>
                  <div>
                    <h3 className="fw-bold mb-0 text-white">{stats.total || 0}</h3>
                    <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Total Appointments</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="card border-0 rounded-3 h-100 shadow-sm" style={{ background: '#06b6d4' }}>
              <div className="card-body p-3">
                <div className="d-flex align-items-center gap-2">
                  <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: '45px', height: '45px', background: 'rgba(255,255,255,0.25)' }}>
                    <FiClock size={24} className="text-white" />
                  </div>
                  <div>
                    <h3 className="fw-bold mb-0 text-white">{stats.today || 0}</h3>
                    <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Today's Appointments</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="card border-0 rounded-3 h-100 shadow-sm" style={{ background: '#f59e0b' }}>
              <div className="card-body p-3">
                <div className="d-flex align-items-center gap-2">
                  <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: '45px', height: '45px', background: 'rgba(255,255,255,0.25)' }}>
                    <FiClock size={24} className="text-white" />
                  </div>
                  <div>
                    <h3 className="fw-bold mb-0 text-white">{stats.pending || 0}</h3>
                    <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Pending Appointments</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="card border-0 rounded-3 h-100 shadow-sm" style={{ background: '#10b981' }}>
              <div className="card-body p-3">
                <div className="d-flex align-items-center gap-2">
                  <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: '45px', height: '45px', background: 'rgba(255,255,255,0.25)' }}>
                    <FiCheckCircle size={24} className="text-white" />
                  </div>
                  <div>
                    <h3 className="fw-bold mb-0 text-white">{stats.completed || 0}</h3>
                    <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Completed Appointments</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filter Card */}
      <div className="card border-0 shadow-lg rounded-4 mb-4 hover-lift">
        <div className="card-body p-4">
          <div className="row g-3">
            <div className="col-md-4">
              <div className="d-flex align-items-center gap-3">
                <FiSearch size={20} className="text-muted" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by patient, doctor, provider..."
                  className="form-control form-control-lg border-0 bg-light rounded-3"
                />
              </div>
            </div>
            <div className="col-md-4">
              <div className="d-flex align-items-center gap-3">
                <FiFilter size={20} className="text-muted" />
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="form-select form-select-lg border-0 bg-light rounded-3"
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="rescheduled">Rescheduled</option>
                </select>
              </div>
            </div>
            <div className="col-md-4">
              <div className="d-flex align-items-center gap-3">
                <FiFilter size={20} className="text-muted" />
                <select
                  value={filterProviderType}
                  onChange={(e) => setFilterProviderType(e.target.value)}
                  className="form-select form-select-lg border-0 bg-light rounded-3"
                >
                  <option value="all">All Providers</option>
                  <option value="hospital">Hospital</option>
                  <option value="clinic">Clinic</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Appointments Table */}
      <div className="card border-0 shadow-sm rounded-4">
        <div className="card-body p-0">
          <div className="table-responsive" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <table className="table table-hover align-middle mb-0" style={{ minWidth: '1200px' }}>
              <thead style={{ backgroundColor: '#f8f9fa', position: 'sticky', top: 0, zIndex: 10 }}>
                <tr>
                  <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border-0" style={{ whiteSpace: 'nowrap' }}>S.No</th>
                  <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border-0" style={{ minWidth: '180px' }}>Patient</th>
                  <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border-0" style={{ minWidth: '180px' }}>Hospital/Clinic</th>
                  <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border-0" style={{ minWidth: '150px' }}>Doctor</th>
                  <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border-0" style={{ minWidth: '130px', whiteSpace: 'nowrap' }}>Booked With</th>
                  <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border-0" style={{ minWidth: '150px', whiteSpace: 'nowrap' }}>Date & Time</th>
                  <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border-0" style={{ minWidth: '100px', whiteSpace: 'nowrap' }}>Type</th>
                  <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border-0" style={{ minWidth: '100px', whiteSpace: 'nowrap' }}>Status</th>
                  <th className="py-3 px-4 fw-semibold text-uppercase small text-muted border-0 text-center" style={{ minWidth: '80px', whiteSpace: 'nowrap' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="9" className="text-center py-5">
                      <div className="spinner-border text-primary" role="status">
                        <span className="visually-hidden">Loading...</span>
                      </div>
                      <p className="text-muted mt-2 mb-0">Loading appointments...</p>
                    </td>
                  </tr>
                ) : appointments.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="text-center py-5 text-muted">
                      <FiCalendar size={48} className="mb-3 opacity-50" />
                      <p className="mb-0">No appointments found</p>
                      <p className="small mb-0">
                        {searchTerm || filterStatus !== 'all' 
                          ? 'Try adjusting your filters or search term' 
                          : 'No appointments have been created yet'}
                      </p>
                    </td>
                  </tr>
                ) : (
                  appointments.map((appointment, index) => (
                    <tr key={appointment._id}>
                      <td className="px-4 py-3" style={{ whiteSpace: 'nowrap' }}>
                        <div className="fw-semibold">{(page - 1) * 20 + index + 1}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="d-flex align-items-center gap-2">
                          <div 
                            className="rounded-circle bg-white d-flex align-items-center justify-content-center"
                            style={{ width: '36px', height: '36px', minWidth: '36px', border: '1px solid #dee2e6' }}
                          >
                            <FiUser size={18} className="text-primary" />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div className="fw-semibold" style={{ whiteSpace: 'nowrap' }}>{appointment.patient?.name || appointment.patientName || 'N/A'}</div>
                            <div className="small text-truncate" style={{ color: '#0066cc', fontFamily: 'monospace', maxWidth: '150px' }}>
                              {appointment.patient?.referralCode || ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="fw-semibold" style={{ whiteSpace: 'nowrap' }}>{appointment.provider?.businessName || appointment.provider?.name || 'N/A'}</div>
                        <div className="small text-muted">
                          {appointment.provider?.role === 'hospital' ? 'Hospital' : 
                           appointment.provider?.role === 'clinic' ? 'Clinic' : 'Provider'}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="fw-semibold" style={{ whiteSpace: 'nowrap' }}>{appointment.doctorName || 'N/A'}</div>
                        <div className="small text-muted text-truncate" style={{ maxWidth: '130px' }}>{appointment.department || ''}</div>
                      </td>
                      <td className="px-4 py-3" style={{ whiteSpace: 'nowrap' }}>
                        {(() => {
                          const type = appointment.provider?.role || appointment.bookingType || 'hospital';
                          return (
                            <span className={`badge ${
                              type === 'doctor' ? 'bg-info' :
                              type === 'clinic' ? 'bg-success' :
                              type === 'hospital' ? 'bg-primary' :
                              'bg-secondary'
                            }`}>
                              {type === 'doctor' ? 'Direct Doctor' :
                               type === 'clinic' ? 'Clinic' :
                               type === 'hospital' ? 'Hospital' :
                               'N/A'}
                            </span>
                          );
                        })()}
                      </td>
                      <td className="px-4 py-3" style={{ whiteSpace: 'nowrap' }}>
                        <div className="fw-semibold">
                          {appointment.appointmentDate ? format(new Date(appointment.appointmentDate), 'MMM dd, yyyy') : 'N/A'}
                        </div>
                        <div className="small text-muted">{appointment.timeSlot || appointment.appointmentTime || 'N/A'}</div>
                      </td>
                      <td className="px-4 py-3" style={{ whiteSpace: 'nowrap' }}>
                        <span className={`badge ${
                          appointment.appointmentType === 'Emergency' ? 'bg-danger' :
                          appointment.appointmentType === 'Online' ? 'bg-info' :
                          'bg-primary'
                        }`}>
                          {appointment.appointmentType || 'OPD'}
                        </span>
                      </td>
                      <td className="px-4 py-3" style={{ whiteSpace: 'nowrap' }}>
                        <span className="badge px-3 py-2" style={getStatusBadgeStyle(appointment.status)}>
                          {appointment.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center" style={{ whiteSpace: 'nowrap' }}>
                        <button
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => {
                            setSelectedAppointment(appointment);
                            setShowDetailModal(true);
                          }}
                          title="View Details"
                        >
                          <FiEye size={16} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Pagination */}
      {!loading && appointments.length > 0 && totalPages > 1 && (
        <div className="d-flex justify-content-center mt-4">
          <nav>
            <ul className="pagination">
              <li className={`page-item ${page === 1 ? 'disabled' : ''}`}>
                <button 
                  className="page-link" 
                  onClick={() => setPage(page - 1)}
                  disabled={page === 1}
                >
                  Previous
                </button>
              </li>
              {[...Array(totalPages)].map((_, index) => (
                <li key={index + 1} className={`page-item ${page === index + 1 ? 'active' : ''}`}>
                  <button 
                    className="page-link" 
                    onClick={() => setPage(index + 1)}
                  >
                    {index + 1}
                  </button>
                </li>
              ))}
              <li className={`page-item ${page === totalPages ? 'disabled' : ''}`}>
                <button 
                  className="page-link" 
                  onClick={() => setPage(page + 1)}
                  disabled={page === totalPages}
                >
                  Next
                </button>
              </li>
            </ul>
          </nav>
        </div>
      )}

      {/* Appointment Details Modal */}
      {showDetailModal && selectedAppointment && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} onClick={() => setShowDetailModal(false)}>
          <div className="modal-dialog modal-dialog-centered modal-lg" style={{ maxWidth: '90%', margin: 'clamp(10px, 3vw, 30px) auto' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-content border-0 shadow-lg rounded-4">
              <div className="modal-header border-0 position-sticky" style={{ backgroundColor: '#d97706', padding: 'clamp(1rem, 3vw, 2rem) clamp(1rem, 2vw, 1.5rem)', minHeight: '60px', top: 0, zIndex: 1040 }}>
                <h5 style={{ color: '#000000', fontWeight: 'bold', fontSize: 'clamp(1rem, 3vw, 1.25rem)', margin: 0 }}>Appointment Details</h5>
                <button 
                  type="button" 
                  className="btn btn-sm position-absolute"
                  onClick={() => setShowDetailModal(false)}
                  style={{ 
                    top: '15px',
                    right: '15px',
                    width: '35px',
                    height: '35px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '20px',
                    fontWeight: 'bold',
                    padding: 0,
                    lineHeight: 1,
                    zIndex: 1050,
                    backgroundColor: '#0d6efd',
                    color: '#ffffff',
                    border: 'none'
                  }}
                >
                  ×
                </button>
              </div>

              <div className="modal-body p-0">
                {/* Patient Information Table */}
                <div className="mb-0">
                  <div className="px-3 px-md-4 py-2 py-md-3 border-bottom" style={{ backgroundColor: '#4f46e5' }}>
                    <h6 className="mb-0 fw-bold text-white" style={{ fontSize: 'clamp(0.85rem, 2.5vw, 1rem)' }}>
                      <FiUser className="me-2" />
                      Patient Information
                    </h6>
                  </div>
                  <div className="table-responsive">
                    <table className="table table-bordered mb-0" style={{ fontSize: 'clamp(0.75rem, 2vw, 0.9rem)' }}>
                      <tbody>
                        <tr>
                          <td className="bg-light fw-semibold" style={{ width: '30%' }}>Patient Name</td>
                          <td>{selectedAppointment.patient?.name || selectedAppointment.patientName || 'N/A'}</td>
                        </tr>
                        <tr>
                          <td className="bg-light fw-semibold">Referral Code</td>
                          <td>
                            <code className="badge bg-primary">{selectedAppointment.patient?.referralCode || 'N/A'}</code>
                          </td>
                        </tr>
                        <tr>
                          <td className="bg-light fw-semibold">Phone</td>
                          <td className="text-break">{selectedAppointment.patient?.phone || selectedAppointment.patientPhone || 'N/A'}</td>
                        </tr>
                        <tr>
                          <td className="bg-light fw-semibold">Email</td>
                          <td className="text-break">{selectedAppointment.patient?.email || 'N/A'}</td>
                        </tr>
                        <tr>
                          <td className="bg-light fw-semibold">Gender</td>
                          <td className="text-capitalize">{selectedAppointment.patientGender || 'N/A'}</td>
                        </tr>
                        <tr>
                          <td className="bg-light fw-semibold">Age</td>
                          <td>{selectedAppointment.patientAge || 'N/A'}</td>
                        </tr>
                        {selectedAppointment.patientWeight && (
                          <tr>
                            <td className="bg-light fw-semibold">Weight</td>
                            <td>{selectedAppointment.patientWeight} kg</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Provider Information Table */}
                <div className="mb-0">
                  <div className="px-4 py-3 border-bottom border-top" style={{ backgroundColor: '#10b981' }}>
                    <h6 className="mb-0 fw-bold text-white">
                      <FiCalendar className="me-2" />
                      Provider Information
                    </h6>
                  </div>
                  <table className="table table-bordered mb-0">
                    <tbody>
                      <tr>
                        <td className="bg-light fw-semibold" style={{ width: '30%' }}>Provider Name</td>
                        <td>{selectedAppointment.provider?.businessName || selectedAppointment.provider?.name || 'N/A'}</td>
                      </tr>
                      <tr>
                        <td className="bg-light fw-semibold">Provider Type</td>
                        <td>
                          <span className="badge bg-info text-capitalize">
                            {selectedAppointment.provider?.role || 'N/A'}
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td className="bg-light fw-semibold">Phone</td>
                        <td>{selectedAppointment.provider?.phone || 'N/A'}</td>
                      </tr>
                      <tr>
                        <td className="bg-light fw-semibold">Email</td>
                        <td>{selectedAppointment.provider?.email || 'N/A'}</td>
                      </tr>
                      {selectedAppointment.provider?.city && (
                        <tr>
                          <td className="bg-light fw-semibold">Location</td>
                          <td>{selectedAppointment.provider.city}, {selectedAppointment.provider.state || ''}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Appointment Details Table */}
                <div className="mb-0">
                  <div className="px-4 py-3 border-bottom border-top" style={{ backgroundColor: '#3b82f6' }}>
                    <h6 className="mb-0 fw-bold text-white">
                      <FiClock className="me-2" />
                      Appointment Details
                    </h6>
                  </div>
                  <table className="table table-bordered mb-0">
                    <tbody>
                      <tr>
                        <td className="bg-light fw-semibold" style={{ width: '30%' }}>Doctor Name</td>
                        <td>{selectedAppointment.doctorName || 'N/A'}</td>
                      </tr>
                      <tr>
                        <td className="bg-light fw-semibold">Department</td>
                        <td>{selectedAppointment.department || 'N/A'}</td>
                      </tr>
                      <tr>
                        <td className="bg-light fw-semibold">Appointment Date</td>
                        <td>
                          {selectedAppointment.appointmentDate 
                            ? format(new Date(selectedAppointment.appointmentDate), 'MMMM dd, yyyy (EEEE)')
                            : 'N/A'}
                        </td>
                      </tr>
                      <tr>
                        <td className="bg-light fw-semibold">Time Slot</td>
                        <td className="fw-semibold text-primary">{selectedAppointment.timeSlot || selectedAppointment.appointmentTime || 'N/A'}</td>
                      </tr>
                      <tr>
                        <td className="bg-light fw-semibold">Appointment Type</td>
                        <td>
                          <span className={`badge ${
                            selectedAppointment.appointmentType === 'Emergency' ? 'bg-danger' :
                            selectedAppointment.appointmentType === 'Online' ? 'bg-info' :
                            'bg-primary'
                          }`}>
                            {selectedAppointment.appointmentType || 'OPD'}
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td className="bg-light fw-semibold">Status</td>
                        <td>
                          <span className="badge px-3 py-2" style={getStatusBadgeStyle(selectedAppointment.status)}>
                            {selectedAppointment.status}
                          </span>
                        </td>
                      </tr>
                      {selectedAppointment.consultationFee && (
                        <tr>
                          <td className="bg-light fw-semibold">Consultation Fee</td>
                          <td className="fw-bold text-success">₹{selectedAppointment.consultationFee}</td>
                        </tr>
                      )}
                      {selectedAppointment.paymentStatus && (
                        <tr>
                          <td className="bg-light fw-semibold">Payment Status</td>
                          <td className="text-capitalize">{selectedAppointment.paymentStatus}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Medical Information Table */}
                {(selectedAppointment.symptoms || selectedAppointment.problem || selectedAppointment.notes || 
                  selectedAppointment.diagnosis || selectedAppointment.prescription) && (
                  <div className="mb-0">
                    <div className="px-4 py-3 border-bottom border-top" style={{ backgroundColor: '#f59e0b' }}>
                      <h6 className="mb-0 fw-bold text-white">
                        <FiEdit className="me-2" />
                        Medical Information
                      </h6>
                    </div>
                    <table className="table table-bordered mb-0">
                      <tbody>
                        {selectedAppointment.symptoms && (
                          <tr>
                            <td className="bg-light fw-semibold" style={{ width: '30%' }}>Symptoms</td>
                            <td>{selectedAppointment.symptoms}</td>
                          </tr>
                        )}
                        {selectedAppointment.problem && (
                          <tr>
                            <td className="bg-light fw-semibold">Problem/Reason</td>
                            <td>{selectedAppointment.problem}</td>
                          </tr>
                        )}
                        {selectedAppointment.notes && (
                          <tr>
                            <td className="bg-light fw-semibold">Notes</td>
                            <td>{selectedAppointment.notes}</td>
                          </tr>
                        )}
                        {selectedAppointment.diagnosis && (
                          <tr>
                            <td className="bg-light fw-semibold">Diagnosis</td>
                            <td>{selectedAppointment.diagnosis}</td>
                          </tr>
                        )}
                        {selectedAppointment.prescription && (
                          <tr>
                            <td className="bg-light fw-semibold">Prescription</td>
                            <td>{selectedAppointment.prescription}</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Cancellation Information */}
                {selectedAppointment.status === 'cancelled' && selectedAppointment.cancellationReason && (
                  <div className="mb-0">
                    <div className="bg-danger bg-opacity-10 px-4 py-2 border-bottom border-top">
                      <h6 className="mb-0 fw-bold text-danger">
                        <FiXCircle className="me-2" />
                        Cancellation Information
                      </h6>
                    </div>
                    <table className="table table-bordered mb-0">
                      <tbody>
                        <tr>
                          <td className="bg-light fw-semibold" style={{ width: '30%' }}>Cancellation Reason</td>
                          <td>{selectedAppointment.cancellationReason}</td>
                        </tr>
                        {selectedAppointment.cancelledBy && (
                          <tr>
                            <td className="bg-light fw-semibold">Cancelled By</td>
                            <td className="text-capitalize">{selectedAppointment.cancelledBy}</td>
                          </tr>
                        )}
                        {selectedAppointment.cancelledAt && (
                          <tr>
                            <td className="bg-light fw-semibold">Cancelled At</td>
                            <td>{format(new Date(selectedAppointment.cancelledAt), 'MMM dd, yyyy HH:mm')}</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="modal-footer border-0">
                <button onClick={() => setShowDetailModal(false)} className="btn btn-secondary px-4 rounded-3">
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Appointments;
