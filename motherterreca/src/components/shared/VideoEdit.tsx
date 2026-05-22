import React, { useState, useEffect } from 'react';
import { videoAPI } from '../../utils/api';
import { getThumbnailUrl, getVideoUrl } from '../../utils/mediaUtils';
import RadiusMapSelector from './RadiusMapSelector';
import './VideoEdit.css';

interface Video {
  _id: string;
  title: string;
  description: string;
  doctor_name?: string;
  doctor_degree?: string;
  tags?: string[];
  visibility_radius_km?: number;
  publish_status: string;
  is_promoted?: boolean;
  promoted_radius_km?: number;
  thumbnail: string;
  video_url: string;
  location?: {
    type?: string;
    coordinates?: number[];
    address?: string;
    city?: string;
  };
  hospital_name?: string;
}

interface VideoEditProps {
  video: Video;
  onClose: () => void;
  onSuccess: (video: Video) => void;
}

const VideoEdit: React.FC<VideoEditProps> = ({ video, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    title: video.title || '',
    description: video.description || '',
    doctor_name: video.doctor_name || '',
    doctor_degree: video.doctor_degree || '',
    tags: video.tags?.join(', ') || '',
    visibility_radius_km: video.visibility_radius_km?.toString() || '10',
    publish_status: video.publish_status || 'draft',
    is_promoted: video.is_promoted || false,
    promoted_radius_km: video.promoted_radius_km?.toString() || '0',
  });

  const [newVideoFile, setNewVideoFile] = useState<File | null>(null);
  const [newThumbnailFile, setNewThumbnailFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string>(getVideoUrl(video.video_url));
  const [thumbnailPreview, setThumbnailPreview] = useState<string>(getThumbnailUrl(video.thumbnail));
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    }));
  };

  const handleVideoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 100 * 1024 * 1024) { // 100MB limit
        setError('Video file size should be less than 100MB');
        return;
      }
      setNewVideoFile(file);
      const url = URL.createObjectURL(file);
      setVideoPreview(url);
      setError('');
    }
  };

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        setError('Thumbnail size should be less than 5MB');
        return;
      }
      setNewThumbnailFile(file);
      const url = URL.createObjectURL(file);
      setThumbnailPreview(url);
      setError('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      setError('Title is required');
      return;
    }

    if (!formData.description.trim()) {
      setError('Description is required');
      return;
    }

    setUpdating(true);
    setError('');

    try {
      console.log('🔄 Updating video:', video._id);
      console.log('Has new video file:', !!newVideoFile);
      console.log('Has new thumbnail file:', !!newThumbnailFile);

      // If files are being updated, use FormData
      if (newVideoFile || newThumbnailFile) {
        const formDataToSend = new FormData();

        // Add files if they exist
        if (newVideoFile) {
          formDataToSend.append('video', newVideoFile);
        }
        if (newThumbnailFile) {
          formDataToSend.append('thumbnail', newThumbnailFile);
        }

        // Add all other fields
        formDataToSend.append('title', formData.title);
        formDataToSend.append('description', formData.description);
        formDataToSend.append('doctor_name', formData.doctor_name);
        formDataToSend.append('doctor_degree', formData.doctor_degree);
        formDataToSend.append('tags', JSON.stringify(formData.tags.split(',').map(t => t.trim()).filter(Boolean)));
        formDataToSend.append('visibility_radius_km', formData.visibility_radius_km);
        formDataToSend.append('publish_status', formData.publish_status);
        formDataToSend.append('is_promoted', formData.is_promoted.toString());
        formDataToSend.append('promoted_radius_km', formData.promoted_radius_km);

        const response = await videoAPI.updateWithFiles(video._id, formDataToSend);
        console.log('✅ Update response:', response.data);

        if (response.data.success) {
          console.log('Video updated successfully with new files!');
          onSuccess(response.data.data);
          onClose();
        } else {
          const errorMsg = response.data.message || 'Failed to update video';
          console.error('❌ Update failed:', errorMsg);
          setError(errorMsg);
        }
      } else {
        // No files, just update text data
        const updateData = {
          title: formData.title,
          description: formData.description,
          doctor_name: formData.doctor_name,
          doctor_degree: formData.doctor_degree,
          tags: formData.tags.split(',').map(t => t.trim()).filter(Boolean),
          visibility_radius_km: parseInt(formData.visibility_radius_km),
          publish_status: formData.publish_status,
          is_promoted: formData.is_promoted,
          promoted_radius_km: parseInt(formData.promoted_radius_km),
        };

        const response = await videoAPI.update(video._id, updateData);
        console.log('✅ Update response:', response.data);

        if (response.data.success) {
          console.log('Video updated successfully!');
          onSuccess(response.data.data);
          onClose();
        } else {
          const errorMsg = response.data.message || 'Failed to update video';
          console.error('❌ Update failed:', errorMsg);
          setError(errorMsg);
        }
      }
    } catch (err: any) {
      console.error('❌ Update error:', err);
      const errorMsg = err.response?.data?.message || err.message || 'Failed to update video';
      setError(errorMsg);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="video-edit-modal" onClick={onClose}>
      <div className="video-edit-container" onClick={(e) => e.stopPropagation()}>
        <div className="edit-header">
          <h2>✏️ Edit Video</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="edit-form">
          {error && (
            <div className="edit-error">
              <span>⚠️</span>
              <p>{error}</p>
            </div>
          )}

          {/* File Upload Preview Section */}
          <div className="edit-preview-section">
            <div className="preview-item">
              <label>Current Thumbnail</label>
              <img src={thumbnailPreview} alt="Thumbnail" className="preview-image" />
              <label className="file-upload-btn">
                📷 Change Thumbnail
                <input
                  type="file"
                  accept="image/*,.jfif,.jpg,.jpeg,.png,.webp,.gif,.avif,.heic"
                  onChange={handleThumbnailChange}
                  style={{ display: 'none' }}
                />
              </label>
              {newThumbnailFile && (
                <span className="file-name">✅ {newThumbnailFile.name}</span>
              )}
            </div>

            <div className="preview-item">
              <label>Current Video</label>
              <video
                src={videoPreview}
                className="preview-video"
                controls
                preload="metadata"
              />
              <label className="file-upload-btn">
                🎥 Change Video
                <input
                  type="file"
                  accept="video/*,.mp4,.mov,.avi,.mkv,.webm,.flv,.wmv"
                  onChange={handleVideoChange}
                  style={{ display: 'none' }}
                />
              </label>
              {newVideoFile && (
                <span className="file-name">✅ {newVideoFile.name}</span>
              )}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group full-width">
              <label htmlFor="title">Title *</label>
              <input
                type="text"
                id="title"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                placeholder="Enter video title"
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group full-width">
              <label htmlFor="description">Description *</label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Enter video description"
                rows={4}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="doctor_name">Doctor Name</label>
              <input
                type="text"
                id="doctor_name"
                name="doctor_name"
                value={formData.doctor_name}
                onChange={handleInputChange}
                placeholder="Dr. Name"
              />
            </div>

            <div className="form-group">
              <label htmlFor="doctor_degree">Doctor Qualification</label>
              <input
                type="text"
                id="doctor_degree"
                name="doctor_degree"
                value={formData.doctor_degree}
                onChange={handleInputChange}
                placeholder="MBBS, MD, etc."
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="tags">Tags (comma separated)</label>
              <input
                type="text"
                id="tags"
                name="tags"
                value={formData.tags}
                onChange={handleInputChange}
                placeholder="health, wellness, tips"
              />
            </div>

          </div>

          {/* Radius Map Selector */}
          <RadiusMapSelector
            latitude={video.location?.coordinates?.[1] || 12.9716}
            longitude={video.location?.coordinates?.[0] || 77.5946}
            radiusKm={formData.visibility_radius_km}
            onRadiusChange={(radius) => setFormData(prev => ({ ...prev, visibility_radius_km: radius }))}
            locationName={video.location?.address || video.location?.city || video.hospital_name || 'Your location'}
          />

          <div className="form-row" style={{ marginTop: '20px' }}>
            <div className="form-group">
              <label htmlFor="publish_status">Status</label>
              <select
                id="publish_status"
                name="publish_status"
                value={formData.publish_status}
                onChange={handleInputChange}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="scheduled">Scheduled</option>
              </select>
            </div>

          </div>

          <div className="edit-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={updating}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`btn-primary ${updating ? 'loading' : ''}`}
              disabled={updating}
            >
              {updating ? (
                <div className="btn-loading">
                  <div className="btn-spinner"></div>
                  <span>Updating...</span>
                </div>
              ) : (
                '💾 Save Changes'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default VideoEdit;
