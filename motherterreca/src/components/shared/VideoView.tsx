import React, { useState, useEffect } from 'react';
import { videoAPI } from '../../utils/api';
import { getVideoUrl, getThumbnailUrl } from '../../utils/mediaUtils';
import './VideoView.css';

interface Video {
  _id: string;
  video_id: string;
  title: string;
  description: string;
  thumbnail: string;
  video_url: string;
  duration: number;
  views_count: number;
  likes_count: number;
  bookmarks_count: number;
  publish_status: string;
  published_at: string;
  hospital_name: string;
  hospital_id: string;
  doctor_name?: string;
  doctor_degree?: string;
  tags?: string[];
  visibility_radius_km?: number;
  is_promoted?: boolean;
  promoted_radius_km?: number;
  created_at: string;
  updated_at: string;
  location?: {
    type: string;
    coordinates: number[];
    address: string;
  };
}

interface VideoViewProps {
  video: Video;
  onClose: () => void;
  onEdit?: (video: Video) => void;
}

const VideoView: React.FC<VideoViewProps> = ({ video, onClose, onEdit }) => {
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(video.likes_count);
  const [bookmarksCount] = useState(video.bookmarks_count || 0);
  const [showLikesModal, setShowLikesModal] = useState(false);
  const [likesList, setLikesList] = useState<any[]>([]);
  const [loadingLikes, setLoadingLikes] = useState(false);

  useEffect(() => {
    if (showLikesModal) {
      fetchLikes();
    }
  }, [showLikesModal, video._id]);

  const fetchLikes = async () => {
    setLoadingLikes(true);
    try {
      console.log('❤️ Fetching likes for video:', video._id);
      const response = await videoAPI.getVideoLikes(video._id, { page: 1, limit: 100 });
      console.log('✅ Full response:', response);
      console.log('✅ Response data:', response.data);
      console.log('✅ Likes data array:', response.data?.data);
      if (response.data.success) {
        const likesData = response.data.data || [];
        console.log(`✅ Setting ${likesData.length} likes to state`);
        setLikesList(likesData);
      }
    } catch (err: any) {
      console.error('❌ Error fetching likes:', err);
      console.error('❌ Error response:', err.response?.data);
    } finally {
      setLoadingLikes(false);
    }
  };

  const formatDuration = (seconds: number) => {
    if (!seconds || seconds <= 0) return 'N/A';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const timeAgo = (dateString: string) => {
    if (!dateString) return 'Unknown';
    const now = new Date().getTime();
    const past = new Date(dateString).getTime();
    const diff = Math.floor((now - past) / 1000); // seconds

    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    if (diff < 2592000) return `${Math.floor(diff / 604800)}w ago`;
    if (diff < 31536000) return `${Math.floor(diff / 2592000)}mo ago`;
    return `${Math.floor(diff / 31536000)}y ago`;
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  return (
    <div className="video-view-modal" onClick={onClose}>
      <div className="video-view-container" onClick={(e) => e.stopPropagation()}>
        <div className="video-view-header">
          <h2>Video Details</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="video-view-content">
          {/* Video Player Section */}
          <div className="video-player-section">
            <video 
              controls 
              className="video-player"
              poster={getThumbnailUrl(video.thumbnail)}
              preload="metadata"
            >
              <source src={getVideoUrl(video.video_url)} type="video/mp4" />
              Your browser does not support the video tag.
            </video>
            
            <div className="video-main-info">
              <h3 className="video-title">{video.title}</h3>
              <div className="video-meta-row">
                <span className={`status-badge ${video.publish_status}`}>
                  {video.publish_status.toUpperCase()}
                </span>
                <span className="video-id">ID: {video.video_id}</span>
              </div>
            </div>
          </div>

          {/* Details Section */}
          <div className="video-details-section">
            <div className="details-grid">
              {/* Stats */}
              <div className="detail-card stats-card">
                <h4>📊 Statistics</h4>
                <div className="stats-grid">
                  <div className="stat-item">
                    <span className="stat-icon">👁️</span>
                    <div>
                      <div className="stat-value">{formatNumber(video.views_count)}</div>
                      <div className="stat-label">Views</div>
                    </div>
                  </div>
                  <div 
                    className="stat-item clickable" 
                    onClick={() => setShowLikesModal(true)} 
                    style={{ cursor: 'pointer' }}
                    title="Click to see who liked"
                  >
                    <span className="stat-icon" style={{ color: liked ? '#e74c3c' : 'inherit' }}>❤️</span>
                    <div>
                      <div className="stat-value">{formatNumber(likesCount)}</div>
                      <div className="stat-label">Likes</div>
                    </div>
                  </div>
                  <div className="stat-item">
                    <span className="stat-icon">🔖</span>
                    <div>
                      <div className="stat-value">{formatNumber(bookmarksCount)}</div>
                      <div className="stat-label">Saved</div>
                    </div>
                  </div>
                </div>
                
                {/* Action Buttons */}
                <div style={{ marginTop: '16px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button 
                    onClick={() => setShowLikesModal(true)} 
                    style={{ 
                      padding: '8px 16px', 
                      background: '#9b59b6', 
                      color: 'white', 
                      border: 'none', 
                      borderRadius: '6px', 
                      cursor: 'pointer',
                      fontSize: '14px'
                    }}
                  >
                    👥 See Who Liked ({likesCount})
                  </button>
                </div>
              </div>

              {/* Hospital & Doctor Info */}
              <div className="detail-card">
                <h4>🏥 Hospital & Doctor</h4>
                <div className="info-list">
                  <div className="info-item">
                    <span className="info-label">Hospital:</span>
                    <span className="info-value">{video.hospital_name}</span>
                  </div>
                  {video.doctor_name && (
                    <>
                      <div className="info-item">
                        <span className="info-label">Doctor:</span>
                        <span className="info-value">{video.doctor_name}</span>
                      </div>
                      {video.doctor_degree && (
                        <div className="info-item">
                          <span className="info-label">Qualification:</span>
                          <span className="info-value">{video.doctor_degree}</span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Likes Modal */}
              {showLikesModal && (
                <div 
                  className="detail-card full-width" 
                  style={{ 
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
                    color: 'white',
                    position: 'relative'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h4 style={{ color: 'white', margin: 0 }}>❤️ Liked by ({likesList.length})</h4>
                    <button 
                      onClick={() => setShowLikesModal(false)}
                      style={{
                        background: 'rgba(255,255,255,0.2)',
                        border: 'none',
                        color: 'white',
                        padding: '8px 16px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: 'bold'
                      }}
                    >
                      ✕ Close
                    </button>
                  </div>

                  {loadingLikes ? (
                    <div style={{ textAlign: 'center', padding: '20px' }}>
                      <div style={{ fontSize: '24px', marginBottom: '8px' }}>⏳</div>
                      <p>Loading likes...</p>
                    </div>
                  ) : likesList.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '20px' }}>
                      <div style={{ fontSize: '48px', marginBottom: '8px' }}>💔</div>
                      <p>No likes yet. Be the first to like this video!</p>
                    </div>
                  ) : (
                    <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                      {likesList.map((like: any) => (
                        <div 
                          key={like._id}
                          style={{
                            background: 'rgba(255,255,255,0.15)',
                            padding: '12px',
                            borderRadius: '8px',
                            marginBottom: '8px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            backdropFilter: 'blur(10px)'
                          }}
                        >
                          {/* Profile Image */}
                          <div style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '50%',
                            background: like.user?.profileImage 
                              ? `url(${like.user.profileImage})` 
                              : 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '24px',
                            border: '3px solid white',
                            flexShrink: 0
                          }}>
                            {!like.user?.profileImage && (like.user?.name?.[0] || '👤')}
                          </div>

                          {/* User Info */}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ 
                              fontWeight: 'bold', 
                              fontSize: '15px',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}>
                              {like.user?.name || 'Anonymous User'}
                            </div>
                            <div style={{ 
                              fontSize: '13px', 
                              opacity: 0.9,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}>
                              {like.user?.email || 'No email'}
                            </div>
                            <div style={{ fontSize: '12px', opacity: 0.8, marginTop: '2px' }}>
                              ❤️ Liked {timeAgo(like.likedAt)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Description */}
              <div className="detail-card full-width">
                <h4>📝 Description</h4>
                <p className="video-description">{video.description}</p>
              </div>

              {/* Tags */}
              {video.tags && video.tags.length > 0 && (
                <div className="detail-card full-width">
                  <h4>🏷️ Tags</h4>
                  <div className="tags-list">
                    {video.tags.map((tag, index) => (
                      <span key={index} className="tag">{tag}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Technical Info */}
              <div className="detail-card">
                <h4>⚙️ Technical Details</h4>
                <div className="info-list">
                  <div className="info-item">
                    <span className="info-label">Duration:</span>
                    <span className="info-value">{formatDuration(video.duration)}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Visibility Radius:</span>
                    <span className="info-value">{video.visibility_radius_km || 10} km</span>
                  </div>
                  {video.is_promoted && (
                    <div className="info-item">
                      <span className="info-label">Promoted Radius:</span>
                      <span className="info-value">{video.promoted_radius_km || 0} km</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Location */}
              {video.location && (
                <div className="detail-card">
                  <h4>📍 Location</h4>
                  <div className="info-list">
                    <div className="info-item">
                      <span className="info-label">Address:</span>
                      <span className="info-value">{video.location.address}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-label">Coordinates:</span>
                      <span className="info-value">
                        {video.location.coordinates[1].toFixed(4)}, {video.location.coordinates[0].toFixed(4)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Dates */}
              <div className="detail-card full-width">
                <h4>📅 Timestamps</h4>
                <div className="info-list">
                  {video.published_at && (
                    <div className="info-item">
                      <span className="info-label">Published:</span>
                      <span className="info-value">{formatDate(video.published_at)}</span>
                    </div>
                  )}
                  <div className="info-item">
                    <span className="info-label">End Date:</span>
                    <span className="info-value" style={{ 
                      color: video.end_date ? (new Date(video.end_date) < new Date() ? '#e74c3c' : '#27ae60') : '#95a5a6'
                    }}>
                      {video.end_date 
                        ? `${new Date(video.end_date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}${new Date(video.end_date) < new Date() ? ' (Expired)' : ''}`
                        : 'No expiry'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="video-view-footer">
          {onEdit && (
            <button 
              className="btn-primary edit-btn" 
              onClick={() => {
                onEdit(video);
                onClose();
              }}
            >
              ✏️ Edit Video
            </button>
          )}
          <button className="btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
};

export default VideoView;
