import React, { useState, useEffect } from 'react';
import { videoAPI } from '../../utils/api';
import './VideoAnalytics.css';

interface VideoAnalyticsProps {
  videoId?: string;
  hospitalId?: string;
  onClose: () => void;
}

interface AnalyticsData {
  basic_stats?: {
    views: number;
    likes: number;
    comments: number;
    shares: number;
    bookmarks: number;
    average_session_time: number;
  };
  view_by_area?: any[];
  viewer_demographics?: any;
  shares_by_platform?: Array<{ _id: string; count: number }>;
  views_over_time?: Array<{ _id: string; count: number }>;
}

const VideoAnalytics: React.FC<VideoAnalyticsProps> = ({ videoId, hospitalId, onClose }) => {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = async () => {
    setLoading(true);
    setError('');

    try {
      if (!videoId) {
        setError('No video ID provided');
        setLoading(false);
        return;
      }

      console.log('📊 Fetching analytics for video:', videoId);
      const response = await videoAPI.getAnalytics(videoId);
      console.log('📥 Analytics response:', response.data);

      if (response && response.data.success) {
        setAnalytics(response.data.data);
      } else {
        setError('Failed to load analytics');
      }
    } catch (err: any) {
      console.error('Error fetching analytics:', err);
      setError(err.response?.data?.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId, hospitalId]);

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="analytics-modal">
        <div className="analytics-container">
          <div className="analytics-loading">
            <div className="spinner"></div>
            <p>Loading analytics...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="analytics-modal">
        <div className="analytics-container">
          <div className="analytics-error">
            <span className="error-icon">⚠️</span>
            <p>{error}</p>
            <button onClick={fetchAnalytics} className="retry-btn">Try Again</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="analytics-modal">
      <div className="analytics-container">
        <div className="analytics-header">
          <div>
            <h2>📊 Video Analytics</h2>
          </div>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="analytics-stats-grid">
          <div className="analytics-stat-card">
            <div className="stat-icon">👁️</div>
            <div className="stat-details">
              <div className="stat-value">{formatNumber(analytics?.basic_stats?.views || 0)}</div>
              <div className="stat-label">Total Views</div>
            </div>
          </div>

          <div className="analytics-stat-card">
            <div className="stat-icon">❤️</div>
            <div className="stat-details">
              <div className="stat-value">{formatNumber(analytics?.basic_stats?.likes || 0)}</div>
              <div className="stat-label">Total Likes</div>
            </div>
          </div>

          <div className="analytics-stat-card">
            <div className="stat-icon">💬</div>
            <div className="stat-details">
              <div className="stat-value">{formatNumber(analytics?.basic_stats?.comments || 0)}</div>
              <div className="stat-label">Comments</div>
            </div>
          </div>

          <div className="analytics-stat-card">
            <div className="stat-icon">↗️</div>
            <div className="stat-details">
              <div className="stat-value">{formatNumber(analytics?.basic_stats?.shares || 0)}</div>
              <div className="stat-label">Shares</div>
            </div>
          </div>

          <div className="analytics-stat-card">
            <div className="stat-icon">🔖</div>
            <div className="stat-details">
              <div className="stat-value">{formatNumber(analytics?.basic_stats?.bookmarks || 0)}</div>
              <div className="stat-label">Bookmarks</div>
            </div>
          </div>

          <div className="analytics-stat-card">
            <div className="stat-icon">⏱️</div>
            <div className="stat-details">
              <div className="stat-value">{formatTime(analytics?.basic_stats?.average_session_time || 0)}</div>
              <div className="stat-label">Avg Watch Time</div>
            </div>
          </div>
        </div>

        <div className="analytics-charts">
          <div className="chart-section">
            <h3>Views Over Time</h3>
            <div className="simple-chart">
              {analytics?.views_over_time && analytics.views_over_time.length > 0 ? (
                <div className="bar-chart">
                  {analytics.views_over_time.slice(0, 7).map((item: any, index: number) => (
                    <div key={index} className="bar-item">
                      <div 
                        className="bar" 
                        style={{ 
                          height: `${(item.count / Math.max(...analytics.views_over_time!.map((d: any) => d.count))) * 100}%` 
                        }}
                      >
                        <span className="bar-value">{item.count}</span>
                      </div>
                      <span className="bar-label">{new Date(item._id).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="no-data">No data available</p>
              )}
            </div>
          </div>

          <div className="chart-section">
            <h3>Engagement Metrics</h3>
            <div className="engagement-list">
              <div className="engagement-item">
                <span className="engagement-label">👍 Like Rate</span>
                <div className="engagement-bar">
                  <div 
                    className="engagement-fill likes" 
                    style={{ width: `${((analytics?.basic_stats?.likes || 0) / (analytics?.basic_stats?.views || 1)) * 100}%` }}
                  />
                </div>
                <span className="engagement-percent">
                  {(((analytics?.basic_stats?.likes || 0) / (analytics?.basic_stats?.views || 1)) * 100).toFixed(1)}%
                </span>
              </div>

              <div className="engagement-item">
                <span className="engagement-label">💬 Comment Rate</span>
                <div className="engagement-bar">
                  <div 
                    className="engagement-fill comments" 
                    style={{ width: `${((analytics?.basic_stats?.comments || 0) / (analytics?.basic_stats?.views || 1)) * 100}%` }}
                  />
                </div>
                <span className="engagement-percent">
                  {(((analytics?.basic_stats?.comments || 0) / (analytics?.basic_stats?.views || 1)) * 100).toFixed(1)}%
                </span>
              </div>

              <div className="engagement-item">
                <span className="engagement-label">↗️ Share Rate</span>
                <div className="engagement-bar">
                  <div 
                    className="engagement-fill shares" 
                    style={{ width: `${((analytics?.basic_stats?.shares || 0) / (analytics?.basic_stats?.views || 1)) * 100}%` }}
                  />
                </div>
                <span className="engagement-percent">
                  {(((analytics?.basic_stats?.shares || 0) / (analytics?.basic_stats?.views || 1)) * 100).toFixed(1)}%
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="analytics-footer">
          <button className="export-btn">📥 Export Report</button>
          <button className="close-footer-btn" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
};

export default VideoAnalytics;
