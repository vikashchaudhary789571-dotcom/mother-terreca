import React, { useState, useEffect } from 'react';
import { appointmentAPI, specializationAPI, authAPI } from '../../utils/api';
import './AppointmentScheduler.css';

interface Appointment {
  _id: string;
  patient?: {
    _id: string;
    name: string;
    phone: string;
    referralCode?: string;
  };
  patientName?: string;
  patientPhone?: string;
  patientAge?: number;
  patientGender?: string;
  referralCode?: string;
  appointmentDate: string;
  timeSlot: string;
  doctorName?: string;
  doctorId?: string;
  department?: string;
  consultationFee?: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'rescheduled';
  symptoms?: string;
  problem?: string;
  notes?: string;
  consultationFee?: number;
}

interface AppointmentSchedulerProps {
  providerId?: string;
  onAppointmentBooked?: (appointment: Appointment) => void;
}

const AppointmentScheduler: React.FC<AppointmentSchedulerProps> = ({
  providerId,
  onAppointmentBooked
}) => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [rescheduleData, setRescheduleData] = useState({ appointmentDate: '', timeSlot: '' });
  const [rescheduling, setRescheduling] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [stats, setStats] = useState<any>(null);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [specializations, setSpecializations] = useState<any[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [loadingSpecializations, setLoadingSpecializations] = useState(false);
  
  const [formData, setFormData] = useState({
    patientName: '',
    patientPhone: '',
    patientEmail: '',
    appointmentDate: new Date().toISOString().split('T')[0],
    timeSlot: '',
    doctorName: '',
    doctorId: '',
    department: '',
    symptoms: '',
    notes: '',
    consultationFee: 0
  });

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchAppointments();
    fetchStats();
    fetchDoctors();
    fetchSpecializations();
  }, [filterStatus, selectedDate]);

  // Update stats when appointments change
  useEffect(() => {
    // keep stats in sync when appointments change
    if (appointments.length > 0 && stats) {
      setStats({ ...stats });
    }
  }, [appointments]);

  const fetchAppointments = async () => {
    setLoading(true);
    setError('');
    
    try {
      const params: any = { limit: 1000 };
      if (filterStatus) params.status = filterStatus;
      if (selectedDate) {
        params.from = selectedDate;
        params.to = selectedDate;
      }
      
      const response = await appointmentAPI.getProviderAppointments(params);
      
      if (response?.data?.success && Array.isArray(response.data.data)) {
        setAppointments(response.data.data);
      } else {
        setAppointments([]);
        setError('Failed to load appointments');
      }
    } catch (err: any) {
      setAppointments([]);
      setError(err?.response?.data?.message || 'Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    console.log('📊 Fetching appointment stats...');
    try {
      const response = await appointmentAPI.getProviderStats();
      console.log('📥 Stats Response:', response.data);
      if (response.data.success) {
        console.log('✅ Stats loaded:', response.data.data);
        const statsData = response.data.data;
        
        setStats(statsData);
        
      }
    } catch (err: any) {
      console.error('❌ Error fetching stats:', err);
      console.error('Error details:', {
        message: err.message,
        response: err.response?.data,
        status: err.response?.status
      });
    }
  };

  const fetchDoctors = async () => {
    setLoadingDoctors(true);
    try {
      const response = await authAPI.getDoctors();
      if (response.data.success) {
        setDoctors(response.data.data || []);
      }
    } catch (err: any) {
      console.error('❌ Error fetching doctors:', err);
    } finally {
      setLoadingDoctors(false);
    }
  };

  const fetchSpecializations = async () => {
    setLoadingSpecializations(true);
    try {
      const response = await specializationAPI.getAllSpecializations();
      if (response.data.success) {
        setSpecializations(response.data.data || []);
      }
    } catch (err: any) {
      console.error('❌ Error fetching specializations:', err);
    } finally {
      setLoadingSpecializations(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    // Auto-fill doctor details when doctor is selected by ID
    if (name === 'doctorId') {
      const selectedDoctor = doctors.find((doc: any) => doc._id === value);
      if (selectedDoctor) {
        setFormData(prev => ({ 
          ...prev, 
          doctorId: value,
          doctorName: selectedDoctor.name,
          department: selectedDoctor.specialization?.name || selectedDoctor.designation || '',
          consultationFee: selectedDoctor.consultationFee || 0
        }));
        return;
      }
    }
    
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const response = await appointmentAPI.createByProvider(formData);
      
      if (response.data.success) {
        console.log('✅ Appointment created:', response.data.data);
        setShowBookingModal(false);
        setFormData({
          patientName: '',
          patientPhone: '',
          patientEmail: '',
          appointmentDate: new Date().toISOString().split('T')[0],
          timeSlot: '',
          doctorName: '',
          doctorId: '',
          department: '',
          symptoms: '',
          notes: '',
          consultationFee: 0
        });
        fetchAppointments();
        fetchStats();
        
        if (onAppointmentBooked) {
          onAppointmentBooked(response.data.data);
        }
      }
    } catch (err: any) {
      console.error('Error creating appointment:', err);
      setError(err.response?.data?.message || 'Failed to create appointment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    setUpdatingStatus(id);
    try {
      console.log('🔄 Updating status to:', newStatus);
      const response = await appointmentAPI.updateStatus(id, { status: newStatus });
      
      if (response.data.success) {
        console.log('✅ Status updated successfully');
        await fetchAppointments();
        await fetchStats();
      }
    } catch (err: any) {
      console.error('❌ Error updating status:', err);
      setError(err.response?.data?.message || 'Failed to update status');
    } finally {
      setUpdatingStatus(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this appointment?')) return;
    
    try {
      const response = await appointmentAPI.delete(id);
      
      if (response.data.success) {
        console.log('✅ Appointment deleted');
        fetchAppointments();
        fetchStats();
      }
    } catch (err: any) {
      console.error('Error deleting appointment:', err);
      setError(err.response?.data?.message || 'Failed to delete appointment');
    }
  };

  const openRescheduleModal = (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setRescheduleData({
      appointmentDate: appointment.appointmentDate,
      timeSlot: (appointment as any).timeSlot || (appointment as any).appointmentTime || ''
    });
    setShowRescheduleModal(true);
  };

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppointment) return;

    setRescheduling(true);
    setError('');

    try {
      const response = await appointmentAPI.reschedule(selectedAppointment._id, rescheduleData);
      
      if (response.data.success) {
        console.log('✅ Appointment rescheduled:', response.data.data);
        setShowRescheduleModal(false);
        setSelectedAppointment(null);
        setRescheduleData({ appointmentDate: '', timeSlot: '' });
        fetchAppointments();
        fetchStats();
      }
    } catch (err: any) {
      console.error('❌ Error rescheduling appointment:', err);
      setError(err.response?.data?.message || 'Failed to reschedule appointment');
    } finally {
      setRescheduling(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: '#f39c12',
      confirmed: '#3498db',
      completed: '#2ecc71',
      cancelled: '#e74c3c'
    };
    return colors[status] || '#95a5a6';
  };

  const formatTime = (time: string) => {
    return time;
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const getPatientName = (appointment: Appointment) => {
    return appointment.patientName || appointment.patient?.name || 'N/A';
  };

  const getPatientPhone = (appointment: Appointment) => {
    return appointment.patientPhone || appointment.patient?.phone || 'N/A';
  };

  console.log('🎨 [RENDER] AppointmentScheduler rendering:', {
    loading,
    appointmentsCount: appointments.length,
    appointments: appointments.slice(0, 2),
    filterStatus,
    selectedDate,
    error
  });

  return (
    <div className="appointment-scheduler">
      {/* Professional Header */}
      <div className="apt-page-header" style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '0.75rem',
        paddingBottom: '0.5rem'
      }}>
        <div>
          <h1 style={{ 
            fontSize: '1.75rem', 
            fontWeight: '700', 
            color: '#0f172a', 
            margin: 0, 
            fontFamily: 'Inter, sans-serif',
            letterSpacing: '-0.025em'
          }}>Appointments</h1>
          <p style={{ 
            fontSize: '0.9375rem', 
            color: '#64748b', 
            margin: '0.375rem 0 0 0', 
            fontFamily: 'Inter, sans-serif',
            fontWeight: '400'
          }}>Manage and schedule patient appointments</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="apt-stats-grid" style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(5, 1fr)', 
        gap: '0.75rem', 
        marginBottom: '0.75rem' 
      }}>
        <div style={{ 
          background: '#ffffff', 
          borderRadius: '8px', 
          padding: '0.75rem', 
          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)', 
          border: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ fontSize: '0.6875rem', fontWeight: '500', color: '#64748b', marginBottom: '0.125rem', fontFamily: 'Inter, sans-serif' }}>Total</div>
            <div style={{ fontSize: '1.25rem', fontWeight: '700', color: '#0f172a', lineHeight: '1', fontFamily: 'Inter, sans-serif' }}>{stats?.total || 0}</div>
          </div>
          <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="16" y1="2" x2="16" y2="6"></line>
              <line x1="8" y1="2" x2="8" y2="6"></line>
              <line x1="3" y1="10" x2="21" y2="10"></line>
            </svg>
          </div>
        </div>

        <div style={{ 
          background: '#ffffff', 
          borderRadius: '8px', 
          padding: '0.75rem', 
          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)', 
          border: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ fontSize: '0.6875rem', fontWeight: '500', color: '#64748b', marginBottom: '0.125rem', fontFamily: 'Inter, sans-serif' }}>Pending</div>
            <div style={{ fontSize: '1.25rem', fontWeight: '700', color: '#0f172a', lineHeight: '1', fontFamily: 'Inter, sans-serif' }}>{stats?.pending || 0}</div>
          </div>
          <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#f97316', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
          </div>
        </div>

        <div style={{ 
          background: '#ffffff', 
          borderRadius: '8px', 
          padding: '0.75rem', 
          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)', 
          border: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ fontSize: '0.6875rem', fontWeight: '500', color: '#64748b', marginBottom: '0.125rem', fontFamily: 'Inter, sans-serif' }}>Confirmed</div>
            <div style={{ fontSize: '1.25rem', fontWeight: '700', color: '#0f172a', lineHeight: '1', fontFamily: 'Inter, sans-serif' }}>{stats?.confirmed || 0}</div>
          </div>
          <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#0ea5e9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
          </div>
        </div>

        <div style={{ 
          background: '#ffffff', 
          borderRadius: '8px', 
          padding: '0.75rem', 
          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)', 
          border: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ fontSize: '0.6875rem', fontWeight: '500', color: '#64748b', marginBottom: '0.125rem', fontFamily: 'Inter, sans-serif' }}>Rescheduled</div>
            <div style={{ fontSize: '1.25rem', fontWeight: '700', color: '#0f172a', lineHeight: '1', fontFamily: 'Inter, sans-serif' }}>{stats?.rescheduled || 0}</div>
          </div>
          <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#f97316', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 4 23 10 17 10"></polyline>
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
            </svg>
          </div>
        </div>

        <div style={{ 
          background: '#ffffff', 
          borderRadius: '8px', 
          padding: '0.75rem', 
          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)', 
          border: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ fontSize: '0.6875rem', fontWeight: '500', color: '#64748b', marginBottom: '0.125rem', fontFamily: 'Inter, sans-serif' }}>Completed</div>
            <div style={{ fontSize: '1.25rem', fontWeight: '700', color: '#0f172a', lineHeight: '1', fontFamily: 'Inter, sans-serif' }}>{stats?.completed || 0}</div>
          </div>
          <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
        </div>
      </div>

      {/* Filters Row */}
      <div className="apt-filters-row" style={{ 
        display: 'flex', 
        gap: '0.75rem', 
        marginBottom: '0.75rem',
        alignItems: 'center'
      }}>
        <div style={{ position: 'relative' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }}>
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
          </svg>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            style={{
              padding: '0.5rem 0.75rem 0.5rem 2.25rem',
              border: '1px solid #e2e8f0',
              background: '#f8fafc',
              borderRadius: '8px',
              fontSize: '0.8125rem',
              fontFamily: 'Inter, sans-serif',
              color: '#1e293b',
              outline: 'none',
              minWidth: '160px'
            }}
          />
        </div>
        
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          style={{
            padding: '0.5rem 0.75rem',
            border: '1px solid #e2e8f0',
            background: '#f8fafc',
            borderRadius: '8px',
            fontSize: '0.8125rem',
            fontFamily: 'Inter, sans-serif',
            color: '#1e293b',
            outline: 'none',
            minWidth: '140px',
            cursor: 'pointer'
          }}
        >
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="rescheduled">Rescheduled</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <button 
          onClick={() => { fetchAppointments(); fetchStats(); }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.375rem',
            padding: '0.5rem 0.75rem',
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            color: '#475569',
            fontSize: '0.8125rem',
            fontWeight: '500',
            fontFamily: 'Inter, sans-serif',
            cursor: 'pointer'
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 4 23 10 17 10"></polyline>
            <polyline points="1 20 1 14 7 14"></polyline>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
          </svg>
          Refresh
        </button>
      </div>

      {error && (
        <div style={{ 
          padding: '0.75rem 1rem', 
          background: '#fef2f2', 
          border: '1px solid #fecaca', 
          borderRadius: '8px', 
          marginBottom: '0.75rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          color: '#dc2626',
          fontSize: '0.875rem',
          fontFamily: 'Inter, sans-serif'
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          {error}
        </div>
      )}

      {/* Appointments List */}
      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center', background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid #e2e8f0', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }}></div>
          <p style={{ color: '#64748b', fontFamily: 'Inter, sans-serif', fontSize: '0.9375rem' }}>Loading appointments...</p>
        </div>
      ) : appointments.length === 0 ? (
        <div style={{ padding: '3rem', textAlign: 'center', background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem', opacity: '0.5' }}>📅</div>
          <h3 style={{ color: '#0f172a', fontSize: '1.125rem', fontWeight: '600', fontFamily: 'Inter, sans-serif', margin: '0 0 0.5rem 0' }}>No Appointments Found</h3>
          <p style={{ color: '#64748b', fontFamily: 'Inter, sans-serif', fontSize: '0.875rem', margin: 0 }}>Click "Book Appointment" to create one</p>
        </div>
      ) : (
        <div className="apt-table-wrapper" style={{ background: '#ffffff', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)', border: '1px solid #e2e8f0', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <table className="apt-table" style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'Inter, sans-serif', minWidth: '900px', tableLayout: 'fixed' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '0.625rem 0.25rem', textAlign: 'center', fontWeight: '500', fontSize: '0.6875rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', borderRight: '1px solid #e2e8f0', width: '4%' }}>S.No</th>
                <th style={{ padding: '0.625rem 0.5rem', textAlign: 'left', fontWeight: '500', fontSize: '0.6875rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', borderRight: '1px solid #e2e8f0', width: '14%' }}>Patient</th>
                <th style={{ padding: '0.625rem 0.25rem', textAlign: 'center', fontWeight: '500', fontSize: '0.6875rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', borderRight: '1px solid #e2e8f0', width: '5%' }}>Age</th>
                <th style={{ padding: '0.625rem 0.25rem', textAlign: 'center', fontWeight: '500', fontSize: '0.6875rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', borderRight: '1px solid #e2e8f0', width: '6%' }}>Gender</th>
                <th style={{ padding: '0.625rem 0.5rem', textAlign: 'left', fontWeight: '500', fontSize: '0.6875rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', borderRight: '1px solid #e2e8f0', width: '12%' }}>Symptoms</th>
                <th style={{ padding: '0.625rem 0.5rem', textAlign: 'left', fontWeight: '500', fontSize: '0.6875rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', borderRight: '1px solid #e2e8f0', width: '12%' }}>Problem</th>
                <th style={{ padding: '0.625rem 0.5rem', textAlign: 'left', fontWeight: '500', fontSize: '0.6875rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', borderRight: '1px solid #e2e8f0', width: '12%' }}>Date & Time</th>
                <th style={{ padding: '0.625rem 0.5rem', textAlign: 'left', fontWeight: '500', fontSize: '0.6875rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', borderRight: '1px solid #e2e8f0', width: '12%' }}>Doctor</th>
                <th style={{ padding: '0.625rem 0.375rem', textAlign: 'center', fontWeight: '500', fontSize: '0.6875rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', borderRight: '1px solid #e2e8f0', width: '9%' }}>Status</th>
                <th style={{ padding: '0.625rem 0.375rem', textAlign: 'center', fontWeight: '500', fontSize: '0.6875rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', width: '14%' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appointment, index) => (
                <tr key={appointment._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '0.5rem 0.25rem', textAlign: 'center', borderRight: '1px solid #f1f5f9' }}>
                    <span style={{ 
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '22px',
                      height: '22px',
                      borderRadius: '5px',
                      background: '#f1f5f9',
                      fontWeight: '600', 
                      color: '#475569', 
                      fontSize: '0.6875rem'
                    }}>
                      {index + 1}
                    </span>
                  </td>
                  <td style={{ padding: '0.5rem', borderRight: '1px solid #f1f5f9' }}>
                    <div style={{ fontWeight: '500', color: '#0f172a', fontSize: '0.8125rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{getPatientName(appointment)}</div>
                    <div style={{ color: '#64748b', fontSize: '0.6875rem' }}>{getPatientPhone(appointment)}</div>
                  </td>
                  <td style={{ padding: '0.5rem 0.25rem', textAlign: 'center', borderRight: '1px solid #f1f5f9' }}>
                    <div style={{ color: '#0f172a', fontSize: '0.8125rem' }}>{appointment.patientAge || '-'}</div>
                  </td>
                  <td style={{ padding: '0.5rem 0.25rem', textAlign: 'center', borderRight: '1px solid #f1f5f9' }}>
                    <div style={{ color: '#0f172a', fontSize: '0.75rem', textTransform: 'capitalize' }}>{appointment.patientGender || '-'}</div>
                  </td>
                  <td style={{ padding: '0.5rem', borderRight: '1px solid #f1f5f9' }}>
                    <div style={{ color: '#0f172a', fontSize: '0.75rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={appointment.symptoms}>{appointment.symptoms || '-'}</div>
                  </td>
                  <td style={{ padding: '0.5rem', borderRight: '1px solid #f1f5f9' }}>
                    <div style={{ color: '#0f172a', fontSize: '0.75rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={appointment.problem}>{appointment.problem || '-'}</div>
                  </td>
                  <td style={{ padding: '0.5rem', borderRight: '1px solid #f1f5f9' }}>
                    <div style={{ fontWeight: '500', color: '#0f172a', fontSize: '0.75rem' }}>{formatDate(appointment.appointmentDate)}</div>
                    <div style={{ color: '#64748b', fontSize: '0.6875rem' }}>{formatTime((appointment as any).timeSlot || (appointment as any).appointmentTime || 'N/A')}</div>
                  </td>
                  <td style={{ padding: '0.5rem', borderRight: '1px solid #f1f5f9' }}>
                    <div style={{ fontWeight: '500', color: '#0f172a', fontSize: '0.75rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{appointment.doctorName || 'N/A'}</div>
                    <div style={{ color: '#64748b', fontSize: '0.6875rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{appointment.department || 'N/A'}</div>
                  </td>
                  <td style={{ padding: '0.5rem 0.375rem', textAlign: 'center', borderRight: '1px solid #f1f5f9' }}>
                    <span style={{ 
                      display: 'inline-block', 
                      padding: '0.1875rem 0.5rem', 
                      background: appointment.status === 'completed' ? '#dcfce7' : 
                                 appointment.status === 'confirmed' ? '#dbeafe' : 
                                 appointment.status === 'pending' ? '#fef3c7' : 
                                 appointment.status === 'rescheduled' ? '#ffedd5' : '#fee2e2',
                      color: appointment.status === 'completed' ? '#166534' : 
                             appointment.status === 'confirmed' ? '#1d4ed8' : 
                             appointment.status === 'pending' ? '#92400e' : 
                             appointment.status === 'rescheduled' ? '#ea580c' : '#991b1b',
                      borderRadius: '20px', 
                      fontSize: '0.5625rem', 
                      fontWeight: '600',
                      textTransform: 'uppercase',
                      letterSpacing: '0.03em'
                    }}>{appointment.status}</span>
                  </td>
                  <td style={{ padding: '0.5rem 0.375rem', textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'center' }}>
                      <button
                        onClick={() => {
                          setSelectedAppointment(appointment);
                          setShowViewModal(true);
                        }}
                        title="View Details"
                        style={{
                          width: '24px',
                          height: '24px',
                          padding: 0,
                          border: '1px solid #bfdbfe',
                          background: '#dbeafe',
                          borderRadius: '5px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#2563eb'
                        }}
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                          <circle cx="12" cy="12" r="3"></circle>
                        </svg>
                      </button>
                      {appointment.status === 'pending' && (
                        <button
                          onClick={() => handleUpdateStatus(appointment._id, 'confirmed')}
                          disabled={updatingStatus === appointment._id}
                          title="Confirm"
                          style={{
                            width: '24px',
                            height: '24px',
                            padding: 0,
                            border: '1px solid #bbf7d0',
                            background: '#dcfce7',
                            borderRadius: '5px',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#16a34a'
                          }}
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12"></polyline>
                          </svg>
                        </button>
                      )}
                      {appointment.status === 'confirmed' && (
                        <button
                          onClick={() => handleUpdateStatus(appointment._id, 'completed')}
                          disabled={updatingStatus === appointment._id}
                          title="Complete"
                          style={{
                            width: '24px',
                            height: '24px',
                            padding: 0,
                            border: '1px solid #bbf7d0',
                            background: '#dcfce7',
                            borderRadius: '5px',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#16a34a'
                          }}
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                            <polyline points="22 4 12 14.01 9 11.01"></polyline>
                          </svg>
                        </button>
                      )}
                      {appointment.status === 'rescheduled' && (
                        <button
                          onClick={() => handleUpdateStatus(appointment._id, 'completed')}
                          disabled={updatingStatus === appointment._id}
                          title="Complete"
                          style={{
                            width: '24px',
                            height: '24px',
                            padding: 0,
                            border: '1px solid #bbf7d0',
                            background: '#dcfce7',
                            borderRadius: '5px',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#16a34a'
                          }}
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                            <polyline points="22 4 12 14.01 9 11.01"></polyline>
                          </svg>
                        </button>
                      )}
                      {(appointment.status === 'pending' || appointment.status === 'confirmed') && (
                        <>
                          <button
                            onClick={() => openRescheduleModal(appointment)}
                            title="Reschedule"
                            style={{
                              width: '24px',
                              height: '24px',
                              padding: 0,
                              border: '1px solid #fed7aa',
                              background: '#ffedd5',
                              borderRadius: '5px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#ea580c'
                            }}
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="23 4 23 10 17 10"></polyline>
                              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
                            </svg>
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(appointment._id, 'cancelled')}
                            disabled={updatingStatus === appointment._id}
                            title="Cancel"
                            style={{
                              width: '24px',
                              height: '24px',
                              padding: 0,
                              border: '1px solid #fecaca',
                              background: '#fee2e2',
                              borderRadius: '5px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#dc2626'
                            }}
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <line x1="18" y1="6" x2="6" y2="18"></line>
                              <line x1="6" y1="6" x2="18" y2="18"></line>
                            </svg>
                          </button>
                        </>
                      )}
                      {appointment.status === 'rescheduled' && (
                        <button
                          onClick={() => handleUpdateStatus(appointment._id, 'cancelled')}
                          disabled={updatingStatus === appointment._id}
                          title="Cancel"
                          style={{
                            width: '24px',
                            height: '24px',
                            padding: 0,
                            border: '1px solid #fecaca',
                            background: '#fee2e2',
                            borderRadius: '5px',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#dc2626'
                          }}
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                          </svg>
                        </button>
                      )}
                      {(appointment.status === 'completed' || appointment.status === 'cancelled') && (
                        <button
                          onClick={() => handleDelete(appointment._id)}
                          title="Delete"
                          style={{
                            width: '24px',
                            height: '24px',
                            padding: 0,
                            border: '1px solid #e2e8f0',
                            background: '#f8fafc',
                            borderRadius: '5px',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#64748b'
                          }}
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                          </svg>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Booking Modal */}
      {showBookingModal && (
        <div 
          onClick={() => setShowBookingModal(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '600px',
              maxHeight: '90vh',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              fontFamily: 'Inter, sans-serif'
            }}
          >
            {/* Modal Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #e2e8f0'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: '#3b82f6',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="16" y1="2" x2="16" y2="6"></line>
                    <line x1="8" y1="2" x2="8" y2="6"></line>
                    <line x1="3" y1="10" x2="21" y2="10"></line>
                  </svg>
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: '600', color: '#0f172a' }}>Book Appointment</h3>
                  <p style={{ margin: 0, fontSize: '0.8125rem', color: '#64748b' }}>Schedule a new patient visit</p>
                </div>
              </div>
              <button 
                onClick={() => setShowBookingModal(false)}
                style={{
                  width: '32px',
                  height: '32px',
                  border: 'none',
                  background: '#f1f5f9',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#64748b',
                  fontSize: '1.25rem'
                }}
              >×</button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} style={{ padding: '1.5rem', overflowY: 'auto', maxHeight: 'calc(90vh - 140px)' }}>
              {error && (
                <div style={{ 
                  padding: '0.75rem 1rem', 
                  background: '#fef2f2', 
                  border: '1px solid #fecaca', 
                  borderRadius: '8px', 
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  color: '#dc2626',
                  fontSize: '0.875rem'
                }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                  </svg>
                  {error}
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>Patient Name *</label>
                  <input
                    type="text"
                    name="patientName"
                    value={formData.patientName}
                    onChange={handleInputChange}
                    required
                    placeholder="Enter patient name"
                    style={{
                      width: '100%',
                      padding: '0.625rem 0.75rem',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      fontSize: '0.875rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>Patient Phone *</label>
                  <input
                    type="tel"
                    name="patientPhone"
                    value={formData.patientPhone}
                    onChange={handleInputChange}
                    required
                    placeholder="Enter phone number"
                    style={{
                      width: '100%',
                      padding: '0.625rem 0.75rem',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      fontSize: '0.875rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>Patient Email</label>
                  <input
                    type="email"
                    name="patientEmail"
                    value={formData.patientEmail}
                    onChange={handleInputChange}
                    placeholder="Enter email (optional)"
                    style={{
                      width: '100%',
                      padding: '0.625rem 0.75rem',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      fontSize: '0.875rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>Select Doctor *</label>
                  <select
                    name="doctorId"
                    value={formData.doctorId}
                    onChange={handleInputChange}
                    required
                    disabled={loadingDoctors}
                    style={{
                      width: '100%',
                      padding: '0.625rem 0.75rem',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      fontSize: '0.875rem',
                      outline: 'none',
                      boxSizing: 'border-box',
                      backgroundColor: loadingDoctors ? '#f9fafb' : 'white',
                      cursor: loadingDoctors ? 'not-allowed' : 'pointer',
                      color: formData.doctorId ? '#1f2937' : '#9ca3af'
                    }}
                  >
                    <option value="" disabled>
                      {loadingDoctors ? 'Loading doctors...' : 'Select a doctor'}
                    </option>
                    {doctors.map((doctor: any) => (
                      <option key={doctor._id} value={doctor._id}>
                        Dr. {doctor.name} - {doctor.specialization?.name || doctor.designation || 'General'} (₹{doctor.consultationFee || 0})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Display auto-populated doctor details */}
              {formData.doctorId && (
                <div style={{ padding: '0.75rem 1rem', background: '#f0f9ff', border: '1px solid #bfdbfe', borderRadius: '8px', marginBottom: '1rem' }}>
                  <div style={{ fontSize: '0.75rem', color: '#1e40af', fontWeight: '600', marginBottom: '0.5rem' }}>Selected Doctor Details:</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem', fontSize: '0.8125rem' }}>
                    <div>
                      <span style={{ color: '#64748b' }}>Name: </span>
                      <span style={{ fontWeight: '500', color: '#0f172a' }}>{formData.doctorName || 'N/A'}</span>
                    </div>
                    <div>
                      <span style={{ color: '#64748b' }}>Department: </span>
                      <span style={{ fontWeight: '500', color: '#0f172a' }}>{formData.department || 'N/A'}</span>
                    </div>
                    <div>
                      <span style={{ color: '#64748b' }}>Fee: </span>
                      <span style={{ fontWeight: '500', color: '#0f172a' }}>₹{formData.consultationFee || 0}</span>
                    </div>
                  </div>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div style={{ display: 'none' }}>
                  <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>Department/Specialization</label>
                  <input
                    type="text"
                    name="department"
                    value={formData.department}
                    readOnly
                    style={{
                      width: '100%',
                      padding: '0.625rem 0.75rem',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      fontSize: '0.875rem',
                      outline: 'none',
                      boxSizing: 'border-box',
                      backgroundColor: '#f9fafb'
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>Appointment Date *</label>
                  <input
                    type="date"
                    name="appointmentDate"
                    value={formData.appointmentDate}
                    onChange={handleInputChange}
                    required
                    min={new Date().toISOString().split('T')[0]}
                    style={{
                      width: '100%',
                      padding: '0.625rem 0.75rem',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      fontSize: '0.875rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>Appointment Time *</label>
                  <input
                    type="time"
                    name="timeSlot"
                    value={formData.timeSlot}
                    onChange={handleInputChange}
                    required
                    style={{
                      width: '100%',
                      padding: '0.625rem 0.75rem',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      fontSize: '0.875rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>Consultation Fee (₹)</label>
                <input
                  type="number"
                  name="consultationFee"
                  value={formData.consultationFee}
                  onChange={handleInputChange}
                  placeholder="0"
                  min="0"
                  style={{
                    width: '200px',
                    padding: '0.625rem 0.75rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>Symptoms</label>
                <textarea
                  name="symptoms"
                  value={formData.symptoms}
                  onChange={handleInputChange}
                  placeholder="Describe patient symptoms"
                  rows={2}
                  style={{
                    width: '100%',
                    padding: '0.625rem 0.75rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    outline: 'none',
                    boxSizing: 'border-box',
                    resize: 'vertical'
                  }}
                />
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>Additional Notes</label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  placeholder="Any additional notes"
                  rows={2}
                  style={{
                    width: '100%',
                    padding: '0.625rem 0.75rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    outline: 'none',
                    boxSizing: 'border-box',
                    resize: 'vertical'
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowBookingModal(false)}
                  disabled={submitting}
                  style={{
                    padding: '0.625rem 1.25rem',
                    border: '1px solid #e2e8f0',
                    background: '#ffffff',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: '#475569',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: '0.625rem 1.25rem',
                    border: 'none',
                    background: '#3b82f6',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: '#ffffff',
                    cursor: 'pointer'
                  }}
                >
                  {submitting ? 'Booking...' : 'Book Appointment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {showRescheduleModal && selectedAppointment && (
        <div 
          onClick={() => setShowRescheduleModal(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '500px',
              maxHeight: '90vh',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              fontFamily: 'Inter, sans-serif'
            }}
          >
            {/* Modal Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #e2e8f0'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="23 4 23 10 17 10"></polyline>
                    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
                  </svg>
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: '600', color: '#0f172a' }}>
                    Reschedule Appointment
                  </h3>
                  <p style={{ margin: '0.125rem 0 0 0', fontSize: '0.8125rem', color: '#64748b' }}>
                    Change appointment date and time
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowRescheduleModal(false)}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#f1f5f9',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#64748b'
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>

            {/* Current Appointment Info */}
            <div style={{
              padding: '1.25rem 1.5rem',
              background: '#f8fafc',
              borderBottom: '1px solid #e2e8f0'
            }}>
              <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
                Current Appointment
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem' }}>Patient</div>
                  <div style={{ fontSize: '0.875rem', fontWeight: '500', color: '#0f172a' }}>{getPatientName(selectedAppointment)}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem' }}>Current Date & Time</div>
                  <div style={{ fontSize: '0.875rem', fontWeight: '500', color: '#0f172a' }}>
                    {formatDate(selectedAppointment.appointmentDate)} • {formatTime((selectedAppointment as any).timeSlot || (selectedAppointment as any).appointmentTime || 'N/A')}
                  </div>
                </div>
              </div>
            </div>

            {/* Reschedule Form */}
            <form onSubmit={handleReschedule} style={{ padding: '1.5rem' }}>
              {error && (
                <div style={{
                  padding: '0.75rem 1rem',
                  background: '#fee2e2',
                  border: '1px solid #fecaca',
                  borderRadius: '8px',
                  marginBottom: '1rem',
                  fontSize: '0.875rem',
                  color: '#dc2626'
                }}>
                  {error}
                </div>
              )}

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>
                  New Date *
                </label>
                <input
                  type="date"
                  value={rescheduleData.appointmentDate}
                  onChange={(e) => setRescheduleData(prev => ({ ...prev, appointmentDate: e.target.value }))}
                  required
                  min={new Date().toISOString().split('T')[0]}
                  style={{
                    width: '100%',
                    padding: '0.625rem 0.75rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: '500', color: '#374151', marginBottom: '0.375rem' }}>
                  New Time *
                </label>
                <input
                  type="time"
                  value={rescheduleData.timeSlot}
                  onChange={(e) => setRescheduleData(prev => ({ ...prev, timeSlot: e.target.value }))}
                  required
                  style={{
                    width: '100%',
                    padding: '0.625rem 0.75rem',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowRescheduleModal(false)}
                  disabled={rescheduling}
                  style={{
                    padding: '0.625rem 1.25rem',
                    border: '1px solid #e2e8f0',
                    background: '#ffffff',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: '#475569',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={rescheduling}
                  style={{
                    padding: '0.625rem 1.25rem',
                    border: 'none',
                    background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: '#ffffff',
                    cursor: rescheduling ? 'not-allowed' : 'pointer',
                    opacity: rescheduling ? 0.6 : 1
                  }}
                >
                  {rescheduling ? 'Rescheduling...' : 'Confirm Reschedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Modal */}
      {showViewModal && selectedAppointment && (
        <div 
          onClick={() => setShowViewModal(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            fontFamily: 'Inter, sans-serif',
            padding: '1rem'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
              width: '100%',
              maxWidth: '800px',
              maxHeight: '90vh',
              overflow: 'auto'
            }}
          >
            <div style={{ 
              padding: '1.5rem',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              position: 'sticky',
              top: 0,
              background: '#ffffff',
              zIndex: 1
            }}>
              <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '600', color: '#0f172a' }}>Appointment Details</h2>
              <button
                onClick={() => setShowViewModal(false)}
                style={{
                  width: '32px',
                  height: '32px',
                  padding: 0,
                  border: 'none',
                  background: '#f1f5f9',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#64748b'
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            
            <div style={{ padding: '1.5rem' }}>
              {/* Status Badge */}
              <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span style={{ fontSize: '0.875rem', color: '#64748b', fontWeight: '500' }}>Status:</span>
                <span style={{ 
                  display: 'inline-block', 
                  padding: '0.375rem 0.875rem', 
                  background: selectedAppointment.status === 'completed' ? '#dcfce7' : 
                             selectedAppointment.status === 'confirmed' ? '#dbeafe' : 
                             selectedAppointment.status === 'pending' ? '#fef3c7' : 
                             selectedAppointment.status === 'rescheduled' ? '#ffedd5' : '#fee2e2',
                  color: selectedAppointment.status === 'completed' ? '#166534' : 
                         selectedAppointment.status === 'confirmed' ? '#1d4ed8' : 
                         selectedAppointment.status === 'pending' ? '#92400e' : 
                         selectedAppointment.status === 'rescheduled' ? '#ea580c' : '#991b1b',
                  borderRadius: '20px', 
                  fontSize: '0.75rem', 
                  fontWeight: '600',
                  textTransform: 'uppercase',
                  letterSpacing: '0.03em'
                }}>{selectedAppointment.status}</span>
              </div>

              {/* Patient Information */}
              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#0f172a', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                    <circle cx="12" cy="7" r="4"></circle>
                  </svg>
                  Patient Information
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', padding: '1rem', background: '#f8fafc', borderRadius: '8px' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Name</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{getPatientName(selectedAppointment)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Phone</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{getPatientPhone(selectedAppointment)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Age</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{selectedAppointment.patientAge || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Gender</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a', textTransform: 'capitalize' }}>{selectedAppointment.patientGender || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Date of Birth</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>
                      {(selectedAppointment as any).dateOfBirth ? new Date((selectedAppointment as any).dateOfBirth).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Weight (kg)</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{(selectedAppointment as any).patientWeight || 'N/A'}</div>
                  </div>
                </div>
              </div>

              {/* Appointment Information */}
              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#0f172a', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="16" y1="2" x2="16" y2="6"></line>
                    <line x1="8" y1="2" x2="8" y2="6"></line>
                    <line x1="3" y1="10" x2="21" y2="10"></line>
                  </svg>
                  Appointment Information
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', padding: '1rem', background: '#f8fafc', borderRadius: '8px' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Date</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{formatDate(selectedAppointment.appointmentDate)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Time Slot</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{formatTime((selectedAppointment as any).timeSlot || (selectedAppointment as any).appointmentTime || 'N/A')}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Doctor</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{selectedAppointment.doctorName || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Department</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{selectedAppointment.department || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Consultation Fee</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>₹{selectedAppointment.consultationFee || 0}</div>
                  </div>
                </div>
              </div>

              {/* Medical Information */}
              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#0f172a', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 12h-4l-3 9L9 3l-3 9H2"></path>
                  </svg>
                  Medical Information
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem', padding: '1rem', background: '#f8fafc', borderRadius: '8px' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Symptoms</div>
                    <div style={{ fontSize: '0.9375rem', color: '#0f172a', lineHeight: '1.5' }}>{selectedAppointment.symptoms || 'Not specified'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Problem</div>
                    <div style={{ fontSize: '0.9375rem', color: '#0f172a', lineHeight: '1.5' }}>{selectedAppointment.problem || 'Not specified'}</div>
                  </div>
                  {selectedAppointment.notes && (
                    <div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Notes</div>
                      <div style={{ fontSize: '0.9375rem', color: '#0f172a', lineHeight: '1.5' }}>{selectedAppointment.notes}</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', paddingTop: '1rem', borderTop: '1px solid #e2e8f0' }}>
                <button
                  onClick={() => setShowViewModal(false)}
                  style={{
                    padding: '0.625rem 1.25rem',
                    background: '#f1f5f9',
                    color: '#475569',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    cursor: 'pointer',
                    fontFamily: 'Inter, sans-serif'
                  }}
                >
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

export default AppointmentScheduler;
