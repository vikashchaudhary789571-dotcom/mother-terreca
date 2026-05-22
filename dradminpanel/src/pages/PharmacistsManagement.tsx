import { useState, useEffect } from 'react';
import api, { BASE_IMAGE_URL } from '../config/api';

interface Pharmacist {
  pharmacistId: string;
  pharmacistUniqueID: string;
  name: string;
  phone: string;
  designation: string;
  specialization: any;
  registrationNumber: string;
  degrees: string[];
  certificates?: any[];
  photos?: any[];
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

const PharmacistsManagement = () => {
  const [pharmacists, setPharmacists] = useState<Pharmacist[]>([]);
  const [filteredPharmacists, setFilteredPharmacists] = useState<Pharmacist[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPharmacist, setSelectedPharmacist] = useState<Pharmacist | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  
  // Photo Carousel States
  const [showPhotoCarousel, setShowPhotoCarousel] = useState(false);
  const [carouselPhotos, setCarouselPhotos] = useState<any[]>([]);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);

  useEffect(() => {
    fetchPharmacists();
  }, []);

  useEffect(() => {
    filterPharmacistsList();
  }, [searchQuery, pharmacists]);

  const fetchPharmacists = async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/pharmacists');
      if (response.data.success) {
        setPharmacists(response.data.data);
        setFilteredPharmacists(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching pharmacists:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterPharmacistsList = () => {
    let filtered = pharmacists;

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(pharm =>
        pharm.name?.toLowerCase().includes(query) ||
        pharm.pharmacistUniqueID?.toLowerCase().includes(query) ||
        pharm.providerName?.toLowerCase().includes(query) ||
        pharm.providerUniqueID?.toLowerCase().includes(query) ||
        pharm.phone?.includes(query) ||
        pharm.registrationNumber?.toLowerCase().includes(query) ||
        pharm.designation?.toLowerCase().includes(query)
      );
    }

    setFilteredPharmacists(filtered);
  };

  const handleViewDetails = (pharmacist: Pharmacist) => {
    setSelectedPharmacist(pharmacist);
    setShowDetailModal(true);
  };

  if (loading) {
    return (
      <div className="container-fluid p-2 p-md-4">
        <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
          <div className="text-center">
            <div className="spinner-border text-primary" role="status" style={{ width: '3rem', height: '3rem' }}>
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="text-muted mt-3">Loading pharmacists...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid p-2 p-md-4">
      {/* Page Header */}
      <div className="card border-0 rounded-4 shadow-lg mb-3 mb-md-4 text-white" style={{ background: 'linear-gradient(135deg, #ec4899 0%, #db2777 100%)' }}>
        <div className="card-body p-3 p-md-4">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
            <div>
              <h2 className="mb-2 fw-bold fs-4 fs-md-3">
                💊 Pharmacists Management
              </h2>
              <p className="mb-0 opacity-90 small">
                View and manage all pharmacists from medical stores
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="row g-0 mb-3 mb-md-4">
        <div className="col-6 col-lg-6">
          <div className="card border-0 rounded-3 h-100 shadow-sm" style={{ background: '#ec4899' }}>
            <div className="card-body p-2 p-md-3">
              <div className="d-flex align-items-center gap-2">
                <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: '45px', height: '45px', background: 'rgba(255,255,255,0.25)' }}>
                  <span style={{ fontSize: '1.5rem' }}>💊</span>
                </div>
                <div>
                  <div className="fs-4 fw-bold text-white">{pharmacists.length}</div>
                  <div className="text-white small" style={{ opacity: 0.9 }}>Total Pharmacists</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-lg-6">
          <div className="card border-0 rounded-3 h-100 shadow-sm" style={{ background: '#f59e0b' }}>
            <div className="card-body p-2 p-md-3">
              <div className="d-flex align-items-center gap-2">
                <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: '45px', height: '45px', background: 'rgba(255,255,255,0.25)' }}>
                  <span style={{ fontSize: '1.5rem' }}>🏪</span>
                </div>
                <div>
                  <div className="fs-4 fw-bold text-white">{[...new Set(pharmacists.map(p => p.providerId))].length}</div>
                  <div className="text-white small" style={{ opacity: 0.9 }}>Medical Stores</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="mb-3 mb-md-4">
        <div className="d-flex flex-column flex-sm-row gap-2">
          <div className="position-relative flex-grow-1">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" className="position-absolute top-50 translate-middle-y ms-3">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="text"
              className="form-control ps-5 border-2 rounded-3 shadow-sm"
              placeholder="🔍 Search by pharmacist name, ID, provider name, registration number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoComplete="off"
              style={{ fontSize: '1rem', padding: '0.75rem 1rem 0.75rem 2.75rem' }}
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
        </div>
        {searchQuery && (
          <div className="mt-2 text-muted small">
            {filteredPharmacists.length > 0 ? (
              <span>Found <strong>{filteredPharmacists.length}</strong> pharmacist{filteredPharmacists.length !== 1 ? 's' : ''} matching "<strong>{searchQuery}</strong>"</span>
            ) : (
              <span>No results found for "<strong>{searchQuery}</strong>"</span>
            )}
          </div>
        )}
      </div>

      {/* Results Info */}
      <div className="mb-2">
        <span className="text-muted small">
          Showing <strong>{filteredPharmacists.length}</strong> of <strong>{pharmacists.length}</strong> pharmacists
        </span>
      </div>

      {/* Table */}
      <div className="card border-0 shadow-lg rounded-4 overflow-hidden">
        <div className="table-responsive" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <table className="table table-hover table-bordered align-middle mb-0" style={{ borderCollapse: 'separate', borderSpacing: 0, minWidth: '1100px' }}>
            <thead style={{ backgroundColor: '#f8f9fa', position: 'sticky', top: 0, zIndex: 10 }}>
              <tr>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border text-center" style={{ borderColor: '#dee2e6', width: '50px', whiteSpace: 'nowrap' }}>No</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '200px' }}>Pharmacist Name</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '130px', whiteSpace: 'nowrap' }}>Phone</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '150px', whiteSpace: 'nowrap' }}>Registration #</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '150px', whiteSpace: 'nowrap' }}>Designation</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '100px', whiteSpace: 'nowrap' }}>Experience</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '100px', whiteSpace: 'nowrap' }}>Fee</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '180px' }}>Medical Store</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border" style={{ borderColor: '#dee2e6', minWidth: '100px', whiteSpace: 'nowrap' }}>Status</th>
                <th className="py-2 px-2 fw-semibold text-uppercase small text-muted border text-center" style={{ borderColor: '#dee2e6', minWidth: '80px', whiteSpace: 'nowrap' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPharmacists.length > 0 ? (
                filteredPharmacists.map((pharmacist, index) => (
                  <tr key={pharmacist.pharmacistId || index}>
                    <td className="px-2 py-2 text-center border" style={{ borderColor: '#dee2e6', whiteSpace: 'nowrap' }}>
                      <span className="badge bg-primary">{index + 1}</span>
                    </td>
                    <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6' }}>
                      <div className="d-flex align-items-center gap-2">
                        <div className="rounded-circle bg-danger bg-gradient text-white fw-bold d-flex align-items-center justify-content-center" style={{ width: '36px', height: '36px', minWidth: '36px', fontSize: '0.875rem' }}>
                          {pharmacist.name?.charAt(0) || 'P'}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div className="fw-semibold text-dark" style={{ whiteSpace: 'nowrap' }}>{pharmacist.name || 'N/A'}</div>
                          <div className="badge" style={{ background: '#fce7f3', color: '#9f1239', fontFamily: 'monospace', fontSize: '0.65rem' }}>
                            {pharmacist.pharmacistUniqueID || 'N/A'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6', whiteSpace: 'nowrap' }}>
                      <a href={`tel:${pharmacist.phone}`} className="text-decoration-none text-primary fw-medium">
                        {pharmacist.phone || 'N/A'}
                      </a>
                    </td>
                    <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6', whiteSpace: 'nowrap' }}>
                      <span className="badge bg-info">{pharmacist.registrationNumber || 'N/A'}</span>
                    </td>
                    <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6', whiteSpace: 'nowrap' }}>
                      {pharmacist.designation || 'N/A'}
                    </td>
                    <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6', whiteSpace: 'nowrap' }}>
                      {pharmacist.experience ? `${pharmacist.experience} yrs` : 'N/A'}
                    </td>
                    <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6', whiteSpace: 'nowrap' }}>
                      <span className="fw-semibold text-success">₹{pharmacist.consultationFee || 0}</span>
                    </td>
                    <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6' }}>
                      <div>
                        <div className="fw-medium" style={{ whiteSpace: 'nowrap' }}>{pharmacist.providerName}</div>
                        <div className="badge" style={{ background: '#FFFF00', color: '#000000', fontFamily: 'monospace', fontSize: '0.65rem' }}>
                          {pharmacist.providerUniqueID}
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-2 border" style={{ borderColor: '#dee2e6', whiteSpace: 'nowrap' }}>
                      <span className="badge" style={{ backgroundColor: pharmacist.isActive ? '#00FF00' : '#FFFF00', color: '#000000' }}>
                        {pharmacist.isActive ? '✓ Active' : '✕ Inactive'}
                      </span>
                    </td>
                    <td className="px-2 py-2 border text-center" style={{ borderColor: '#dee2e6', whiteSpace: 'nowrap' }}>
                      <button
                        onClick={() => handleViewDetails(pharmacist)}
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
                    <div style={{ fontSize: '3rem', opacity: 0.3 }}>💊</div>
                    <p className="mb-0 mt-2">No pharmacists found</p>
                    {searchQuery && <p className="small">Try adjusting your search query</p>}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      {showDetailModal && selectedPharmacist && (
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
              
              <div 
                className="modal-header text-white border-0 rounded-top-4" 
                style={{ 
                  background: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
                  flexShrink: 0,
                  padding: 'clamp(0.75rem, 2vw, 1rem)'
                }}
              >
                <h5 className="modal-title fw-bold" style={{ fontSize: 'clamp(1rem, 3vw, 1.25rem)' }}>💊 Pharmacist Details</h5>
                <button 
                  type="button" 
                  className="btn text-white fs-3 p-0 border-0 bg-transparent" 
                  onClick={() => setShowDetailModal(false)}
                  style={{ 
                    width: '32px', 
                    height: '32px', 
                    lineHeight: '1',
                    opacity: 0.8,
                    cursor: 'pointer'
                  }}
                  aria-label="Close"
                >
                  ×
                </button>
              </div>

              <div className="modal-body p-0" style={{ overflowY: 'auto', flex: 1 }}>
                {/* Pharmacist Main Photo */}
                {selectedPharmacist.photo && (
                  <div className="text-center mb-3 mb-md-4 p-2 p-md-3">
                    <img 
                      src={selectedPharmacist.photo.startsWith('http') ? selectedPharmacist.photo : `${BASE_IMAGE_URL}${selectedPharmacist.photo}`}
                      alt={selectedPharmacist.name}
                      className="rounded-3 shadow"
                      style={{ 
                        width: 'clamp(100px, 25vw, 150px)', 
                        height: 'clamp(100px, 25vw, 150px)', 
                        objectFit: 'cover',
                        border: '4px solid #fef3c7'
                      }}
                      onError={(e) => {
                        e.currentTarget.src = 'https://via.placeholder.com/150?text=No+Photo';
                      }}
                    />
                  </div>
                )}

                {/* Pharmacist Information Section */}
                <div className="mb-0">
                  <div className="bg-primary bg-opacity-10 p-2 p-md-3 border-start border-primary border-4">
                    <h6 className="fw-bold text-dark mb-0" style={{ fontSize: 'clamp(0.85rem, 2.5vw, 1rem)' }}>💊 Pharmacist Information</h6>
                  </div>
                  <div className="table-responsive">
                    <table className="table table-borderless mb-0" style={{ fontSize: 'clamp(0.75rem, 2vw, 0.9rem)' }}>
                      <tbody>
                        <tr>
                          <td className="text-muted fw-semibold" style={{ width: '35%' }}>Unique ID:</td>
                          <td className="fw-semibold text-break">{selectedPharmacist.pharmacistUniqueID}</td>
                        </tr>
                        <tr>
                          <td className="text-muted fw-semibold">Status:</td>
                          <td>
                            <span className="badge" style={{ backgroundColor: selectedPharmacist.isActive ? '#00FF00' : '#FFFF00', color: '#000000' }}>
                              {selectedPharmacist.isActive ? '✓ Active' : '✕ Inactive'}
                            </span>
                          </td>
                        </tr>
                        <tr>
                          <td className="text-muted fw-semibold">Name:</td>
                          <td className="fw-semibold">{selectedPharmacist.name}</td>
                        </tr>
                        <tr>
                          <td className="text-muted fw-semibold">Phone:</td>
                          <td className="fw-semibold">
                            <a href={`tel:${selectedPharmacist.phone}`} className="text-decoration-none">{selectedPharmacist.phone}</a>
                          </td>
                        </tr>
                        <tr>
                          <td className="text-muted fw-semibold">Registration Number:</td>
                          <td>
                            <span className="badge bg-info text-dark">
                              {selectedPharmacist.registrationNumber || 'N/A'}
                            </span>
                          </td>
                        </tr>
                        <tr>
                          <td className="text-muted fw-semibold">Designation:</td>
                          <td className="fw-semibold text-capitalize">{selectedPharmacist.designation || 'N/A'}</td>
                        </tr>
                        <tr>
                          <td className="text-muted fw-semibold">Experience:</td>
                          <td className="fw-semibold">{selectedPharmacist.experience ? `${selectedPharmacist.experience} years` : 'N/A'}</td>
                        </tr>
                        <tr>
                          <td className="text-muted fw-semibold">Consultation Fee:</td>
                          <td className="fw-semibold text-success" style={{ fontSize: 'clamp(1rem, 3vw, 1.25rem)' }}>₹{selectedPharmacist.consultationFee || 0}</td>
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
                            {selectedPharmacist.degrees && selectedPharmacist.degrees.length > 0 ? (
                              selectedPharmacist.degrees.map((degree, idx) => (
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
                            {selectedPharmacist.availableDays && selectedPharmacist.availableDays.length > 0 ? (
                              selectedPharmacist.availableDays.map((day, idx) => (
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
                            {selectedPharmacist.timings?.from && selectedPharmacist.timings?.to 
                              ? `${selectedPharmacist.timings.from} - ${selectedPharmacist.timings.to}` 
                              : 'N/A'}
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Photos Gallery Section */}
                <div className="mb-0">
                  <div className="bg-info bg-opacity-10 p-3 border-start border-info border-4">
                    <h6 className="fw-bold text-dark mb-0">
                      📸 Photos Gallery 
                      <span className="badge bg-info ms-2">
                        {selectedPharmacist.photos ? selectedPharmacist.photos.length : 0}
                      </span>
                    </h6>
                  </div>
                  <div className="p-3">
                    {selectedPharmacist.photos && selectedPharmacist.photos.length > 0 ? (
                      <div className="row g-2">
                        {selectedPharmacist.photos.map((photo: any, idx: number) => {
                          const photoData = typeof photo === 'string' ? photo : (photo?.url || null);
                          if (!photoData) return null;
                          
                          const photoUrl = photoData.startsWith('http') ? photoData : `${BASE_IMAGE_URL}${photoData}`;
                          const caption = typeof photo === 'object' ? photo?.caption : '';
                          
                          return (
                            <div key={idx} className="col-4 col-md-3">
                              <div className="position-relative">
                                <img 
                                  src={photoUrl}
                                  alt={`${selectedPharmacist.name} - Photo ${idx + 1}`}
                                  className="img-fluid rounded-2 shadow-sm"
                                  style={{ 
                                    width: '100%', 
                                    height: '120px', 
                                    objectFit: 'cover',
                                    cursor: 'pointer',
                                    border: '3px solid #fef3c7'
                                  }}
                                  onClick={() => {
                                    setCarouselPhotos(selectedPharmacist.photos || []);
                                    setCurrentPhotoIndex(idx);
                                    setShowPhotoCarousel(true);
                                  }}
                                  onError={(e) => {
                                    e.currentTarget.src = 'https://via.placeholder.com/120x120?text=Photo+' + (idx + 1);
                                  }}
                                  title={caption || `Photo ${idx + 1}`}
                                />
                                <span className="position-absolute bottom-0 end-0 badge bg-warning m-1">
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
                      <div className="alert alert-info small mb-0">
                        No additional photos available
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
                    {selectedPharmacist.certificates && selectedPharmacist.certificates.length > 0 ? (
                      <div className="row g-2">
                        {selectedPharmacist.certificates.map((cert: any, idx: number) => {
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
                                <button className="btn btn-sm btn-warning mt-2">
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

                {/* Service Discounts Section */}
                {selectedPharmacist.serviceDiscounts && selectedPharmacist.serviceDiscounts.length > 0 && (
                  <div className="mb-0">
                    <div className="bg-danger bg-opacity-10 p-3 border-start border-danger border-4">
                      <h6 className="fw-bold text-dark mb-0">💰 Service Discounts</h6>
                    </div>
                    <div className="p-3">
                      <div className="d-flex gap-2 flex-wrap">
                        {selectedPharmacist.serviceDiscounts.map((discount: any, idx: number) => (
                          <span key={idx} className="badge bg-danger">
                            {typeof discount === 'object' ? `${discount.serviceName || 'Service'}: ${discount.discountPercentage || 0}%` : discount}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Medical Store Information Section */}
                <div className="mb-0">
                  <div className="bg-secondary bg-opacity-10 p-3 border-start border-secondary border-4">
                    <h6 className="fw-bold text-dark mb-0">🏪 Medical Store Information</h6>
                  </div>
                  <table className="table table-borderless mb-0">
                    <tbody>
                      <tr>
                        <td className="text-muted fw-semibold" style={{ width: '35%' }}>Medical Store Name:</td>
                        <td className="fw-semibold">{selectedPharmacist.providerName}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Store ID:</td>
                        <td className="fw-semibold">{selectedPharmacist.providerUniqueID}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Store Email:</td>
                        <td className="fw-semibold">{selectedPharmacist.providerEmail}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Store Phone:</td>
                        <td className="fw-semibold">{selectedPharmacist.providerPhone}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Address:</td>
                        <td className="fw-semibold">{selectedPharmacist.providerAddress?.city || 'N/A'}, {selectedPharmacist.providerAddress?.state || ''}</td>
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

export default PharmacistsManagement;
