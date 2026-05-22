import { useState, useEffect } from 'react';
import api, { BASE_IMAGE_URL } from '../config/api';
import { specializationAPI } from '../config/api';

interface Doctor {
  doctorId: string;
  doctorUniqueID: string;
  name: string;
  phone: string;
  designation: string;
  specialization: any;
  degrees: string[];
  certificates?: string[];
  photos?: string[];
  experience: number;
  consultationFee: number;
  availableDays: string[];
  timings: { from: string; to: string };
  photo: string;
  serviceDiscounts?: any[];
  isActive: boolean;
  providerName: string;
  providerType: string;
  providerUniqueID: string;
  providerEmail: string;
  providerPhone: string;
  providerAddress: any;
  providerId: string;
}

const DoctorsManagement = () => {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [filteredDoctors, setFilteredDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'hospital' | 'clinic'>('all');
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [specializations, setSpecializations] = useState<any[]>([]);
  
  // Photo Carousel States
  const [showPhotoCarousel, setShowPhotoCarousel] = useState(false);
  const [carouselPhotos, setCarouselPhotos] = useState<any[]>([]);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);

  useEffect(() => {
    fetchDoctors();
    fetchSpecializations();
  }, []);

  useEffect(() => {
    filterDoctorsList();
  }, [searchQuery, filterType, doctors]);

  const fetchSpecializations = async () => {
    try {
      const response = await specializationAPI.getAll();
      setSpecializations(response.data.data || []);
    } catch (error) {
      console.error('Error fetching specializations:', error);
    }
  };

  const getSpecializationName = (specializationId: any) => {
    if (!specializationId) return 'N/A';
    
    // Extract the actual ID from specializationId
    const actualSpecId = typeof specializationId === 'object' ? (specializationId.$oid || specializationId._id) : specializationId;
    
    // Check if it's already an object with name
    if (typeof specializationId === 'object' && (specializationId.name || specializationId.title)) {
      return specializationId.name || specializationId.title;
    }
    
    // Find in specializations array
    if (specializations.length > 0) {
      const found = specializations.find(s => {
        const id = typeof s._id === 'object' ? s._id.$oid : s._id;
        return id === actualSpecId;
      });
      
      if (found) {
        return found.name || found.title || 'Specialization';
      }
    }
    
    return actualSpecId;
  };

  const fetchDoctors = async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/doctors');
      if (response.data.success) {
        console.log('Doctors data:', response.data.data);
        console.log('First doctor photos:', response.data.data[0]?.photos);
        setDoctors(response.data.data);
        setFilteredDoctors(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching doctors:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterDoctorsList = () => {
    let filtered = doctors;

    // Filter by type
    if (filterType !== 'all') {
      filtered = filtered.filter(doc => doc.providerType === filterType);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(doc =>
        doc.name?.toLowerCase().includes(query) ||
        doc.doctorUniqueID?.toLowerCase().includes(query) ||
        doc.providerName?.toLowerCase().includes(query) ||
        doc.providerUniqueID?.toLowerCase().includes(query) ||
        doc.phone?.includes(query) ||
        doc.designation?.toLowerCase().includes(query)
      );
    }

    setFilteredDoctors(filtered);
  };

  const handleViewDetails = (doctor: Doctor) => {
    console.log('Selected doctor data:', doctor);
    console.log('Doctor photos:', doctor.photos);
    setSelectedDoctor(doctor);
    setShowDetailModal(true);
  };

  const getProviderTypeBadge = (type: string) => {
    const badges = {
      hospital: { bg: '#dbeafe', color: '#1e40af', icon: '🏥' },
      clinic: { bg: '#dcfce7', color: '#166534', icon: '⚕️' },
      medical: { bg: '#fce7f3', color: '#9f1239', icon: '💊' }
    };
    const badge = badges[type as keyof typeof badges] || badges.hospital;
    return (
      <span className="badge" style={{
        background: badge.bg,
        color: badge.color,
        padding: '0.375rem 0.75rem',
        borderRadius: '0.5rem',
        fontSize: '0.75rem',
        fontWeight: '600'
      }}>
        {badge.icon} {type.charAt(0).toUpperCase() + type.slice(1)}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="container-fluid p-2 p-md-4">
        <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
          <div className="text-center">
            <div className="spinner-border text-primary" role="status" style={{ width: '3rem', height: '3rem' }}>
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="text-muted mt-3">Loading doctors...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid p-2 p-md-4">
      {/* Page Header */}
      <div className="card border-0 rounded-4 shadow-lg mb-3 mb-md-4 text-white" style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' }}>
        <div className="card-body p-3 p-md-4">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
            <div>
              <h2 className="mb-2 fw-bold fs-4 fs-md-3">
                👨‍⚕️ Doctors Management
              </h2>
              <p className="mb-0 opacity-90 small">
                View and manage all doctors from hospitals, clinics, and medical stores
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="row g-2 g-md-3 mb-3 mb-md-4">
        <div className="col-6 col-lg-3">
          <div className="card border-0 rounded-3 h-100 shadow-sm" style={{ background: '#8b5cf6' }}>
            <div className="card-body p-2 p-md-3">
              <div className="d-flex align-items-center gap-2">
                <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: '45px', height: '45px', background: 'rgba(255,255,255,0.25)' }}>
                  <span style={{ fontSize: '1.5rem' }}>👨‍⚕️</span>
                </div>
                <div>
                  <div className="fs-4 fw-bold text-white">{doctors.length}</div>
                  <div className="text-white small" style={{ opacity: 0.9 }}>Total Doctors</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="card border-0 rounded-3 h-100 shadow-sm" style={{ background: '#ec4899' }}>
            <div className="card-body p-2 p-md-3">
              <div className="d-flex align-items-center gap-2">
                <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: '45px', height: '45px', background: 'rgba(255,255,255,0.25)' }}>
                  <span style={{ fontSize: '1.5rem' }}>🏥</span>
                </div>
                <div>
                  <div className="fs-4 fw-bold text-white">{doctors.filter(d => d.providerType === 'hospital').length}</div>
                  <div className="text-white small" style={{ opacity: 0.9 }}>Hospital</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="card border-0 rounded-3 h-100 shadow-sm" style={{ background: '#06b6d4' }}>
            <div className="card-body p-2 p-md-3">
              <div className="d-flex align-items-center gap-2">
                <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: '45px', height: '45px', background: 'rgba(255,255,255,0.25)' }}>
                  <span style={{ fontSize: '1.5rem' }}>⚕️</span>
                </div>
                <div>
                  <div className="fs-4 fw-bold text-white">{doctors.filter(d => d.providerType === 'clinic').length}</div>
                  <div className="text-white small" style={{ opacity: 0.9 }}>Clinic</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="mb-3 mb-md-4">
        <div className="d-flex flex-column flex-sm-row gap-2">
          <div className="position-relative grow">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#94a3b8"
              strokeWidth="2"
              className="position-absolute top-50 translate-middle-y"
              style={{ left: '0.85rem', pointerEvents: 'none', zIndex: 1 }}
            >
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="text"
              className="form-control ps-5 border-2 rounded-3 shadow-sm"
              placeholder="Search by doctor name, ID, provider name, phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoComplete="off"
              style={{ fontSize: '1rem', padding: '0.75rem 1rem 0.75rem 2.5rem' }}
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="btn btn-sm position-absolute top-50 end-0 translate-middle-y me-2 p-1"
                style={{ background: '#f1f5f9', border: 'none' }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            )}
          </div>
          <div className="d-flex gap-2 flex-wrap">
            {['all', 'hospital', 'clinic'].map(type => (
              <button
                key={type}
                onClick={() => setFilterType(type as any)}
                className={`btn btn-sm rounded-3 px-3 ${filterType === type ? 'btn-primary' : 'btn-outline-secondary'}`}
                style={{ whiteSpace: 'nowrap' }}
              >
                {type === 'all' ? '🔍 All' : 
                 type === 'hospital' ? '🏥 Hospital' :
                 '⚕️ Clinic'}
              </button>
            ))}
          </div>
        </div>
        {searchQuery && (
          <div className="mt-2 text-muted small">
            {filteredDoctors.length > 0 ? (
              <span>Found <strong>{filteredDoctors.length}</strong> doctor{filteredDoctors.length !== 1 ? 's' : ''} matching "<strong>{searchQuery}</strong>"</span>
            ) : (
              <span>No results found for "<strong>{searchQuery}</strong>"</span>
            )}
          </div>
        )}
      </div>

      {/* Results Info */}
      <div className="mb-2">
        <span className="text-muted small">
          Showing <strong>{filteredDoctors.length}</strong> of <strong>{doctors.length}</strong> doctors
        </span>
      </div>

      {/* Table */}
      <div className="card border-0 shadow-lg rounded-4 overflow-hidden">
        <div className="table-responsive" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <table className="table table-hover table-bordered align-middle mb-0" style={{ borderCollapse: 'separate', borderSpacing: 0, minWidth: '1100px' }}>
            <thead style={{ backgroundColor: '#f8f9fa', position: 'sticky', top: 0, zIndex: 10 }}>
              <tr>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border text-center" style={{ borderColor: '#dee2e6', width: '50px', whiteSpace: 'nowrap' }}>No</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '200px' }}>Doctor Name</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '130px', whiteSpace: 'nowrap' }}>Phone</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '150px', whiteSpace: 'nowrap' }}>Designation</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '100px', whiteSpace: 'nowrap' }}>Experience</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '100px', whiteSpace: 'nowrap' }}>Fee</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '130px', whiteSpace: 'nowrap' }}>Provider Type</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '180px' }}>Provider Name</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '100px', whiteSpace: 'nowrap' }}>Status</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border text-center" style={{ borderColor: '#dee2e6', minWidth: '80px', whiteSpace: 'nowrap' }}>Actions</th>
              </tr>
            </thead>
          <tbody>
            {filteredDoctors.length > 0 ? (
              filteredDoctors.map((doctor, index) => (
                <tr key={doctor.doctorId || index}>
                  <td className="px-2 py-2 text-center border" style={{ borderColor: '#dee2e6', whiteSpace: 'nowrap' }}>
                    <span className="badge bg-primary">{index + 1}</span>
                  </td>
                  <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6' }}>
                    <div className="d-flex align-items-center gap-2">
                      <div className="rounded-circle bg-primary bg-gradient text-white fw-bold d-flex align-items-center justify-content-center" style={{ width: '36px', height: '36px', minWidth: '36px', fontSize: '0.875rem' }}>
                        {doctor.name?.charAt(0) || 'D'}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div className="fw-semibold text-dark" style={{ whiteSpace: 'nowrap' }}>{doctor.name || 'N/A'}</div>
                        <div className="badge" style={{ background: '#dbeafe', color: '#1e40af', fontFamily: 'monospace', fontSize: '0.65rem' }}>
                          {doctor.doctorUniqueID || 'N/A'}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6', whiteSpace: 'nowrap' }}>
                    <a href={`tel:${doctor.phone}`} className="text-decoration-none text-primary fw-medium">
                      {doctor.phone || 'N/A'}
                    </a>
                  </td>
                  <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6', whiteSpace: 'nowrap' }}>
                    {doctor.designation || 'N/A'}
                  </td>
                  <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6', whiteSpace: 'nowrap' }}>
                    {doctor.experience ? `${doctor.experience} yrs` : 'N/A'}
                  </td>
                  <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6', whiteSpace: 'nowrap' }}>
                    <span className="fw-semibold text-success">₹{doctor.consultationFee || 0}</span>
                  </td>
                  <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6', whiteSpace: 'nowrap' }}>
                    {getProviderTypeBadge(doctor.providerType)}
                  </td>
                  <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6' }}>
                    <div>
                      <div className="fw-medium" style={{ whiteSpace: 'nowrap' }}>{doctor.providerName}</div>
                      <div className="badge" style={{ background: '#FFFF00', color: '#000000', fontFamily: 'monospace', fontSize: '0.65rem' }}>
                        {doctor.providerUniqueID}
                      </div>
                    </div>
                  </td>
                  <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6', whiteSpace: 'nowrap' }}>
                    <span className="badge" style={{ backgroundColor: doctor.isActive ? '#00FF00' : '#FFFF00', color: '#000000' }}>
                      {doctor.isActive ? '✓ Active' : '✕ Inactive'}
                    </span>
                  </td>
                  <td className="px-2 py-2 border text-center" style={{ borderColor: '#dee2e6', whiteSpace: 'nowrap' }}>
                    <button
                      onClick={() => handleViewDetails(doctor)}
                      className="btn btn-sm btn-outline-primary rounded-2"
                      title="View Details"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                      </svg>
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={10} className="text-center py-5 text-muted">
                  <div style={{ fontSize: '3rem', opacity: 0.3 }}>👨‍⚕️</div>
                  <p className="mb-0 mt-2">No doctors found</p>
                  {searchQuery && <p className="small">Try adjusting your search query</p>}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>

      {/* Detail Modal */}
      {showDetailModal && selectedDoctor && (
        <div 
          className="modal fade show d-block" 
          style={{ 
            backgroundColor: 'rgba(0,0,0,0.5)',
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            padding: 'clamp(10px, 3vw, 30px) clamp(5px, 2vw, 15px)',
            overflowY: 'auto',
            zIndex: 1050
          }} 
          onClick={() => setShowDetailModal(false)}
        >
          <div 
            onClick={(e) => e.stopPropagation()} 
            style={{ 
              width: '100%',
              maxWidth: '1400px',
              margin: '0 auto'
            }}
          >
            <div className="bg-white border-0 shadow-lg rounded-4" style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
              
              {/* Modal Header */}
              <div className="modal-header border-0 py-2 py-md-3 rounded-top-4" style={{ flexShrink: 0, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
                <h5 className="fw-bold d-flex align-items-center gap-2" style={{ color: '#ffc107 !important', textShadow: '0 2px 4px rgba(0,0,0,0.3)', margin: 0, fontSize: 'clamp(1rem, 3vw, 1.4rem)' }}>
                  <span style={{ fontSize: 'clamp(1.2rem, 3vw, 1.5rem)' }}>👨‍⚕️</span>
                  <span style={{ color: '#ffc107', fontSize: 'clamp(1rem, 3vw, 1.4rem)' }}>Doctor Details</span>
                </h5>
                <button 
                  type="button" 
                  onClick={() => setShowDetailModal(false)}
                  style={{
                    background: '#ffc107',
                    border: 'none',
                    borderRadius: '4px',
                    padding: 'clamp(6px, 1.5vw, 8px) clamp(8px, 2vw, 12px)',
                    cursor: 'pointer',
                    fontSize: 'clamp(1rem, 2.5vw, 1.2rem)',
                    fontWeight: 'bold',
                    color: '#000',
                    lineHeight: 1
                  }}
                  aria-label="Close"
                >
                  ×
                </button>
              </div>

              <div className="modal-body p-0" style={{ overflowY: 'auto', flex: 1 }}>
                {/* Doctor Main Photo */}
                {selectedDoctor.photo && (
                  <div className="text-center mb-3 mb-md-4 p-2 p-md-3">
                    <img 
                      src={selectedDoctor.photo.startsWith('http') ? selectedDoctor.photo : `${BASE_IMAGE_URL}${selectedDoctor.photo}`}
                      alt={selectedDoctor.name}
                      className="rounded-3 shadow"
                      style={{ 
                        width: 'clamp(100px, 25vw, 150px)', 
                        height: 'clamp(100px, 25vw, 150px)', 
                        objectFit: 'cover',
                        border: '4px solid #e0e7ff'
                      }}
                      onError={(e) => {
                        e.currentTarget.src = 'https://via.placeholder.com/150?text=No+Photo';
                      }}
                    />
                  </div>
                )}

                {/* Doctor Information Section */}
                <div className="mb-0">
                  <div className="bg-primary bg-opacity-10 p-2 p-md-3 border-start border-primary border-4">
                    <h6 className="fw-bold text-dark mb-0" style={{ fontSize: 'clamp(0.85rem, 2.5vw, 1rem)' }}>👨‍⚕️ Doctor Information</h6>
                  </div>
                  <div className="table-responsive">
                    <table className="table table-borderless mb-0" style={{ fontSize: 'clamp(0.75rem, 2vw, 0.9rem)' }}>
                      <tbody>
                        <tr>
                          <td className="text-muted fw-semibold" style={{ width: '35%' }}>Unique ID:</td>
                          <td className="fw-semibold text-break">{selectedDoctor.doctorUniqueID}</td>
                        </tr>
                        <tr>
                          <td className="text-muted fw-semibold">Status:</td>
                          <td>
                            <span className="badge" style={{ backgroundColor: selectedDoctor.isActive ? '#00FF00' : '#FFFF00', color: '#000000' }}>
                              {selectedDoctor.isActive ? '✓ Active' : '✕ Inactive'}
                            </span>
                          </td>
                        </tr>
                        <tr>
                          <td className="text-muted fw-semibold">Name:</td>
                          <td className="fw-semibold">{selectedDoctor.name}</td>
                        </tr>
                        <tr>
                          <td className="text-muted fw-semibold">Phone:</td>
                          <td className="fw-semibold">
                            <a href={`tel:${selectedDoctor.phone}`} className="text-decoration-none">{selectedDoctor.phone}</a>
                          </td>
                        </tr>
                        <tr>
                          <td className="text-muted fw-semibold">Designation:</td>
                          <td className="fw-semibold text-capitalize">{selectedDoctor.designation || 'N/A'}</td>
                        </tr>
                        <tr>
                          <td className="text-muted fw-semibold">Specialization:</td>
                          <td>
                            <span className="badge bg-info text-dark">
                              {getSpecializationName(selectedDoctor.specialization)}
                            </span>
                          </td>
                        </tr>
                        <tr>
                          <td className="text-muted fw-semibold">Experience:</td>
                          <td className="fw-semibold">{selectedDoctor.experience ? `${selectedDoctor.experience} years` : 'N/A'}</td>
                        </tr>
                        <tr>
                          <td className="text-muted fw-semibold">Consultation Fee:</td>
                          <td className="fw-semibold text-success" style={{ fontSize: 'clamp(1rem, 3vw, 1.25rem)' }}>₹{selectedDoctor.consultationFee || 0}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Professional Details Section */}
                <div className="mb-0">
                  <div className="bg-success bg-opacity-10 p-3 border-start border-success border-4">
                    <h6 className="fw-bold text-dark mb-0">🎓 Professional Details</h6>
                  </div>
                  <table className="table table-borderless mb-0">
                    <tbody>
                      <tr>
                        <td className="text-muted fw-semibold" style={{ width: '35%' }}>Degrees:</td>
                        <td>
                          <div className="d-flex gap-2 flex-wrap">
                            {selectedDoctor.degrees && selectedDoctor.degrees.length > 0 ? (
                              selectedDoctor.degrees.map((degree, idx) => (
                                <span key={idx} className="badge bg-primary">{degree}</span>
                              ))
                            ) : (
                              <span className="text-muted">N/A</span>
                            )}
                          </div>
                        </td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Available Days:</td>
                        <td>
                          <div className="d-flex gap-2 flex-wrap">
                            {selectedDoctor.availableDays && selectedDoctor.availableDays.length > 0 ? (
                              selectedDoctor.availableDays.map((day, idx) => (
                                <span key={idx} className="badge bg-success">{day}</span>
                              ))
                            ) : (
                              <span className="text-muted">N/A</span>
                            )}
                          </div>
                        </td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Timings:</td>
                        <td>
                          <span className="badge bg-warning text-dark">
                            {selectedDoctor.timings?.from && selectedDoctor.timings?.to 
                              ? `${selectedDoctor.timings.from} - ${selectedDoctor.timings.to}` 
                              : 'N/A'}
                          </span>
                        </td>
                      </tr>
                      {selectedDoctor.serviceDiscounts && selectedDoctor.serviceDiscounts.length > 0 && (
                        <tr>
                          <td className="text-muted fw-semibold">Service Discounts:</td>
                          <td>
                            <div className="d-flex gap-2 flex-wrap">
                              {selectedDoctor.serviceDiscounts.map((discount, idx) => (
                                <span key={idx} className="badge bg-danger">
                                  {typeof discount === 'object' ? `${discount.service || 'Service'}: ${discount.discount || 0}%` : discount}
                                </span>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Photos Gallery Section - ALWAYS VISIBLE */}
                <div className="mb-0">
                  <div className="bg-info bg-opacity-10 p-3 border-start border-info border-4">
                    <h6 className="fw-bold text-dark mb-0">
                      📸 Photos Gallery 
                      <span className="badge bg-info ms-2">
                        {selectedDoctor.photos ? selectedDoctor.photos.length : 'undefined'}
                      </span>
                    </h6>
                  </div>
                  <div className="p-3">
                    {selectedDoctor.photos && selectedDoctor.photos.length > 0 ? (
                      <div className="row g-2">
                        {selectedDoctor.photos.map((photo: any, idx: number) => {
                          const photoData = typeof photo === 'string' ? photo : (photo?.url || null);
                          if (!photoData) return null;
                          
                          const photoUrl = photoData.startsWith('http') ? photoData : `${BASE_IMAGE_URL}${photoData}`;
                          const caption = typeof photo === 'object' ? photo?.caption : '';
                          
                          return (
                            <div key={idx} className="col-4 col-md-3">
                              <div className="position-relative">
                                <img 
                                  src={photoUrl}
                                  alt={`${selectedDoctor.name} - Photo ${idx + 1}`}
                                  className="img-fluid rounded-2 shadow-sm"
                                  style={{ 
                                    width: '100%', 
                                    height: '120px', 
                                    objectFit: 'cover',
                                    cursor: 'pointer',
                                    border: '3px solid #e0e7ff'
                                  }}
                                  onClick={() => {
                                    setCarouselPhotos(selectedDoctor.photos || []);
                                    setCurrentPhotoIndex(idx);
                                    setShowPhotoCarousel(true);
                                  }}
                                  onError={(e) => {
                                    e.currentTarget.src = 'https://via.placeholder.com/120x120?text=Photo+' + (idx + 1);
                                  }}
                                  title={caption || `Photo ${idx + 1}`}
                                />
                                <span className="position-absolute bottom-0 end-0 badge bg-primary m-1">
                                  {idx + 1}
                                </span>
                              </div>
                              {caption && (
                                <small className="text-muted d-block mt-1 text-center text-truncate">{caption}</small>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="alert alert-warning small mb-0">
                        <strong>Debug Info:</strong>
                        <br />
                        Photos field exists: {selectedDoctor.photos ? 'Yes' : 'No'}
                        <br />
                        Photos type: {typeof selectedDoctor.photos}
                        <br />
                        Photos length: {selectedDoctor.photos?.length || 0}
                        <br />
                        Raw value: {JSON.stringify(selectedDoctor.photos)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Certificates Section */}
                <div className="mb-0">
                  <div className="bg-warning bg-opacity-10 p-3 border-start border-warning border-4">
                    <h6 className="fw-bold text-dark mb-0">📜 Certificates</h6>
                  </div>
                  <div className="p-3">
                    {selectedDoctor.certificates && selectedDoctor.certificates.length > 0 ? (
                      <div className="row g-2">
                        {selectedDoctor.certificates.map((cert: any, idx: number) => {
                          const certData = typeof cert === 'string' ? cert : (cert?.url || null);
                          if (!certData) return null;
                          
                          const certUrl = certData.startsWith('http') ? certData : `${BASE_IMAGE_URL}${certData}`;
                          const certName = typeof cert === 'object' ? cert?.name : `Certificate ${idx + 1}`;
                          
                          return (
                            <div key={idx} className="col-6 col-md-4">
                              <div 
                                className="p-3 border rounded-3 bg-light text-center hover-shadow"
                                style={{ cursor: 'pointer', transition: 'all 0.3s' }}
                                onClick={() => window.open(certUrl, '_blank')}
                              >
                                <div className="mb-2" style={{ fontSize: '2.5rem' }}>📄</div>
                                <small className="text-muted d-block fw-semibold text-truncate" title={certName}>
                                  {certName}
                                </small>
                                <button className="btn btn-sm btn-primary mt-2">
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="me-1">
                                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                                    <circle cx="12" cy="12" r="3"></circle>
                                  </svg>
                                  View
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="alert alert-info small mb-0">
                        No certificates uploaded
                      </div>
                    )}
                  </div>
                </div>

                {/* Provider Information Section */}
                <div className="mb-0">
                  <div className="bg-danger bg-opacity-10 p-3 border-start border-danger border-4">
                    <h6 className="fw-bold text-dark mb-0">🏥 Provider Information</h6>
                  </div>
                  <table className="table table-borderless mb-0">
                    <tbody>
                      <tr>
                        <td className="text-muted fw-semibold" style={{ width: '35%' }}>Provider Type:</td>
                        <td>{getProviderTypeBadge(selectedDoctor.providerType)}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Provider Name:</td>
                        <td className="fw-semibold">{selectedDoctor.providerName}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Provider ID:</td>
                        <td className="fw-semibold">{selectedDoctor.providerUniqueID}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Provider Email:</td>
                        <td className="fw-semibold">{selectedDoctor.providerEmail}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Provider Phone:</td>
                        <td className="fw-semibold">{selectedDoctor.providerPhone}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Address:</td>
                        <td className="fw-semibold">{selectedDoctor.providerAddress?.city || 'N/A'}, {selectedDoctor.providerAddress?.state || ''}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
              
              <div className="modal-footer border-0 bg-light rounded-bottom-4" style={{ flexShrink: 0 }}>
                <button 
                  type="button" 
                  className="btn btn-secondary px-4 rounded-3" 
                  onClick={() => setShowDetailModal(false)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Photo Carousel Modal */}
      {showPhotoCarousel && carouselPhotos.length > 0 && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.95)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '2rem'
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowPhotoCarousel(false);
            }
          }}
        >
          {/* Close Button */}
          <button
            onClick={() => setShowPhotoCarousel(false)}
            className="btn btn-light"
            style={{
              position: 'absolute',
              top: '1rem',
              right: '1rem',
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              fontSize: '1.5rem',
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 10001,
              opacity: 0.8
            }}
          >
            ✕
          </button>

          {/* Previous Button */}
          {carouselPhotos.length > 1 && (
            <button
              onClick={() => setCurrentPhotoIndex((prev) => (prev === 0 ? carouselPhotos.length - 1 : prev - 1))}
              className="btn btn-light"
              style={{
                position: 'absolute',
                left: '1rem',
                top: '50%',
                transform: 'translateY(-50%)',
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                fontSize: '2rem',
                padding: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 10001,
                opacity: 0.8
              }}
            >
              ‹
            </button>
          )}

          {/* Next Button */}
          {carouselPhotos.length > 1 && (
            <button
              onClick={() => setCurrentPhotoIndex((prev) => (prev === carouselPhotos.length - 1 ? 0 : prev + 1))}
              className="btn btn-light"
              style={{
                position: 'absolute',
                right: '1rem',
                top: '50%',
                transform: 'translateY(-50%)',
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                fontSize: '2rem',
                padding: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 10001,
                opacity: 0.8
              }}
            >
              ›
            </button>
          )}

          {/* Main Photo Container */}
          <div style={{
            maxWidth: '90vw',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '1rem'
          }}>
            <img
              src={(() => {
                const photo = carouselPhotos[currentPhotoIndex];
                const photoData = typeof photo === 'string' ? photo : (photo?.url || '');
                return photoData.startsWith('http') ? photoData : `${BASE_IMAGE_URL}${photoData}`;
              })()}
              alt={`Photo ${currentPhotoIndex + 1}`}
              style={{
                maxWidth: '100%',
                maxHeight: '80vh',
                objectFit: 'contain',
                borderRadius: '12px',
                boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)'
              }}
              onError={(e) => {
                e.currentTarget.src = 'https://via.placeholder.com/800x600?text=Photo+Not+Available';
              }}
            />
            
            {/* Photo Counter */}
            <div 
              className="badge bg-light text-dark"
              style={{
                padding: '0.5rem 1rem',
                fontSize: '0.875rem',
                fontWeight: '600'
              }}
            >
              {currentPhotoIndex + 1} / {carouselPhotos.length}
            </div>

            {/* Caption */}
            {typeof carouselPhotos[currentPhotoIndex] === 'object' && carouselPhotos[currentPhotoIndex]?.caption && (
              <div 
                className="badge bg-light text-dark"
                style={{
                  padding: '0.75rem 1.5rem',
                  fontSize: '0.9375rem',
                  maxWidth: '600px',
                  textAlign: 'center',
                  whiteSpace: 'normal'
                }}
              >
                {carouselPhotos[currentPhotoIndex].caption}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorsManagement;
