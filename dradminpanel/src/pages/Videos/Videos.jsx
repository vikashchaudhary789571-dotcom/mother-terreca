import { useEffect, useState, useCallback } from 'react';
import { videoAPI } from '../../config/api';
import { FiPlay, FiEye, FiHeart, FiBookmark, FiTrash2, FiVideo, FiSearch, FiFilter, FiEdit, FiCheckCircle, FiXCircle, FiClock } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { getThumbnailUrl, getVideoUrl } from '../../utils/mediaUtils';

const Videos = () => {
  const [videos, setVideos] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalVideos, setTotalVideos] = useState(0);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [showModal, setShowModal] = useState(false);
  
  // Priority State
  const [isPriority, setIsPriority] = useState(false);
  const [priorityOrder, setPriorityOrder] = useState(0);
  
  // Format duration from seconds to MM:SS format
  const formatDuration = (durationInSeconds) => {
    if (!durationInSeconds) return '0:00';
    
    const minutes = Math.floor(durationInSeconds / 60);
    const seconds = Math.floor(durationInSeconds % 60);
    
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };
  
  // Likes State
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [showLikesModal, setShowLikesModal] = useState(false);
  const [likesList, setLikesList] = useState([]);
  const [loadingLikes, setLoadingLikes] = useState(false);
  
  // Saves State
  const [savesCount, setSavesCount] = useState(0);

  // Auto-filter effect with debounce
  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      fetchVideos();
    }, 500);
    return () => clearTimeout(delayDebounce);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, currentPage, filterStatus]);

  useEffect(() => {
    fetchStats();
  }, []);

  // Function to check and update expired videos
  const checkAndHandleExpiredVideos = async () => {
    try {
      // Find videos that have expired but still have 'published' status
      const now = new Date();
      const expiredVideos = videos.filter(video => {
        if (video.publish_status === 'published' && video.auto_expiry_date) {
          const expiryDate = new Date(video.auto_expiry_date);
          return expiryDate < now;
        }
        return false;
      });

      // Update status for each expired video
      for (const video of expiredVideos) {
        await handleStatusChange(video._id, 'expired', video.publish_status);
      }

      if (expiredVideos.length > 0) {
        toast.success(`${expiredVideos.length} video(s) have been marked as expired`);
        // Refresh the data after status changes
        fetchVideos();
        fetchStats();
      }
    } catch (error) {
      console.error('Error checking expired videos:', error);
    }
  };

  // Check for expired videos periodically (every 5 minutes)
  useEffect(() => {
    const interval = setInterval(checkAndHandleExpiredVideos, 5 * 60 * 1000); // 5 minutes
    return () => clearInterval(interval);
  }, [videos]);

  const fetchStats = async () => {
    try {
      const response = await videoAPI.getStats();
      if (response.data.success) {
        setStats(response.data.data);
      }
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  const fetchVideos = async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: 12,
        ...(filterStatus && { status: filterStatus }),
        ...(searchTerm.trim() && { search: searchTerm.trim() })
      };
      
      const response = await videoAPI.getAllForAdmin(params);
      if (response.data.success) {
        setVideos(response.data.data || []);
        setTotalPages(response.data.totalPages || 1);
        setTotalVideos(response.data.totalVideos || 0);
      } else {
        toast.error('Failed to fetch videos');
        setVideos([]);
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to fetch videos';
      toast.error(errorMessage);
      console.error('Error fetching videos:', err);
      setVideos([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this video?')) return;
    
    try {
      const response = await videoAPI.deleteByAdmin(id);
      if (response.data.success) {
        toast.success('Video deleted successfully');
        fetchVideos();
        fetchStats();
        setShowModal(false);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete video');
    }
  };

  const handleStatusChange = async (id, newStatus, currentStatus, priorityData = null) => {
    console.log('🎬 handleStatusChange called:', { id, newStatus, currentStatus, priorityData });
    console.log('🔍 Video ID type:', typeof id, 'Value:', id);
    
    // Validate inputs
    if (!id) {
      console.error('❌ No video ID provided');
      toast.error('Invalid video ID');
      return;
    }

    // At least one field must be provided
    if (!newStatus && !priorityData) {
      console.error('❌ No status or priority data provided');
      toast.error('Invalid request');
      return;
    }
    
    // Confirmation for status changes
    const confirmMessages = {
      published: 'Are you sure you want to publish this video? It will be visible to all users.',
      rejected: 'Are you sure you want to reject/unpublish this video? It will be hidden from users.',
      pending: 'Are you sure you want to mark this video as pending?',
      draft: 'Are you sure you want to mark this video as draft?',
      expired: 'Are you sure you want to mark this video as expired? It will be hidden from users.'
    };

    const successMessages = {
      published: 'Video published successfully! 🎉',
      rejected: 'Video rejected/unpublished successfully',
      pending: 'Video marked as pending',
      draft: 'Video saved as draft',
      expired: 'Video marked as expired and hidden from users'
    };

    // Only confirm if status is changing
    if (newStatus && currentStatus === newStatus && !priorityData) {
      console.log('⚠️ Status is same, skipping');
      toast.info('Video is already ' + newStatus);
      return;
    }

    if (newStatus && currentStatus !== newStatus) {
      const confirmResult = window.confirm(confirmMessages[newStatus] || 'Are you sure you want to change the status?');
      console.log('👤 User confirmation:', confirmResult);
      
      if (!confirmResult) {
        console.log('❌ User cancelled status change');
        return;
      }
    }

    try {
      console.log(`🔄 Updating video ${id}`);
      const payload = {};
      
      // Add status if provided
      if (newStatus) {
        payload.status = newStatus;
      }
      
      // Add priority data if provided
      if (priorityData) {
        if (priorityData.isPriority !== undefined) {
          payload.isPriority = priorityData.isPriority;
        }
        if (priorityData.priorityOrder !== undefined) {
          payload.priorityOrder = priorityData.priorityOrder;
        }
      }
      
      console.log('📡 API Request:', { 
        endpoint: `/videos/admin/${id}/status`,
        method: 'PUT',
        payload 
      });
      
      // Show loading toast
      const loadingToast = toast.loading('Updating video...');
      
      const response = await videoAPI.updateStatus(id, payload);
      
      // Dismiss loading toast
      toast.dismiss(loadingToast);
      
      console.log('✅ Full API Response:', response);
      console.log('📦 Response Data:', response.data);
      console.log('✅ Success flag:', response.data?.success);
      
      if (response.data && response.data.success) {
        if (newStatus) {
          toast.success(successMessages[newStatus] || 'Status updated successfully');
        } else if (priorityData) {
          toast.success('Priority updated successfully! 🎯');
        }
        console.log('🔄 Refreshing videos and stats...');
        await fetchVideos();
        await fetchStats();
        if (showModal && selectedVideo?._id === id) {
          const updatedVideo = { ...selectedVideo };
          if (newStatus) updatedVideo.publish_status = newStatus;
          if (priorityData) {
            if (priorityData.isPriority !== undefined) updatedVideo.isPriority = priorityData.isPriority;
            if (priorityData.priorityOrder !== undefined) updatedVideo.priorityOrder = priorityData.priorityOrder;
          }
          setSelectedVideo(updatedVideo);
          console.log('✅ Modal video updated');
        }
      } else {
        console.log('❌ Backend returned success: false');
        console.log('📄 Response message:', response.data?.message);
        toast.error(response.data?.message || 'Failed to update video');
      }
    } catch (err) {
      console.error('❌ Update error:', err);
      console.error('📄 Full error object:', JSON.stringify(err, null, 2));
      console.error('📄 Error response:', err.response?.data);
      console.error('📄 Error status:', err.response?.status);
      console.error('📄 Error headers:', err.response?.headers);
      
      let errorMsg = 'Failed to update video';
      
      if (err.response?.data?.message) {
        errorMsg = err.response.data.message;
      } else if (err.response?.status === 404) {
        errorMsg = 'Video not found or endpoint not available';
      } else if (err.response?.status === 401) {
        errorMsg = 'Unauthorized. Please login again.';
      } else if (err.response?.status === 500) {
        errorMsg = 'Server error. Please try again later.';
      } else if (err.message) {
        errorMsg = err.message;
      }
      
      toast.error(errorMsg);
    }
  };

  const handleView = async (id) => {
    try {
      const response = await videoAPI.getById(id);
      if (response.data.success) {
        const videoData = response.data.data;
        setSelectedVideo(videoData);
        setShowModal(true);
        setLikesCount(videoData.likes_count || 0);
        setSavesCount(videoData.saves_count || 0);
        setShowLikesModal(false);
        setLikesList([]);
        // Set priority state
        setIsPriority(videoData.isPriority || false);
        setPriorityOrder(videoData.priorityOrder || 0);
      }
    } catch (err) {
      console.error('Error fetching video details:', err);
      toast.error('Failed to fetch video details');
    }
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    setCurrentPage(1);
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      published: { bg: '#00FF00', color: '#000000', icon: FiCheckCircle, text: 'Published' },
      pending: { bg: '#FFFF00', color: '#000000', icon: FiClock, text: 'Pending' },
      rejected: { bg: '#fee2e2', color: '#991b1b', icon: FiXCircle, text: 'Rejected' },
      scheduled: { bg: '#00FF00', color: '#000000', icon: FiClock, text: 'Scheduled' },
      draft: { bg: '#6c757d', color: '#ffffff', icon: FiEdit, text: 'Draft' },
      expired: { bg: '#343a40', color: '#ffffff', icon: FiClock, text: 'Expired' }
    };
    const config = statusConfig[status] || statusConfig.pending;
    const Icon = config.icon;
    return (
      <span className="badge d-inline-flex align-items-center gap-1" style={{ backgroundColor: config.bg, color: config.color }}>
        <Icon size={14} />
        {config.text}
      </span>
    );
  };



  // Fetch likes
  const fetchLikes = useCallback(async () => {
    if (!selectedVideo) return;
    setLoadingLikes(true);
    try {
      console.log('❤️ Fetching likes for video:', selectedVideo._id);
      const response = await videoAPI.getVideoLikes(selectedVideo._id, { page: 1, limit: 100 });
      console.log('✅ Likes data:', response.data);
      if (response.data.success) {
        const likesData = response.data.data || [];
        console.log(`✅ Setting ${likesData.length} likes to state`);
        setLikesList(likesData);
      }
    } catch (err) {
      console.error('❌ Error fetching likes:', err);
      toast.error('Failed to load likes');
    } finally {
      setLoadingLikes(false);
    }
  }, [selectedVideo]);

  // Handle Like
  const handleLike = async () => {
    if (!selectedVideo) return;
    try {
      console.log('❤️ Toggling like for video:', selectedVideo._id);
      const response = await videoAPI.toggleLike(selectedVideo._id);
      console.log('✅ Like response:', response.data);
      if (response.data.success) {
        setLiked(!liked);
        setLikesCount(liked ? likesCount - 1 : likesCount + 1);
        toast.success(liked ? 'Video unliked!' : 'Video liked!');
      }
    } catch (err) {
      console.error('❌ Error toggling like:', err);
      toast.error('Failed to like video. Please login as Admin/AppUser.');
    }
  };


  // Handle Share
  const handleShare = async (platform) => {
    if (!selectedVideo) return;
    try {
      console.log('↗️ Sharing video on:', platform);
      const response = await videoAPI.share({
        videoId: selectedVideo._id,
        platform: platform
      });
      console.log('✅ Share tracked:', response.data);
      toast.success(`Video share link copied! Share on ${platform}`);
    } catch (err) {
      console.error('❌ Error sharing video:', err);
      toast.error('Failed to share video');
    }
  };

  // useEffect for fetching likes when modal opens
  useEffect(() => {
    if (showLikesModal && selectedVideo) {
      fetchLikes();
    }
  }, [showLikesModal, selectedVideo, fetchLikes]);

  // Helper functions
  const timeAgo = (dateString) => {
    if (!dateString) return 'Unknown';
    const now = new Date().getTime();
    const past = new Date(dateString).getTime();
    const diff = Math.floor((now - past) / 1000);

    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    if (diff < 2592000) return `${Math.floor(diff / 604800)}w ago`;
    if (diff < 31536000) return `${Math.floor(diff / 2592000)}mo ago`;
    return `${Math.floor(diff / 31536000)}y ago`;
  };

  return (
    <div style={{ padding: '0.75rem', paddingTop: '0.75rem' }}>
      {/* Page Header */}
      <div className="card border-0 rounded-3 shadow-lg mb-3 text-white" style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)' }}>
        <div className="card-body p-3">
          <div className="d-flex justify-content-between align-items-center">
            <div>
              <h2 className="mb-1 fw-bold" style={{ fontSize: '1.5rem' }}>
                <FiVideo className="me-2" size={28} />
                Videos Management
              </h2>
              <p className="mb-0 opacity-90" style={{ fontSize: '0.85rem' }}>
                Total {totalVideos} videos uploaded
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="row g-0 mb-3">
          <div className="col-12 col-sm-6 col-md-3">
            <div className="card border-0 rounded-3 h-100 shadow-sm" style={{ background: '#8b5cf6' }}>
              <div className="card-body p-2">
                <div className="d-flex align-items-center gap-2">
                  <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: '40px', height: '40px', background: 'rgba(255,255,255,0.25)' }}>
                    <FiVideo className="text-white" size={20} />
                  </div>
                  <div>
                    <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '1.5rem' }}>{stats.totalVideos}</h3>
                    <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Total Videos</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 col-sm-6 col-md-3">
            <div className="card border-0 rounded-3 h-100 shadow-sm" style={{ background: '#10b981' }}>
              <div className="card-body p-2">
                <div className="d-flex align-items-center gap-2">
                  <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: '40px', height: '40px', background: 'rgba(255,255,255,0.25)' }}>
                    <FiCheckCircle className="text-white" size={20} />
                  </div>
                  <div>
                    <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '1.5rem' }}>{stats.publishedVideos}</h3>
                    <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Published</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 col-sm-6 col-md-3">
            <div className="card border-0 rounded-3 h-100 shadow-sm" style={{ background: '#f59e0b' }}>
              <div className="card-body p-2">
                <div className="d-flex align-items-center gap-2">
                  <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: '40px', height: '40px', background: 'rgba(255,255,255,0.25)' }}>
                    <FiClock className="text-white" size={20} />
                  </div>
                  <div>
                    <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '1.5rem' }}>{stats.pendingVideos}</h3>
                    <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Pending</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 col-sm-6 col-md-3">
            <div className="card border-0 rounded-3 h-100 shadow-sm" style={{ background: '#ef4444' }}>
              <div className="card-body p-2">
                <div className="d-flex align-items-center gap-2">
                  <div className="rounded-circle d-flex align-items-center justify-content-center" style={{ width: '40px', height: '40px', background: 'rgba(255,255,255,0.25)' }}>
                    <FiXCircle className="text-white" size={20} />
                  </div>
                  <div>
                    <h3 className="fw-bold mb-0 text-white" style={{ fontSize: '1.5rem' }}>{stats.rejectedVideos}</h3>
                    <p className="mb-0 text-white small" style={{ opacity: 0.9 }}>Rejected</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters Card */}
      <div className="card border-0 shadow-lg rounded-3 mb-3 hover-lift">
        <div className="card-body p-3">
          <div className="row g-3">
            {/* Search */}
            <div className="col-12 col-lg-8">
              <div className="d-flex gap-2">
                <div className="position-relative flex-grow-1">
                  <FiSearch className="position-absolute top-50 translate-middle-y ms-3 text-muted" size={16} />
                  <input
                    type="text"
                    className="form-control ps-5 border-2 rounded-3"
                    placeholder="🔍 Search by title, description, hospital, or doctor name..."
                    value={searchTerm}
                    onChange={handleSearchChange}
                    autoComplete="off"
                    style={{ fontSize: '0.85rem' }}
                  />
                  {loading && searchTerm && (
                    <div className="position-absolute top-50 end-0 translate-middle-y me-2">
                      <div className="spinner-border spinner-border-sm text-purple" role="status" style={{ width: '0.8rem', height: '0.8rem' }}>
                        <span className="visually-hidden">Searching...</span>
                      </div>
                    </div>
                  )}
                </div>
                {searchTerm && (
                  <button 
                    type="button" 
                    className="btn btn-outline-secondary px-3 rounded-3"
                    onClick={handleClearSearch}
                    style={{ whiteSpace: 'nowrap', fontSize: '0.85rem' }}
                  >
                    ✕ Clear
                  </button>
                )}
              </div>
            </div>

            {/* Status Filter */}
            <div className="col-12 col-lg-4">
              <div className="d-flex align-items-center gap-2 h-100">
                <FiFilter className="text-muted flex-shrink-0" size={16} />
                <select
                  value={filterStatus}
                  onChange={(e) => {
                    setFilterStatus(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="form-select border-2 rounded-3"
                  style={{ fontSize: '0.85rem' }}
                >
                  <option value="">All Status</option>
                  <option value="published">Published</option>
                  <option value="pending">Pending</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search Results Info */}
      {searchTerm && (
        <div className="alert alert-info rounded-3 d-flex align-items-center gap-2 mb-3 py-2 px-3" style={{ fontSize: '0.85rem' }}>
          <FiSearch size={16} />
          <span>
            Showing results for: <strong>"{searchTerm}"</strong> 
            {totalVideos > 0 ? ` - Found ${totalVideos} video${totalVideos !== 1 ? 's' : ''}` : ' - No results found'}
          </span>
        </div>
      )}

      {/* Videos Grid */}
      <div className="row g-1">
        {loading ? (
          <div className="col-12 text-center py-4">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="text-muted mt-2" style={{ fontSize: '0.85rem' }}>Loading videos...</p>
          </div>
        ) : videos.length === 0 ? (
          <div className="col-12 text-center py-4 text-muted">
            <FiVideo size={48} className="mb-2 opacity-50" />
            <p className="mb-0" style={{ fontSize: '0.9rem' }}>No videos found</p>
          </div>
        ) : (
          videos.map((video) => (
            <div key={video._id} className="col-12 col-sm-6 col-lg-4 col-xl-3">
              <div className="card border-0 shadow hover-lift h-100 rounded-3 overflow-hidden">
                {/* Status Badge Overlay */}
                <div className="position-absolute top-0 start-0 m-2" style={{ zIndex: 10 }}>
                  {getStatusBadge(video.publish_status)}
                </div>
                
                {/* Priority Badge Overlay */}
                {video.isPriority && (
                  <div className="position-absolute top-0 end-0 m-2" style={{ zIndex: 10 }}>
                    <span className="badge d-inline-flex align-items-center gap-1" style={{ backgroundColor: '#ffc107', color: '#000000', fontWeight: 'bold' }}>
                      🎯 Priority {video.priorityOrder > 0 && `(${video.priorityOrder})`}
                    </span>
                  </div>
                )}

                {/* Thumbnail */}
                <div 
                  className="position-relative" 
                  style={{ paddingTop: '56.25%', backgroundColor: '#1f2937', cursor: 'pointer' }}
                  onClick={() => handleView(video._id)}
                >
                  {video.thumbnail ? (
                    <img
                      src={getThumbnailUrl(video.thumbnail)}
                      alt={video.title}
                      className="position-absolute top-0 start-0 w-100 h-100 object-fit-cover"
                    />
                  ) : (
                    <div className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center">
                      <FiPlay size={48} className="text-white opacity-50" />
                    </div>
                  )}
                  <div className="position-absolute bottom-0 end-0 m-2">
                    <span className="badge bg-dark bg-opacity-75 px-2 py-1">
                      {video.duration ? formatDuration(video.duration) : '0:00'}
                    </span>
                  </div>
                  {/* Play Overlay */}
                  <div className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center" style={{ background: 'rgba(0,0,0,0.3)', opacity: 0, transition: 'opacity 0.3s' }} onMouseEnter={(e) => e.currentTarget.style.opacity = 1} onMouseLeave={(e) => e.currentTarget.style.opacity = 0}>
                    <div className="bg-white rounded-circle p-3">
                      <FiPlay size={32} className="text-purple" />
                    </div>
                  </div>
                </div>

                {/* Video Info */}
                <div className="card-body p-0">
                  <h6 className="fw-semibold mb-2" style={{
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    minHeight: '3rem'
                  }}>
                    {video.title}
                  </h6>
                  
                  <p className="text-muted small mb-2" style={{
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}>
                    {video.description || 'No description'}
                  </p>

                  <div className="d-flex align-items-center gap-2 mb-3">
                    <div className="d-flex align-items-center justify-content-center rounded-circle bg-white" style={{ width: '32px', height: '32px', border: '1px solid #dee2e6' }}>
                      <span className="text-purple fw-bold small">
                        {video.hospital_name?.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-grow-1 small">
                      <div className="fw-semibold text-truncate">{video.hospital_name}</div>
                      {video.doctor_name && (
                        <div className="text-muted small text-truncate">Dr. {video.doctor_name}</div>
                      )}
                    </div>
                  </div>

                  {/* Engagement Stats */}
                  <div className="d-flex justify-content-between text-muted small mb-3">
                    <span className="d-flex align-items-center gap-1">
                      <FiEye size={14} />
                      {video.views_count || 0}
                    </span>
                    <span className="d-flex align-items-center gap-1">
                      <FiHeart size={14} />
                      {video.likes_count || 0}
                    </span>
                    <span className="d-flex align-items-center gap-1">
                      <FiBookmark size={14} />
                      {video.saves_count || 0}
                    </span>
                  </div>

                  <div className="small text-muted mb-3">
                    {video.createdAt && format(new Date(video.createdAt), 'MMM dd, yyyy')}
                    {video.auto_expiry_date && (
                      <div className="small text-muted">
                        Expires: {format(new Date(video.auto_expiry_date), 'MMM dd, yyyy')}
                      </div>
                    )}
                    {video.location && (
                      <div className="small text-muted">
                        📍 {video.location.address || `${video.location.city}, ${video.location.state}`}
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="d-flex flex-column gap-2">
                    {/* Always show Edit Status button */}
                    <button
                      className="btn btn-sm btn-primary w-100"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleView(video._id);
                      }}
                    >
                      <FiEdit size={14} className="me-1" />
                      Edit Status
                    </button>

                    {/* Quick Action Buttons */}
                    <div className="d-flex gap-2">
                      {video.publish_status === 'draft' && (
                        <button
                          className="btn btn-sm btn-success flex-grow-1"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStatusChange(video._id, 'published', video.publish_status);
                          }}
                        >
                          <FiCheckCircle size={14} className="me-1" />
                          Publish
                        </button>
                      )}
                      {video.publish_status === 'published' && (
                        <button
                          className="btn btn-sm btn-warning flex-grow-1"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStatusChange(video._id, 'draft', video.publish_status);
                          }}
                        >
                          <FiEdit size={14} className="me-1" />
                          Move to Draft
                        </button>
                      )}
                      {video.publish_status === 'scheduled' && (
                        <>
                          <button
                            className="btn btn-sm btn-success flex-grow-1"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStatusChange(video._id, 'published', video.publish_status);
                            }}
                          >
                            <FiCheckCircle size={14} className="me-1" />
                            Publish Now
                          </button>
                          <button
                            className="btn btn-sm btn-secondary flex-grow-1"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStatusChange(video._id, 'draft', video.publish_status);
                            }}
                          >
                            <FiEdit size={14} className="me-1" />
                            Move to Draft
                          </button>
                        </>
                      )}

                      <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(video._id);
                        }}
                      >
                        <FiTrash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="d-flex justify-content-center align-items-center gap-2 mt-4">
          <button
            className="btn btn-outline-primary"
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
          >
            Previous
          </button>
          <span className="mx-3">
            Page {currentPage} of {totalPages}
          </span>
          <button
            className="btn btn-outline-primary"
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
          >
            Next
          </button>
        </div>
      )}

      {/* Video Details Modal */}
      {showModal && selectedVideo && (
        <div 
          className="modal show d-block" 
          style={{ 
            backgroundColor: 'rgba(0,0,0,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 1050
          }}
          onClick={() => setShowModal(false)}
        >
          <div 
            onClick={(e) => e.stopPropagation()} 
            style={{ 
              width: '90%',
              maxWidth: '1400px',
              margin: '0 auto'
            }}
          >
            <div className="bg-white border-0 shadow-lg rounded-4" style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
              
              {/* Modal Header */}
              <div className="modal-header border-0 py-3 rounded-top-4" style={{ flexShrink: 0, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
                <h5 className="fw-bold d-flex align-items-center gap-2" style={{ color: '#ffc107 !important', textShadow: '0 2px 4px rgba(0,0,0,0.3)', margin: 0, fontSize: '1.4rem' }}>
                  <span style={{ fontSize: '1.5rem' }}>🎥</span>
                  <span style={{ color: '#ffc107', fontSize: '1.4rem' }}>Video Details</span>
                </h5>
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)}
                  style={{
                    background: '#ffc107',
                    border: 'none',
                    borderRadius: '4px',
                    padding: '8px 12px',
                    cursor: 'pointer',
                    fontSize: '1.2rem',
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
                
                {/* Video Player Section */}
                <div className="mb-0">
                  <div className="p-3">
                    <div style={{ maxWidth: '600px', margin: '0 auto' }}>
                      <div className="ratio ratio-16x9 rounded-3 overflow-hidden bg-dark">
                        {selectedVideo.video_url ? (
                          <video controls className="w-100 h-100">
                            <source src={getVideoUrl(selectedVideo.video_url)} type="video/mp4" />
                            Your browser does not support the video tag.
                          </video>
                        ) : (
                          <div className="d-flex align-items-center justify-content-center text-white">
                            <FiPlay size={64} />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Video Information Section */}
                <div className="mb-0">
                  <div className="bg-primary bg-opacity-10 p-3 border-start border-primary border-4">
                    <h6 className="fw-bold text-dark mb-0">🎬 Video Information</h6>
                  </div>
                  <table className="table table-borderless mb-0">
                    <tbody>
                      <tr>
                        <td className="text-muted fw-semibold" style={{ width: '35%' }}>Title:</td>
                        <td className="fw-semibold">{selectedVideo.title}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Status:</td>
                        <td>{getStatusBadge(selectedVideo.publish_status)}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Description:</td>
                        <td>{selectedVideo.description || 'No description available'}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Duration:</td>
                        <td className="fw-semibold">{selectedVideo.duration ? formatDuration(selectedVideo.duration) : 'N/A'}</td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold">Upload Date:</td>
                        <td className="fw-semibold">
                          {selectedVideo.createdAt ? format(new Date(selectedVideo.createdAt), 'MMM dd, yyyy - HH:mm') : 'N/A'}
                        </td>
                      </tr>
                      {selectedVideo.auto_expiry_date && (
                        <tr>
                          <td className="text-muted fw-semibold">Auto Expiry:</td>
                          <td>
                            <span className="fw-semibold">{format(new Date(selectedVideo.auto_expiry_date), 'MMM dd, yyyy - HH:mm')}</span>
                            <br />
                            <small className="text-muted">Status will change to "Expired" on this date</small>
                          </td>
                        </tr>
                      )}
                      {selectedVideo.category && (
                        <tr>
                          <td className="text-muted fw-semibold">Category:</td>
                          <td><span className="badge bg-purple bg-opacity-10 text-dark">{selectedVideo.category}</span></td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Provider Information Section */}
                <div className="mb-0">
                  <div className="bg-success bg-opacity-10 p-3 border-start border-success border-4">
                    <h6 className="fw-bold text-dark mb-0">🏥 Provider Information</h6>
                  </div>
                  <table className="table table-borderless mb-0">
                    <tbody>
                      <tr>
                        <td className="text-muted fw-semibold" style={{ width: '35%' }}>Provider Type:</td>
                        <td>
                          {selectedVideo.hospital_id?.role === 'hospital' && (
                            <span className="badge bg-success text-white px-3 py-2">🏥 Hospital</span>
                          )}
                          {selectedVideo.hospital_id?.role === 'clinic' && (
                            <span className="badge bg-info text-white px-3 py-2">🏥 Clinic</span>
                          )}
                          {selectedVideo.hospital_id?.role === 'medical' && (
                            <span className="badge bg-warning text-dark px-3 py-2">💊 Medical</span>
                          )}
                          {!selectedVideo.hospital_id?.role && (
                            <span className="text-muted">N/A</span>
                          )}
                        </td>
                      </tr>
                      <tr>
                        <td className="text-muted fw-semibold" style={{ width: '35%' }}>Hospital:</td>
                        <td className="fw-semibold">{selectedVideo.hospital_name || 'N/A'}</td>
                      </tr>
                      {selectedVideo.hospital_id?.email && (
                        <tr>
                          <td className="text-muted fw-semibold">Hospital Email:</td>
                          <td className="fw-semibold">{selectedVideo.hospital_id.email}</td>
                        </tr>
                      )}
                      {selectedVideo.doctor_name && (
                        <tr>
                          <td className="text-muted fw-semibold">Doctor:</td>
                          <td className="fw-semibold">Dr. {selectedVideo.doctor_name}</td>
                        </tr>
                      )}
                      {selectedVideo.doctor_specialization && (
                        <tr>
                          <td className="text-muted fw-semibold">Specialization:</td>
                          <td><span className="badge bg-info text-dark">{selectedVideo.doctor_specialization}</span></td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Engagement Stats Section */}
                <div className="mb-0">
                  <div className="bg-info bg-opacity-10 p-3 border-start border-info border-4">
                    <h6 className="fw-bold text-dark mb-0">📊 Engagement Statistics</h6>
                  </div>
                  <div className="p-3">
                    <div className="row g-3">
                      <div className="col-4">
                        <div className="text-center p-3 bg-light rounded-3">
                          <FiEye size={24} className="text-primary mb-2" />
                          <h4 className="fw-bold mb-0">{selectedVideo.views_count || 0}</h4>
                          <small className="text-muted">Views</small>
                        </div>
                      </div>
                      <div className="col-4">
                        <div 
                          className="text-center p-3 bg-light rounded-3" 
                          style={{ cursor: 'pointer' }}
                          onClick={() => setShowLikesModal(true)}
                        >
                          <FiHeart size={24} className="text-danger mb-2" fill={liked ? '#e74c3c' : 'none'} />
                          <h4 className="fw-bold mb-0">{likesCount}</h4>
                          <small className="text-muted">Likes</small>
                        </div>
                      </div>
                      <div className="col-4">
                        <div className="text-center p-3 bg-light rounded-3">
                          <FiBookmark size={24} className="text-success mb-2" />
                          <h4 className="fw-bold mb-0">{savesCount}</h4>
                          <small className="text-muted">Saves</small>
                        </div>
                      </div>
                    </div>
                    
                    {/* Action Buttons */}
                    <div className="d-flex gap-2 flex-wrap mt-3">
                      <button
                        className={`btn ${liked ? 'btn-danger' : 'btn-outline-danger'} btn-sm`}
                        onClick={handleLike}
                      >
                        <FiHeart size={14} className="me-1" fill={liked ? 'currentColor' : 'none'} />
                        {liked ? 'Liked' : 'Like'}
                      </button>
                      <button
                        className="btn btn-outline-primary btn-sm"
                        onClick={() => setShowLikesModal(true)}
                      >
                        👥 See Who Liked
                      </button>
                      <button
                        className="btn btn-outline-info btn-sm"
                        onClick={() => handleShare('whatsapp')}
                      >
                        ↗️ Share
                      </button>
                    </div>
                  </div>
                </div>

                {/* Location & Tags Section */}
                {(selectedVideo.location || (selectedVideo.tags && selectedVideo.tags.length > 0)) && (
                  <div className="mb-0">
                    <div className="bg-warning bg-opacity-10 p-3 border-start border-warning border-4">
                      <h6 className="fw-bold text-dark mb-0">📍 Location & Tags</h6>
                    </div>
                    <table className="table table-borderless mb-0">
                      <tbody>
                        {selectedVideo.location && (
                          <>
                            <tr>
                              <td className="text-muted fw-semibold" style={{ width: '35%' }}>Address:</td>
                              <td className="fw-semibold">{selectedVideo.location.address || 'Address not specified'}</td>
                            </tr>
                            <tr>
                              <td className="text-muted fw-semibold">Coordinates:</td>
                              <td className="fw-semibold">
                                [{selectedVideo.location.coordinates?.[0]}, {selectedVideo.location.coordinates?.[1]}]
                              </td>
                            </tr>
                            {selectedVideo.visibility_radius_km && (
                              <tr>
                                <td className="text-muted fw-semibold">Visibility Radius:</td>
                                <td className="fw-semibold">{selectedVideo.visibility_radius_km} km</td>
                              </tr>
                            )}
                          </>
                        )}
                        {selectedVideo.tags && selectedVideo.tags.length > 0 && (
                          <tr>
                            <td className="text-muted fw-semibold">Tags:</td>
                            <td>
                              <div className="d-flex flex-wrap gap-2">
                                {selectedVideo.tags.map((tag, index) => (
                                  <span key={index} className="badge bg-purple bg-opacity-10 text-dark px-2 py-1">
                                    #{tag}
                                  </span>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Status Management Section */}
                <div className="mb-0">
                  <div className="bg-danger bg-opacity-10 p-3 border-start border-danger border-4">
                    <h6 className="fw-bold text-dark mb-0">
                      <FiEdit className="me-2" />
                      Status Management
                    </h6>
                  </div>
                  <div className="p-3">
                    <div className="mb-3">
                      <label className="small fw-semibold text-muted text-uppercase mb-2">Current Status</label>
                      <div>{getStatusBadge(selectedVideo.publish_status)}</div>
                    </div>
                    
                    <label className="small fw-semibold text-muted text-uppercase mb-2 d-block">Change Status To</label>
                    <div className="d-flex flex-column gap-2">
                          {selectedVideo.publish_status === 'draft' && (
                            <button
                              className="btn btn-success w-100"
                              onClick={() => handleStatusChange(selectedVideo._id, 'published', selectedVideo.publish_status)}
                            >
                              <FiCheckCircle className="me-2" />
                              Publish
                            </button>
                          )}
                          {selectedVideo.publish_status === 'published' && (
                            <>
                              <button
                                className="btn btn-warning w-100"
                                onClick={() => handleStatusChange(selectedVideo._id, 'draft', selectedVideo.publish_status)}
                              >
                                <FiEdit className="me-2" />
                                Move to Draft
                              </button>
                            </>
                          )}
                          {selectedVideo.publish_status === 'scheduled' && (
                            <>
                              <button
                                className="btn btn-success w-100"
                                onClick={() => handleStatusChange(selectedVideo._id, 'published', selectedVideo.publish_status)}
                              >
                                <FiCheckCircle className="me-2" />
                                Publish Now
                              </button>
                              <button
                                className="btn btn-secondary w-100"
                                onClick={() => handleStatusChange(selectedVideo._id, 'draft', selectedVideo.publish_status)}
                              >
                                <FiEdit className="me-2" />
                                Move to Draft
                              </button>
                            </>
                          )}
                        </div>
                    
                    <hr className="my-3" />
                    
                    {/* Priority Controls */}
                    <div className="mb-3">
                      <label className="small fw-semibold text-muted text-uppercase mb-2 d-block">
                        🎯 Video Priority
                      </label>
                      <div className="card border-0 bg-light p-3">
                        <div className="form-check form-switch mb-3">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            id="priorityToggle"
                            checked={isPriority}
                            onChange={(e) => setIsPriority(e.target.checked)}
                            style={{ cursor: 'pointer', width: '48px', height: '24px' }}
                          />
                          <label className="form-check-label ms-2 fw-semibold" htmlFor="priorityToggle" style={{ cursor: 'pointer' }}>
                            {isPriority ? '✅ Priority Video' : '⬜ Mark as Priority'}
                          </label>
                        </div>
                        
                        {isPriority && (
                          <div className="mb-3">
                            <label className="form-label small fw-semibold mb-2">
                              Priority Order (Higher = Shows First)
                            </label>
                            <input
                              type="number"
                              className="form-control"
                              value={priorityOrder}
                              onChange={(e) => setPriorityOrder(parseInt(e.target.value) || 0)}
                              min="0"
                              max="999"
                              placeholder="Enter priority order (0-999)"
                            />
                            <small className="text-muted d-block mt-1">
                              💡 Higher numbers appear first. Example: 100 shows before 50
                            </small>
                          </div>
                        )}
                        
                        <button
                          className="btn btn-primary w-100"
                          onClick={() => handleStatusChange(
                            selectedVideo._id, 
                            null, 
                            selectedVideo.publish_status,
                            { isPriority, priorityOrder }
                          )}
                        >
                          🎯 Update Priority
                        </button>
                        
                        {selectedVideo.isPriority && (
                          <div className="alert alert-info mt-3 mb-0 py-2 px-3 small">
                            <strong>Current:</strong> Priority {selectedVideo.isPriority ? 'ON' : 'OFF'} 
                            {selectedVideo.isPriority && ` (Order: ${selectedVideo.priorityOrder || 0})`}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <hr className="my-3" />
                    
                    <button
                      onClick={() => handleDelete(selectedVideo._id)}
                      className="btn btn-danger w-100 d-flex align-items-center justify-content-center gap-2"
                    >
                      <FiTrash2 size={18} />
                      Delete Video Permanently
                    </button>
                  </div>
                </div>

                {/* Likes Modal Section */}
                {showLikesModal && (
                  <div className="mb-0">
                    <div className="card border-0 shadow-sm m-3" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
                      <div className="card-body p-4 text-white">
                        <div className="d-flex justify-content-between align-items-center mb-3">
                          <h5 className="mb-0">❤️ Liked by ({likesList.length})</h5>
                          <button 
                            onClick={() => setShowLikesModal(false)}
                            className="btn btn-light btn-sm"
                          >
                            ✕ Close
                          </button>
                        </div>

                        {loadingLikes ? (
                          <div className="text-center py-4">
                            <div className="spinner-border text-light" role="status">
                              <span className="visually-hidden">Loading likes...</span>
                            </div>
                            <p className="mt-2 mb-0">Loading likes...</p>
                          </div>
                        ) : likesList.length === 0 ? (
                          <div className="text-center py-4">
                            <div style={{ fontSize: '48px' }}>💔</div>
                            <p className="mt-2 mb-0">No likes yet. Be the first to like this video!</p>
                          </div>
                        ) : (
                          <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                            {likesList.map((like) => (
                              <div 
                                key={like._id}
                                className="d-flex align-items-center gap-3 p-3 mb-2 rounded"
                                style={{ background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(10px)' }}
                              >
                                <div 
                                  className="rounded-circle d-flex align-items-center justify-content-center"
                                  style={{
                                    width: '48px',
                                    height: '48px',
                                    background: like.user?.profileImage 
                                      ? `url(${like.user.profileImage})` 
                                      : 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                                    backgroundSize: 'cover',
                                    backgroundPosition: 'center',
                                    border: '3px solid white',
                                    fontSize: '24px'
                                  }}
                                >
                                  {!like.user?.profileImage && (like.user?.name?.[0] || '👤')}
                                </div>
                                <div className="flex-grow-1">
                                  <div className="fw-bold">{like.user?.name || 'Anonymous User'}</div>
                                  <div className="small opacity-90">{like.user?.email || 'No email'}</div>
                                  <div className="small opacity-75">❤️ Liked {timeAgo(like.likedAt)}</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}


              </div>

              <div className="modal-footer border-0 bg-light rounded-bottom-4" style={{ flexShrink: 0 }}>
                <button 
                  type="button" 
                  className="btn btn-secondary px-4 rounded-3" 
                  onClick={() => setShowModal(false)}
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

export default Videos;
