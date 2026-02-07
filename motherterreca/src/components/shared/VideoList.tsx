import React, { useState, useEffect, useCallback } from 'react';
import { videoAPI } from '../../utils/api';
import { getThumbnailUrl } from '../../utils/mediaUtils';
import VideoView from './VideoView';
import VideoEdit from './VideoEdit';
import VideoAnalytics from './VideoAnalytics';
import './VideoList.css';

interface Video {
  _id: string;
  title: string;
  description: string;
  thumbnail: string;
  video_url: string;
  duration?: number;
  views_count?: number;
  likes_count?: number;
  comments_count?: number;
  shares_count?: number;
  bookmarks_count?: number;
  publish_status: string;
  published_at?: string;
  hospital_name?: string;
  doctor_name?: string;
  created_at: string;
  updated_at?: string;
  video_id?: string;
  hospital_id?: string;
}

interface VideoListProps {
  hospitalId?: string;
  onVideoClick?: (video: Video) => void;
  
  onDelete?: (videoId: string) => void;
  showActions?: boolean;
  refreshTrigger?: number;
  onStatsUpdate?: (stats: { totalVideos: number; totalViews: number; totalLikes: number; totalBookmarks: number }) => void;
}

const VideoList: React.FC<VideoListProps> = ({ 
  hospitalId, 
  onVideoClick, 
 
  onDelete,
  showActions = true,
  refreshTrigger,
  onStatsUpdate
}) => {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // all, published, draft, scheduled
  const [searchQuery, setSearchQuery] = useState('');
  const [viewingVideo, setViewingVideo] = useState<Video | null>(null);
  const [editingVideo, setEditingVideo] = useState<Video | null>(null);
  const [analyticsVideo, setAnalyticsVideo] = useState<Video | null>(null);

  const fetchVideos = useCallback(async () => {
    if (!hospitalId) {
      console.log('❌ No hospitalId provided');
      setLoading(false);
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      console.log('🔍 Fetching videos for hospital ID:', hospitalId);
      // Pass empty status to fetch all videos (published, draft, scheduled)
      const response = await videoAPI.getHospitalVideos(hospitalId, { status: '' });
      console.log('📥 API Response:', response.data);
      
      if (response.data.success) {
        const videoData = response.data.data || [];
        console.log('Videos loaded:', videoData.length);
        
        // Debug first video's media URLs
        if (videoData.length > 0) {
          const firstVideo = videoData[0];
          console.log('📹 First video data:', {
            title: firstVideo.title,
            thumbnail_raw: firstVideo.thumbnail,
            video_url_raw: firstVideo.video_url,
            thumbnail_processed: getThumbnailUrl(firstVideo.thumbnail),
          });
        }
        
        setVideos(videoData);
        
        // Calculate and send stats to parent component
        if (onStatsUpdate) {
          const stats = {
            totalVideos: videoData.length,
            totalViews: videoData.reduce((sum: number, v: Video) => sum + (v.views_count || 0), 0),
            totalLikes: videoData.reduce((sum: number, v: Video) => sum + (v.likes_count || 0), 0),
            totalBookmarks: videoData.reduce((sum: number, v: Video) => sum + (v.bookmarks_count || 0), 0)
          };
          console.log('📊 Video stats calculated:', stats);
          onStatsUpdate(stats);
        }
      } else {
        const errorMsg = response.data.message || 'Failed to load videos';
        console.error('API returned error:', errorMsg);
        setError(errorMsg);
      }
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      console.error('Error fetching videos:', err);
      console.error('Error details:', error.response?.data);
      
      // Check if it's a 404 or network error
      const errorResponse = error as { response?: { status?: number; data?: { message?: string } }; message?: string };
      if (errorResponse.response?.status === 404) {
        setError('Video endpoint not found. Please check backend API.');
      } else if (errorResponse.message === 'Network Error') {
        setError('Cannot connect to server. Please check if backend is running.');
      } else {
        setError(errorResponse.response?.data?.message || errorResponse.message || 'Failed to load videos');
      }
    } finally {
      setLoading(false);
    }
  }, [hospitalId]);

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos, refreshTrigger]);

  const handleUpdateSuccess = (updatedVideo: any) => {
    console.log('✅ Video updated:', updatedVideo);
    // Update the video in the list
    setVideos(videos.map(v => v._id === updatedVideo._id ? updatedVideo : v));
    // Trigger refresh
    fetchVideos();
  };

  const handleDeleteClick = async (videoId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (!window.confirm('Are you sure you want to delete this video?')) {
      return;
    }

    try {
      const response = await videoAPI.delete(videoId);
      if (response.data.success) {
        setVideos(videos.filter(v => v._id !== videoId));
        if (onDelete) onDelete(videoId);
      } else {
        alert('Failed to delete video');
      }
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      console.error('Error deleting video:', err);
      alert(error.response?.data?.message || 'Failed to delete video');
    }
  };

  const formatDuration = (seconds: number) => {
    // Handle undefined, null, or non-positive values
    if (seconds === undefined || seconds === null || seconds <= 0) {
      return '--:--';
    }
    
    // Convert to number if it's a string
    const numSeconds = typeof seconds === 'string' ? parseFloat(seconds) : seconds;
    
    if (isNaN(numSeconds) || numSeconds <= 0) {
      return '--:--';
    }
    
    const mins = Math.floor(numSeconds / 60);
    const secs = Math.floor(numSeconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric' 
    });
  };

  const formatViews = (count: number) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  const filteredVideos = videos
    .filter(video => {
      if (filter !== 'all' && video.publish_status !== filter) return false;
      if (searchQuery && !video.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });

  if (loading) {
    return (
      <div className="video-list-loading">
        <div className="spinner"></div>
        <p>Loading videos...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="video-list-error">
        <span className="error-icon">⚠️</span>
        <h3>Unable to Load Videos</h3>
        <p>{error}</p>
        <div className="error-details">
          <p><strong>Hospital ID:</strong> {hospitalId || 'Not provided'}</p>
          <p><strong>API Endpoint:</strong> GET /videos/hospital/{hospitalId}</p>
        </div>
        <button onClick={fetchVideos} className="retry-btn">🔄 Try Again</button>
      </div>
    );
  }

  return (
    <div className="video-list-container">
      <div className="video-list-header">
        <div className="filter-tabs">
          <button 
            className={`filter-tab ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All ({videos.length})
          </button>
          <button 
            className={`filter-tab ${filter === 'published' ? 'active' : ''}`}
            onClick={() => setFilter('published')}
          >
            Published ({videos.filter(v => v.publish_status === 'published').length})
          </button>
          <button 
            className={`filter-tab ${filter === 'draft' ? 'active' : ''}`}
            onClick={() => setFilter('draft')}
          >
            Drafts ({videos.filter(v => v.publish_status === 'draft').length})
          </button>
          <button 
            className={`filter-tab ${filter === 'scheduled' ? 'active' : ''}`}
            onClick={() => setFilter('scheduled')}
          >
            Scheduled ({videos.filter(v => v.publish_status === 'scheduled').length})
          </button>
        </div>

        <div className="search-box">
          <span className="search-icon">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          </span>
          <input
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {filteredVideos.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🎬</div>
          <h3>No videos found</h3>
          <p>
            {searchQuery 
              ? 'Try a different search term' 
              : filter !== 'all' 
                ? `No ${filter} videos yet`
                : videos.length === 0
                  ? 'No videos uploaded yet. Click "Upload Video" button above to add your first video.'
                  : 'Upload your first video to get started'}
          </p>
          {videos.length === 0 && (
            <div style={{ marginTop: '20px', padding: '16px', background: '#f0f8ff', borderRadius: '8px', maxWidth: '500px' }}>
              <p style={{ margin: 0, fontSize: '14px', color: '#555' }}>
                <strong>Tip:</strong> Make sure your backend server is running and the video API endpoints are properly configured.
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="videos-grid">
          {filteredVideos.map((video) => (
            <div 
              key={video._id} 
              className="video-card"
              onClick={() => onVideoClick && onVideoClick(video)}
            >
              <div className="video-thumbnail-wrapper">
                <img 
                  src={getThumbnailUrl(video.thumbnail)} 
                  alt={video.title} 
                  className="video-thumbnail"
                />
                <div className="video-duration">{formatDuration(video.duration ?? 0)}</div>
                <div className={`video-status-badge ${video.publish_status}`}>
                  {video.publish_status}
                </div>
              </div>

              <div className="video-info">
                <h3 className="video-title">{video.title}</h3>
                <p className="video-description">{video.description}</p>
                
                {video.doctor_name && (
                  <div className="video-doctor">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                      <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                    <span>{video.doctor_name}</span>
                  </div>
                )}

                <div className="video-stats">
                  <div className="stat">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                      <circle cx="12" cy="12" r="3"></circle>
                    </svg>
                    <span>{formatViews(video.views_count ?? 0)}</span>
                  </div>
                  <div className="stat">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="#ef4444" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                    </svg>
                    <span>{formatViews(video.likes_count ?? 0)}</span>
                  </div>
                  <div className="stat">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                    </svg>
                    <span>{formatViews(video.bookmarks_count ?? 0)}</span>
                  </div>
                </div>

                <div className="video-meta">
                  <span className="video-date">
                    {video.publish_status === 'published' 
                      ? `Published ${formatDate(video.published_at || video.created_at)}`
                      : `Created ${formatDate(video.created_at)}`}
                  </span>
                </div>

                {showActions && (
                  <div className="video-actions" onClick={(e) => e.stopPropagation()}>
                    <button 
                      className="action-btn view-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setViewingVideo(video);
                      }}
                      title="View details"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                      </svg>
                    </button>
                    <button 
                      className="action-btn edit-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingVideo(video);
                      }}
                      title="Edit video"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                      </svg>
                    </button>
                    <button 
                      className="action-btn delete-btn"
                      onClick={(e) => handleDeleteClick(video._id, e)}
                      title="Delete video"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                      </svg>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* View Modal */}
      {viewingVideo && (
        <VideoView
          video={viewingVideo}
          onClose={() => setViewingVideo(null)}

        />
      )}

      {/* Edit Modal */}
      {editingVideo && (
        <VideoEdit
          video={editingVideo}
          onClose={() => setEditingVideo(null)}
          onSuccess={handleUpdateSuccess}
        />
      )}

      {/* Analytics Modal */}
      {analyticsVideo && (
        <VideoAnalytics
          videoId={analyticsVideo._id}
          onClose={() => setAnalyticsVideo(null)}
        />
      )}
    </div>
  );
};

export default VideoList;
