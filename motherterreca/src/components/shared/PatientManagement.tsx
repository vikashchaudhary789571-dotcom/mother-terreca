import React, { useState, useEffect } from 'react';
import { appointmentAPI } from '../../utils/api';
import './PatientManagement.css';

interface Patient {
  _id: string;
  name: string;
  email?: string;
  phone: string;
  appointmentCount?: number;
  lastVisit?: string;
  upcomingAppointments?: number;
}

interface AppointmentData {
  _id: string;
  patient?: {
    _id: string;
    name: string;
    phone: string;
    email?: string;
  };
  patientName?: string;
  patientPhone?: string;
  patientEmail?: string;
  appointmentDate: string;
  appointmentTime: string;
  timeSlot?: string;
  status: string;
}

const PatientManagement: React.FC = () => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<AppointmentData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [totalPatients, setTotalPatients] = useState(0);
  const [activePatients, setActivePatients] = useState(0);

  useEffect(() => {
    fetchPatientsFromAppointments();
  }, []);

  const fetchPatientsFromAppointments = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await appointmentAPI.getProviderAppointments();
      
      if (response.data.success) {
        const appointmentsData = response.data.data || [];
        setAppointments(appointmentsData);
        
        const patientsMap = new Map<string, Patient>();
        
        appointmentsData.forEach((apt: AppointmentData) => {
          // Use patient._id if available, otherwise create unique key from phone + name
          const patientId = apt.patient?._id || `${apt.patientPhone || 'nophone'}_${apt.patientName || 'noname'}`;
          const patientName = apt.patientName || apt.patient?.name || 'Unknown Patient';
          const patientPhone = apt.patientPhone || apt.patient?.phone || 'N/A';
          const patientEmail = apt.patient?.email || apt.patientEmail || undefined;
          
          if (patientsMap.has(patientId)) {
            const existing = patientsMap.get(patientId)!;
            existing.appointmentCount = (existing.appointmentCount || 0) + 1;
            
            if (apt.status === 'completed' && apt.appointmentDate) {
              const aptDate = new Date(apt.appointmentDate);
              const lastVisitDate = existing.lastVisit ? new Date(existing.lastVisit) : null;
              if (!lastVisitDate || aptDate > lastVisitDate) {
                existing.lastVisit = apt.appointmentDate;
              }
            }
            
            if (apt.status === 'confirmed' || apt.status === 'pending' || apt.status === 'rescheduled') {
              const aptDate = new Date(apt.appointmentDate);
              if (aptDate >= new Date()) {
                existing.upcomingAppointments = (existing.upcomingAppointments || 0) + 1;
              }
            }
          } else {
            patientsMap.set(patientId, {
              _id: patientId,
              name: patientName,
              phone: patientPhone,
              email: patientEmail,
              appointmentCount: 1,
              lastVisit: apt.status === 'completed' ? apt.appointmentDate : undefined,
              upcomingAppointments: (apt.status === 'confirmed' || apt.status === 'pending' || apt.status === 'rescheduled') && new Date(apt.appointmentDate) >= new Date() ? 1 : 0
            });
          }
        });
        
        const uniquePatients = Array.from(patientsMap.values());
        setPatients(uniquePatients);
        setTotalPatients(uniquePatients.length);
        setActivePatients(uniquePatients.filter(p => p.upcomingAppointments && p.upcomingAppointments > 0).length);
      }
    } catch (err: any) {
      console.error('Error fetching patients:', err);
      setError('Unable to load patient data. Patients will appear when they book appointments.');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (patient: Patient) => {
    setSelectedPatient(patient);
  };

  const filteredPatients = patients.filter(patient => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      patient.name.toLowerCase().includes(search) ||
      patient.phone.includes(search) ||
      (patient.email && patient.email.toLowerCase().includes(search))
    );
  });

  const getPatientAppointments = (patientId: string) => {
    return appointments.filter(apt => {
      // Match with same logic used in patient aggregation
      const aptPatientId = apt.patient?._id || `${apt.patientPhone || 'nophone'}_${apt.patientName || 'noname'}`;
      return aptPatientId === patientId;
    });
  };

  return (
    <div className="patient-management">
      {/* Professional Header */}
      <div className="page-header" style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '0.75rem',
        paddingBottom: '0.5rem',
        borderBottom: '1px solid #e2e8f0'
      }}>
        <div>
          <h1 style={{ 
            fontSize: '1.75rem', 
            fontWeight: '700', 
            color: '#0f172a', 
            margin: 0, 
            fontFamily: 'Inter, sans-serif',
            letterSpacing: '-0.025em'
          }}>Patients</h1>
          <p style={{ 
            fontSize: '0.9375rem', 
            color: '#64748b', 
            margin: '0.375rem 0 0 0', 
            fontFamily: 'Inter, sans-serif',
            fontWeight: '400'
          }}>Manage and view your patient records</p>
        </div>
        <button 
          onClick={fetchPatientsFromAppointments}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.625rem 1rem',
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            color: '#475569',
            fontSize: '0.875rem',
            fontWeight: '500',
            fontFamily: 'Inter, sans-serif',
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 4 23 10 17 10"></polyline>
            <polyline points="1 20 1 14 7 14"></polyline>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
          </svg>
          Refresh
        </button>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid" style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(4, 1fr)', 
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
            <div style={{ fontSize: '0.6875rem', fontWeight: '500', color: '#64748b', marginBottom: '0.125rem', fontFamily: 'Inter, sans-serif' }}>Total Patients</div>
            <div style={{ fontSize: '1.25rem', fontWeight: '700', color: '#0f172a', lineHeight: '1', fontFamily: 'Inter, sans-serif' }}>{totalPatients}</div>
          </div>
          <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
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
            <div style={{ fontSize: '0.6875rem', fontWeight: '500', color: '#64748b', marginBottom: '0.125rem', fontFamily: 'Inter, sans-serif' }}>Active Patients</div>
            <div style={{ fontSize: '1.25rem', fontWeight: '700', color: '#0f172a', lineHeight: '1', fontFamily: 'Inter, sans-serif' }}>{activePatients}</div>
          </div>
          <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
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
            <div style={{ fontSize: '0.6875rem', fontWeight: '500', color: '#64748b', marginBottom: '0.125rem', fontFamily: 'Inter, sans-serif' }}>Total Appointments</div>
            <div style={{ fontSize: '1.25rem', fontWeight: '700', color: '#0f172a', lineHeight: '1', fontFamily: 'Inter, sans-serif' }}>{appointments.length}</div>
          </div>
          <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#f97316', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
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
            <div style={{ fontSize: '0.6875rem', fontWeight: '500', color: '#64748b', marginBottom: '0.125rem', fontFamily: 'Inter, sans-serif' }}>Completed Visits</div>
            <div style={{ fontSize: '1.25rem', fontWeight: '700', color: '#0f172a', lineHeight: '1', fontFamily: 'Inter, sans-serif' }}>{appointments.filter(a => a.status === 'completed').length}</div>
          </div>
          <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#8b5cf6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="20" x2="18" y2="10"></line>
              <line x1="12" y1="20" x2="12" y2="4"></line>
              <line x1="6" y1="20" x2="6" y2="14"></line>
            </svg>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div style={{ marginBottom: '0.75rem' }}>
        <div style={{ position: 'relative', width: '260px' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }}>
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            type="text"
            placeholder="Search patients..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              padding: '0.5rem 0.75rem 0.5rem 2.25rem',
              border: '1px solid #e2e8f0',
              background: '#f8fafc',
              borderRadius: '8px',
              fontSize: '0.8125rem',
              fontFamily: 'Inter, sans-serif',
              color: '#1e293b',
              outline: 'none'
            }}
          />
        </div>
      </div>

      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center', background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid #e2e8f0', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }}></div>
          <p style={{ color: '#64748b', fontFamily: 'Inter, sans-serif', fontSize: '0.9375rem' }}>Loading patients...</p>
        </div>
      ) : error ? (
        <div style={{ padding: '3rem', textAlign: 'center', background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem', opacity: '0.5' }}>ℹ️</div>
          <h3 style={{ color: '#0f172a', fontSize: '1.125rem', fontWeight: '600', fontFamily: 'Inter, sans-serif', margin: '0 0 0.5rem 0' }}>Patient Data</h3>
          <p style={{ color: '#64748b', fontFamily: 'Inter, sans-serif', fontSize: '0.875rem', margin: 0 }}>{error}</p>
          <p style={{ color: '#94a3b8', fontFamily: 'Inter, sans-serif', fontSize: '0.8125rem', marginTop: '0.5rem' }}>Patient information will be automatically collected from appointments.</p>
        </div>
      ) : filteredPatients.length === 0 ? (
        <div style={{ padding: '3rem', textAlign: 'center', background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem', opacity: '0.5' }}>📋</div>
          <h3 style={{ color: '#0f172a', fontSize: '1.125rem', fontWeight: '600', fontFamily: 'Inter, sans-serif', margin: '0 0 0.5rem 0' }}>No Patients Found</h3>
          <p style={{ color: '#64748b', fontFamily: 'Inter, sans-serif', fontSize: '0.875rem', margin: 0 }}>Patients will appear here once they book appointments.</p>
        </div>
      ) : (
        <>
          <div style={{ background: '#ffffff', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'Inter, sans-serif' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <th style={{ padding: '0.875rem 1rem', textAlign: 'left', fontWeight: '500', fontSize: '0.8125rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>Name</th>
                  <th style={{ padding: '0.875rem 1rem', textAlign: 'left', fontWeight: '500', fontSize: '0.8125rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>Contact</th>
                  <th style={{ padding: '0.875rem 1rem', textAlign: 'center', fontWeight: '500', fontSize: '0.8125rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>Visits</th>
                  <th style={{ padding: '0.875rem 1rem', textAlign: 'left', fontWeight: '500', fontSize: '0.8125rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>Last Visit</th>
                  <th style={{ padding: '0.875rem 1rem', textAlign: 'center', fontWeight: '500', fontSize: '0.8125rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', borderRight: '1px solid #e2e8f0' }}>Upcoming</th>
                  <th style={{ padding: '0.875rem 1rem', textAlign: 'center', fontWeight: '500', fontSize: '0.8125rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPatients.map((patient) => (
                  <tr key={patient._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '0.875rem 1rem', borderRight: '1px solid #f1f5f9' }}>
                      <div style={{ fontWeight: '500', color: '#0f172a', fontSize: '0.9375rem' }}>{patient.name}</div>
                    </td>
                    <td style={{ padding: '0.875rem 1rem', borderRight: '1px solid #f1f5f9' }}>
                      <div style={{ color: '#64748b', fontSize: '0.875rem' }}>
                        {patient.email && <div style={{ marginBottom: '0.125rem' }}>{patient.email}</div>}
                        <div>{patient.phone}</div>
                      </div>
                    </td>
                    <td style={{ padding: '0.875rem 1rem', textAlign: 'center', borderRight: '1px solid #f1f5f9' }}>
                      <span style={{ 
                        display: 'inline-block', 
                        padding: '0.25rem 0.625rem', 
                        background: '#f1f5f9', 
                        color: '#475569', 
                        borderRadius: '20px', 
                        fontSize: '0.8125rem', 
                        fontWeight: '500' 
                      }}>{patient.appointmentCount || 0}</span>
                    </td>
                    <td style={{ padding: '0.875rem 1rem', color: '#64748b', fontSize: '0.875rem', borderRight: '1px solid #f1f5f9' }}>
                      {patient.lastVisit 
                        ? new Date(patient.lastVisit).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                        : 'N/A'}
                    </td>
                    <td style={{ padding: '0.875rem 1rem', textAlign: 'center', borderRight: '1px solid #f1f5f9' }}>
                      <span style={{ 
                        display: 'inline-block', 
                        padding: '0.25rem 0.625rem', 
                        background: patient.upcomingAppointments && patient.upcomingAppointments > 0 ? '#dcfce7' : '#f1f5f9', 
                        color: patient.upcomingAppointments && patient.upcomingAppointments > 0 ? '#166534' : '#64748b', 
                        borderRadius: '6px', 
                        fontSize: '0.75rem', 
                        fontWeight: '500' 
                      }}>{patient.upcomingAppointments || 0} upcoming</span>
                    </td>
                    <td style={{ padding: '0.875rem 1rem', textAlign: 'center' }}>
                      <button
                        onClick={() => handleViewDetails(patient)}
                        title="View Details"
                        style={{
                          width: '32px',
                          height: '32px',
                          padding: 0,
                          border: '1px solid #dbeafe',
                          background: '#eff6ff',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#3b82f6',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                          <circle cx="12" cy="12" r="3"></circle>
                        </svg>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {selectedPatient && (
        <div 
          onClick={() => setSelectedPatient(null)}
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
              maxWidth: '480px',
              maxHeight: '85vh',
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
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                    <circle cx="12" cy="7" r="4"></circle>
                  </svg>
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: '600', color: '#0f172a' }}>Patient Details</h3>
                  <p style={{ margin: 0, fontSize: '0.8125rem', color: '#64748b' }}>{selectedPatient.name}</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedPatient(null)}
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
                  fontSize: '1.25rem',
                  transition: 'all 0.15s ease'
                }}
              >×</button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.5rem', overflowY: 'auto', maxHeight: 'calc(85vh - 80px)' }}>
              {/* Patient Info Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                <div style={{ background: '#f8fafc', borderRadius: '10px', padding: '1rem' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: '500', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Name</div>
                  <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{selectedPatient.name}</div>
                </div>
                <div style={{ background: '#f8fafc', borderRadius: '10px', padding: '1rem' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: '500', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Phone</div>
                  <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{selectedPatient.phone}</div>
                </div>
                {selectedPatient.email && (
                  <div style={{ background: '#f8fafc', borderRadius: '10px', padding: '1rem', gridColumn: 'span 2' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: '500', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Email</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '500', color: '#0f172a' }}>{selectedPatient.email}</div>
                  </div>
                )}
              </div>

              {/* Stats Row */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '1.5rem' }}>
                <div style={{ textAlign: 'center', padding: '1rem', background: '#eff6ff', borderRadius: '10px' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#3b82f6' }}>{selectedPatient.appointmentCount || 0}</div>
                  <div style={{ fontSize: '0.75rem', color: '#3b82f6', fontWeight: '500' }}>Total Visits</div>
                </div>
                <div style={{ textAlign: 'center', padding: '1rem', background: '#dcfce7', borderRadius: '10px' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#16a34a' }}>{selectedPatient.upcomingAppointments || 0}</div>
                  <div style={{ fontSize: '0.75rem', color: '#16a34a', fontWeight: '500' }}>Upcoming</div>
                </div>
                <div style={{ textAlign: 'center', padding: '1rem', background: '#f1f5f9', borderRadius: '10px' }}>
                  <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#475569' }}>
                    {selectedPatient.lastVisit 
                      ? new Date(selectedPatient.lastVisit).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
                      : 'N/A'}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '500' }}>Last Visit</div>
                </div>
              </div>

              {/* Appointment History */}
              <div>
                <h4 style={{ margin: '0 0 1rem 0', fontSize: '0.9375rem', fontWeight: '600', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="16" y1="2" x2="16" y2="6"></line>
                    <line x1="8" y1="2" x2="8" y2="6"></line>
                    <line x1="3" y1="10" x2="21" y2="10"></line>
                  </svg>
                  Appointment History
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {getPatientAppointments(selectedPatient._id).length === 0 ? (
                    <div style={{ padding: '1.5rem', textAlign: 'center', background: '#f8fafc', borderRadius: '10px', color: '#64748b', fontSize: '0.875rem' }}>
                      No appointment history
                    </div>
                  ) : (
                    getPatientAppointments(selectedPatient._id).map((apt, index) => (
                      <div key={index} style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.75rem 1rem',
                        background: '#f8fafc',
                        borderRadius: '8px',
                        border: '1px solid #e2e8f0'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                            <line x1="16" y1="2" x2="16" y2="6"></line>
                            <line x1="8" y1="2" x2="8" y2="6"></line>
                            <line x1="3" y1="10" x2="21" y2="10"></line>
                          </svg>
                          <span style={{ fontSize: '0.875rem', color: '#374151' }}>
                            {new Date(apt.appointmentDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} at {(apt as any).timeSlot || apt.appointmentTime || 'N/A'}
                          </span>
                        </div>
                        <span style={{
                          padding: '0.25rem 0.625rem',
                          borderRadius: '20px',
                          fontSize: '0.6875rem',
                          fontWeight: '600',
                          textTransform: 'uppercase',
                          letterSpacing: '0.03em',
                          background: apt.status === 'completed' ? '#dcfce7' : apt.status === 'confirmed' ? '#dbeafe' : apt.status === 'pending' ? '#fef3c7' : '#fee2e2',
                          color: apt.status === 'completed' ? '#166534' : apt.status === 'confirmed' ? '#1d4ed8' : apt.status === 'pending' ? '#92400e' : '#991b1b'
                        }}>
                          {apt.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientManagement;
