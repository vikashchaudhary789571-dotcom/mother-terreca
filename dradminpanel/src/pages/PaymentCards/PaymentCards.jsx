import { useEffect, useState } from 'react';
import { paymentCardAPI, BASE_IMAGE_URL } from '../../config/api';
import { FiSearch, FiEye, FiUpload, FiCreditCard, FiToggleLeft, FiToggleRight, FiX, FiImage } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const PaymentCards = () => {
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCards, setTotalCards] = useState(0);
  const [selectedCard, setSelectedCard] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);
  
  // Global card images (for all cards)
  const [globalFrontImage, setGlobalFrontImage] = useState(null);
  const [globalBackImage, setGlobalBackImage] = useState(null);
  const [globalFrontPreview, setGlobalFrontPreview] = useState(null);
  const [globalBackPreview, setGlobalBackPreview] = useState(null);
  const [showGlobalUploadSection, setShowGlobalUploadSection] = useState(false);
  const [uploadingGlobal, setUploadingGlobal] = useState(false);
  
  // Current card design images (from first card)
  const [currentCardFrontImage, setCurrentCardFrontImage] = useState(null);
  const [currentCardBackImage, setCurrentCardBackImage] = useState(null);

  // Fetch cards on page change or filter change
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchCards();
    }, 400);

    return () => clearTimeout(delayDebounceFn);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, statusFilter, searchTerm]);

  const fetchCards = async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: 10,
        search: searchTerm,
        status: statusFilter !== 'all' ? statusFilter : ''
      };

      const response = await paymentCardAPI.getAll(params);
      console.log('Cards response:', response.data);

      if (response.data.success) {
        const cardsData = response.data.data.cards || [];
        setCards(cardsData);
        setTotalPages(response.data.data.pagination?.pages || 1);
        setTotalCards(response.data.data.pagination?.total || 0);
        
        // Set current card design images from first card (if exists)
        if (cardsData.length > 0 && cardsData[0]) {
          console.log('First card frontImage:', cardsData[0].frontImage);
          console.log('First card backImage:', cardsData[0].backImage);
          setCurrentCardFrontImage(cardsData[0].frontImage || null);
          setCurrentCardBackImage(cardsData[0].backImage || null);
        } else {
          console.log('No cards found in response');
        }
      }
    } catch (error) {
      console.error('Fetch cards error:', error);
      toast.error(error.response?.data?.message || 'Failed to fetch payment cards');
    } finally {
      setLoading(false);
    }
  };

  const handleViewCard = async (cardId) => {
    try {
      const response = await paymentCardAPI.getById(cardId);
      if (response.data.success) {
        setSelectedCard(response.data.data);
        setShowViewModal(true);
      }
    } catch (error) {
      console.error('Get card error:', error);
      toast.error(error.response?.data?.message || 'Failed to fetch card details');
    }
  };

  const handleToggleStatus = async (cardId) => {
    try {
      const response = await paymentCardAPI.toggleStatus(cardId);
      if (response.data.success) {
        toast.success(response.data.message);
        fetchCards();
      }
    } catch (error) {
      console.error('Toggle status error:', error);
      toast.error(error.response?.data?.message || 'Failed to toggle card status');
    }
  };

  // Handle global image upload for all cards
  const handleGlobalFrontImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setGlobalFrontImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setGlobalFrontPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGlobalBackImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setGlobalBackImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setGlobalBackPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUploadGlobalImages = async () => {
    if (!globalFrontImage && !globalBackImage) {
      toast.error('Please select at least one image to upload');
      return;
    }

    if (!window.confirm('This will update images for all payment cards. Continue?')) {
      return;
    }

    try {
      setUploadingGlobal(true);
      const formData = new FormData();
      if (globalFrontImage) {
        formData.append('frontImage', globalFrontImage);
      }
      if (globalBackImage) {
        formData.append('backImage', globalBackImage);
      }

      // Upload to all cards
      const response = await paymentCardAPI.updateAllImages(formData);
      if (response.data.success) {
        toast.success(response.data.message || 'Images uploaded to all cards successfully');
        setGlobalFrontImage(null);
        setGlobalBackImage(null);
        setGlobalFrontPreview(null);
        setGlobalBackPreview(null);
        setShowGlobalUploadSection(false);
        fetchCards();
      }
    } catch (error) {
      console.error('Upload global images error:', error);
      toast.error(error.response?.data?.message || 'Failed to upload images to all cards');
    } finally {
      setUploadingGlobal(false);
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  const getImageUrl = (imagePath) => {
    if (!imagePath) return null;
    
    console.log('getImageUrl called with:', imagePath);
    
    // If already a full URL, return as is
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      console.log('Returning full URL:', imagePath);
      return imagePath;
    }
    
    // Replace backslashes with forward slashes (Windows path fix)
    let cleanPath = imagePath.replace(/\\/g, '/');
    
    // Remove leading slash if present to avoid double slashes
    cleanPath = cleanPath.startsWith('/') ? cleanPath.substring(1) : cleanPath;
    
    const finalUrl = `${BASE_IMAGE_URL}/${cleanPath}`;
    console.log('Generated URL:', finalUrl);
    return finalUrl;
  };

  return (
    <div className="container-fluid py-4">
      {/* Header */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-3">
        <div>
          <h2 className="mb-1">
            <FiCreditCard className="me-2" />
            Payment Cards Management
          </h2>
          <p className="text-muted mb-0 d-none d-md-block">Manage app user payment cards and images</p>
        </div>
        <button 
          className="btn btn-primary btn-sm"
          onClick={() => setShowGlobalUploadSection(!showGlobalUploadSection)}
          style={{ whiteSpace: 'nowrap' }}
        >
          <FiUpload className="me-1" />
          {showGlobalUploadSection ? 'Hide' : 'Upload'}
        </button>
      </div>

      {/* Global Image Upload Section */}
      {showGlobalUploadSection && (
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-header bg-primary bg-opacity-10">
            <h5 className="mb-0">
              <FiCreditCard className="me-2" />
              Upload Card Images for All Cards
            </h5>
          </div>
          <div className="card-body">
            <div className="alert alert-warning mb-4">
              <strong>⚠️ Important:</strong> These images will be uploaded to ALL payment cards in the system. 
              This action will replace existing images for all cards.
            </div>
            
            <div className="row">
              {/* Front Image Upload */}
              <div className="col-md-6 mb-3">
                <label className="form-label fw-semibold">Front Image</label>
                <input
                  type="file"
                  className="form-control"
                  accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,image/bmp,image/svg+xml,image/tiff,image/x-icon,image/heic,image/heif"
                  onChange={handleGlobalFrontImageChange}
                  disabled={uploadingGlobal}
                />
                <small className="text-muted">Supported: JPG, PNG, GIF, WEBP, BMP, SVG, TIFF, ICO, HEIC (Max 5MB)</small>
                {globalFrontPreview && (
                  <div className="mt-3">
                    <div className="position-relative d-inline-block">
                      <img
                        src={globalFrontPreview}
                        alt="Front Preview"
                        className="img-fluid rounded border"
                        style={{ maxHeight: '200px', objectFit: 'cover' }}
                      />
                      <button
                        className="btn btn-sm btn-danger position-absolute top-0 end-0 m-2"
                        onClick={() => {
                          setGlobalFrontImage(null);
                          setGlobalFrontPreview(null);
                        }}
                        disabled={uploadingGlobal}
                      >
                        <FiX />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Back Image Upload */}
              <div className="col-md-6 mb-3">
                <label className="form-label fw-semibold">Back Image</label>
                <input
                  type="file"
                  className="form-control"
                  accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,image/bmp,image/svg+xml,image/tiff,image/x-icon,image/heic,image/heif"
                  onChange={handleGlobalBackImageChange}
                  disabled={uploadingGlobal}
                />
                <small className="text-muted">Supported: JPG, PNG, GIF, WEBP, BMP, SVG, TIFF, ICO, HEIC (Max 5MB)</small>
                {globalBackPreview && (
                  <div className="mt-3">
                    <div className="position-relative d-inline-block">
                      <img
                        src={globalBackPreview}
                        alt="Back Preview"
                        className="img-fluid rounded border"
                        style={{ maxHeight: '200px', objectFit: 'cover' }}
                      />
                      <button
                        className="btn btn-sm btn-danger position-absolute top-0 end-0 m-2"
                        onClick={() => {
                          setGlobalBackImage(null);
                          setGlobalBackPreview(null);
                        }}
                        disabled={uploadingGlobal}
                      >
                        <FiX />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="d-flex gap-2 justify-content-end">
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setShowGlobalUploadSection(false);
                  setGlobalFrontImage(null);
                  setGlobalBackImage(null);
                  setGlobalFrontPreview(null);
                  setGlobalBackPreview(null);
                }}
                disabled={uploadingGlobal}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleUploadGlobalImages}
                disabled={uploadingGlobal || (!globalFrontImage && !globalBackImage)}
              >
                {uploadingGlobal ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" />
                    Uploading to all cards...
                  </>
                ) : (
                  <>
                    <FiUpload className="me-2" />
                    Upload to All Cards
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Current Card Design Display */}
      {totalCards > 0 && (
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-header bg-info bg-opacity-10">
            <h5 className="mb-0">
              <FiImage className="me-2" />
              Current Card Design
            </h5>
          </div>
          <div className="card-body">
            {(currentCardFrontImage || currentCardBackImage) ? (
              <>
                <p className="text-muted mb-3">
                  This is the current card design being used for all payment cards in the system.
                </p>
                <div className="row">
                  {/* Front Image */}
                  {currentCardFrontImage ? (
                    <div className="col-md-6 mb-3">
                      <div className="card">
                        <div className="card-body">
                          <h6 className="mb-3 text-center">Front Side</h6>
                          <img
                            src={getImageUrl(currentCardFrontImage)}
                            alt="Card Front"
                            className="img-fluid rounded border shadow-sm"
                            style={{ width: '100%', maxHeight: '250px', objectFit: 'contain' }}
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="col-md-6 mb-3">
                      <div className="card bg-light">
                        <div className="card-body text-center py-5">
                          <FiImage size={48} className="text-muted mb-2" />
                          <p className="text-muted mb-0">No front image uploaded</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Back Image */}
                  {currentCardBackImage ? (
                    <div className="col-md-6 mb-3">
                      <div className="card">
                        <div className="card-body">
                          <h6 className="mb-3 text-center">Back Side</h6>
                          <img
                            src={getImageUrl(currentCardBackImage)}
                            alt="Card Back"
                            className="img-fluid rounded border shadow-sm"
                            style={{ width: '100%', maxHeight: '250px', objectFit: 'contain' }}
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="col-md-6 mb-3">
                      <div className="card bg-light">
                        <div className="card-body text-center py-5">
                          <FiImage size={48} className="text-muted mb-2" />
                          <p className="text-muted mb-0">No back image uploaded</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="text-center py-4">
                <FiImage size={64} className="text-muted mb-3" />
                <h6 className="text-muted">No card images uploaded yet</h6>
                <p className="text-muted mb-0">
                  Use the "Upload Images for All Cards" button above to upload card design images.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="row mb-4">
        <div className="col-md-4 mb-3">
          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <div className="d-flex align-items-center">
                <div className="flex-shrink-0">
                  <div className="bg-primary bg-opacity-10 p-3 rounded">
                    <FiCreditCard className="text-primary" size={24} />
                  </div>
                </div>
                <div className="flex-grow-1 ms-3">
                  <h6 className="text-muted mb-1">Total Cards</h6>
                  <h3 className="mb-0">{totalCards}</h3>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-3">
            {/* Search */}
            <div className="col-12 col-md-8">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0">
                  <FiSearch />
                </span>
                <input
                  type="text"
                  className="form-control border-start-0"
                  placeholder="Search by card ID, name, phone..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </div>
            </div>

            {/* Status Filter */}
            <div className="col-12 col-md-4">
              <select
                className="form-select"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Cards Table */}
      <div className="card border-0 shadow-sm">
        <div className="card-body">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
            </div>
          ) : cards.length === 0 ? (
            <div className="text-center py-5">
              <FiCreditCard size={48} className="text-muted mb-3" />
              <p className="text-muted">No payment cards found</p>
            </div>
          ) : (
            <>
              <div className="table-responsive" style={{ overflowX: 'auto' }}>
                <table className="table table-hover align-middle" style={{ minWidth: '800px' }}>
                  <thead className="table-light">
                    <tr>
                      <th className="text-nowrap">Card ID</th>
                      <th className="text-nowrap">User Details</th>
                      <th className="text-nowrap">Status</th>
                      <th className="text-nowrap">Created At</th>
                      <th className="text-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cards.map((card) => (
                      <tr key={card._id}>
                        <td className="text-nowrap">
                          <span className="badge bg-dark">{card.cardId}</span>
                        </td>
                        <td className="text-nowrap">
                          <div>
                            <div className="fw-semibold">{card.appUser?.name || 'N/A'}</div>
                            <small className="text-muted">{card.appUser?.phone || 'N/A'}</small>
                          </div>
                        </td>
                        <td className="text-nowrap">
                          {card.isActive ? (
                            <span className="badge bg-success">Active</span>
                          ) : (
                            <span className="badge bg-danger">Inactive</span>
                          )}
                        </td>
                        <td className="text-nowrap">{format(new Date(card.createdAt), 'dd MMM yyyy')}</td>
                        <td className="text-nowrap">
                          <div className="btn-group btn-group-sm">
                            <button
                              className="btn btn-outline-primary"
                              onClick={() => handleViewCard(card._id)}
                              title="View Details"
                            >
                              <FiEye />
                            </button>
                            <button
                              className="btn btn-outline-warning"
                              onClick={() => handleToggleStatus(card._id)}
                              title="Toggle Status"
                            >
                              {card.isActive ? <FiToggleRight /> : <FiToggleLeft />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center mt-4 gap-3">
                  <div className="text-muted">
                    Page {currentPage} of {totalPages}
                  </div>
                  <nav>
                    <ul className="pagination mb-0">
                      <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                        <button
                          className="page-link"
                          onClick={() => handlePageChange(currentPage - 1)}
                          disabled={currentPage === 1}
                        >
                          Previous
                        </button>
                      </li>
                      {[...Array(Math.min(5, totalPages))].map((_, idx) => {
                        const pageNum = idx + 1;
                        return (
                          <li
                            key={pageNum}
                            className={`page-item ${currentPage === pageNum ? 'active' : ''}`}
                          >
                            <button
                              className="page-link"
                              onClick={() => handlePageChange(pageNum)}
                            >
                              {pageNum}
                            </button>
                          </li>
                        );
                      })}
                      <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                        <button
                          className="page-link"
                          onClick={() => handlePageChange(currentPage + 1)}
                          disabled={currentPage === totalPages}
                        >
                          Next
                        </button>
                      </li>
                    </ul>
                  </nav>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* View Card Modal */}
      {showViewModal && selectedCard && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)', overflowY: 'auto' }}>
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content">
              <div className="modal-header border-bottom">
                <h5 className="modal-title">Card Details</h5>
                <button
                  type="button"
                  className="btn btn-light border rounded"
                  onClick={() => setShowViewModal(false)}
                  style={{ 
                    width: '36px', 
                    height: '36px', 
                    padding: 0, 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                  aria-label="Close"
                >
                  <FiX size={20} />
                </button>
              </div>
              <div className="modal-body">
                <div className="row">
                  {/* Card Info */}
                  <div className="col-md-6 mb-3">
                    <h6 className="text-muted mb-3">Card Information</h6>
                    <div className="mb-2">
                      <strong>Card ID:</strong>{' '}
                      <span className="badge bg-dark">{selectedCard.card.cardId}</span>
                    </div>
                    <div className="mb-2">
                      <strong>Status:</strong>{' '}
                      {selectedCard.card.isActive ? (
                        <span className="badge bg-success">Active</span>
                      ) : (
                        <span className="badge bg-danger">Inactive</span>
                      )}
                    </div>
                    <div className="mb-2">
                      <strong>Created:</strong>{' '}
                      {format(new Date(selectedCard.card.createdAt), 'dd MMM yyyy, hh:mm a')}
                    </div>
                  </div>

                  {/* User Info */}
                  <div className="col-md-6 mb-3">
                    <h6 className="text-muted mb-3">User Information</h6>
                    <div className="mb-2">
                      <strong>Name:</strong> {selectedCard.card.appUser?.name || 'N/A'}
                    </div>
                    <div className="mb-2">
                      <strong>Phone:</strong> {selectedCard.card.appUser?.phone || 'N/A'}
                    </div>
                    <div className="mb-2">
                      <strong>Email:</strong> {selectedCard.card.appUser?.email || 'N/A'}
                    </div>
                  </div>

                  {/* Wallet Info */}
                  {selectedCard.wallet && (
                    <div className="col-md-12 mb-3">
                      <h6 className="text-muted mb-3">Wallet Information</h6>
                      <div className="row">
                        <div className="col-md-4">
                          <div className="card bg-primary bg-opacity-10">
                            <div className="card-body text-center">
                              <small className="text-muted">Balance</small>
                              <h4 className="mb-0">₹{selectedCard.wallet.balance || 0}</h4>
                            </div>
                          </div>
                        </div>
                        <div className="col-md-4">
                          <div className="card bg-success bg-opacity-10">
                            <div className="card-body text-center">
                              <small className="text-muted">Lifetime Earned</small>
                              <h4 className="mb-0">₹{selectedCard.wallet.lifetimeEarned || 0}</h4>
                            </div>
                          </div>
                        </div>
                        <div className="col-md-4">
                          <div className="card bg-danger bg-opacity-10">
                            <div className="card-body text-center">
                              <small className="text-muted">Lifetime Spent</small>
                              <h4 className="mb-0">₹{selectedCard.wallet.lifetimeSpent || 0}</h4>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="modal-footer border-top">
                <button
                  type="button"
                  className="btn btn-secondary w-100 w-sm-auto"
                  onClick={() => setShowViewModal(false)}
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

export default PaymentCards;
