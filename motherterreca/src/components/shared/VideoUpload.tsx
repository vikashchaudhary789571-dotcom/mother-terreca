import React, { useState } from 'react';
import { videoAPI } from '../../utils/api';
import './VideoUpload.css';

interface HospitalLocation {
  coordinates?: number[]; // [longitude, latitude]
  address?: string;
  city?: string;
}

interface VideoUploadProps {
  onClose: () => void;
  onSuccess: (video: any) => void;
  hospitalId: string;
  hospitalName: string;
  hospitalLocation?: HospitalLocation;
}

const VideoUpload: React.FC<VideoUploadProps> = ({ onClose, onSuccess, hospitalId, hospitalName, hospitalLocation }) => {
  // Debug log on component mount
  console.log('🎬 VideoUpload Component Mounted');
  console.log('🎬 hospitalLocation received:', hospitalLocation);
  console.log('🎬 hospitalLocation.city:', hospitalLocation?.city);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    doctor_name: '',
    doctor_degree: '',
    visibility_radius_km: '10',
    publish_status: 'published',
    end_date: '', // Video expiry date
    is_promoted: false,
    promoted_radius_km: '0',
  });
  
  // Tags as array for one-by-one addition
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string>('');
  const [thumbnailPreview, setThumbnailPreview] = useState<string>('');
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');

  // Add tag to array
  const handleAddTag = () => {
    const trimmedTag = tagInput.trim().toLowerCase();
    if (trimmedTag && !tags.includes(trimmedTag) && tags.length < 10) {
      setTags([...tags, trimmedTag]);
      setTagInput('');
    }
  };

  // Remove tag from array
  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  // Handle Enter key for adding tag
  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    }));
  };

  // Auto-generate thumbnail from video and extract duration
  const generateThumbnailFromVideo = (videoUrl: string, file: File): Promise<{ thumbnail: File; duration: number }> => {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.src = videoUrl;
      video.crossOrigin = 'anonymous';
      video.muted = true;
      video.preload = 'metadata';
      
      video.onloadedmetadata = () => {
        const duration = Math.floor(video.duration);
        console.log('📹 Video duration extracted:', duration, 'seconds');
        
        // Now seek to capture thumbnail
        video.currentTime = Math.min(1, video.duration * 0.1);
        
        video.onseeked = () => {
          const canvas = document.createElement('canvas');
          canvas.width = video.videoWidth || 1280;
          canvas.height = video.videoHeight || 720;
          
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            
            canvas.toBlob((blob) => {
              if (blob) {
                const thumbnailFile = new File([blob], `thumbnail_${file.name.split('.')[0]}.jpg`, {
                  type: 'image/jpeg'
                });
                console.log('✅ Thumbnail generated, duration:', duration);
                resolve({ thumbnail: thumbnailFile, duration });
              } else {
                reject(new Error('Failed to generate thumbnail'));
              }
            }, 'image/jpeg', 0.8);
          } else {
            reject(new Error('Failed to get canvas context'));
          }
        };
      };
      
      video.onerror = () => {
        reject(new Error('Failed to load video'));
      };
    });
  };

  const handleVideoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 100 * 1024 * 1024) { // 100MB limit
        setError('Video file size should be less than 100MB');
        return;
      }
      setVideoFile(file);
      const url = URL.createObjectURL(file);
      setVideoPreview(url);
      setError('');
      
      // Auto-generate thumbnail from video and extract duration
      try {
        const { thumbnail: autoThumbnail, duration } = await generateThumbnailFromVideo(url, file);
        setThumbnailFile(autoThumbnail);
        setThumbnailPreview(URL.createObjectURL(autoThumbnail));
        setVideoDuration(duration);
        console.log('✅ Thumbnail auto-generated from video');
        console.log('✅ Duration extracted:', duration, 'seconds');
      } catch (err) {
        console.log('⚠️ Could not auto-generate thumbnail:', err);
        // User can still manually upload thumbnail if auto-generation fails
      }
    }
  };

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        setError('Thumbnail size should be less than 5MB');
        return;
      }
      setThumbnailFile(file);
      const url = URL.createObjectURL(file);
      setThumbnailPreview(url);
      setError('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!videoFile) {
      setError('Please select a video file');
      return;
    }
    
    if (!thumbnailFile) {
      setError('Thumbnail not generated. Please try selecting video again or upload manually.');
      return;
    }

    setUploading(true);
    setError('');

    try {
      console.log('Starting video upload...');
      console.log('Hospital ID:', hospitalId);
      console.log('Video file:', videoFile.name, videoFile.size);
      console.log('Thumbnail file:', thumbnailFile.name, thumbnailFile.size);
      console.log('🔥 hospitalLocation prop received:', JSON.stringify(hospitalLocation));
      console.log('🔥 hospitalLocation.city:', hospitalLocation?.city);
      
      // Get city from hospitalLocation - already has fallback from HospitalDashboard
      const locationAddress = hospitalLocation?.city || 'India';
      console.log('🔥 Final locationAddress:', locationAddress);
      
      // Use coordinates if available and valid (not 0,0)
      const coords = hospitalLocation?.coordinates;
      const hasValidCoordinates = coords && coords.length === 2 && (coords[0] !== 0 || coords[1] !== 0);
      
      const location = {
        type: 'Point',
        coordinates: hasValidCoordinates ? coords : [77.5946, 12.9716],
        address: locationAddress,
        city: hospitalLocation?.city || locationAddress // Add city for filtering
      };
      
      console.log('🔥 Final location object:', JSON.stringify(location));
      console.log('🏷️ Tags to upload:', tags);

      const uploadData = new FormData();
      uploadData.append('video', videoFile);
      uploadData.append('thumbnail', thumbnailFile);
      uploadData.append('title', formData.title);
      uploadData.append('description', formData.description);
      uploadData.append('hospital_id', hospitalId);
      uploadData.append('hospital_name', hospitalName);
      uploadData.append('doctor_name', formData.doctor_name);
      uploadData.append('doctor_degree', formData.doctor_degree);
      uploadData.append('location', JSON.stringify(location));
      uploadData.append('visibility_radius_km', formData.visibility_radius_km);
      uploadData.append('tags', JSON.stringify(tags));
      uploadData.append('publish_status', formData.publish_status);
      if (formData.end_date) {
        uploadData.append('end_date', formData.end_date); // Video expiry date
      }
      uploadData.append('is_promoted', formData.is_promoted.toString());
      uploadData.append('promoted_radius_km', formData.promoted_radius_km);
      uploadData.append('duration', videoDuration.toString());

      console.log('Uploading to API...');
      console.log('📅 End date:', formData.end_date || 'No expiry');
      const response = await videoAPI.upload(uploadData);
      console.log('Upload response:', response.data);
      
      if (response.data.success) {
        console.log('Video uploaded successfully!');
        onSuccess(response.data.data);
        onClose();
      } else {
        const errorMsg = response.data.message || 'Failed to upload video';
        console.error('Upload failed:', errorMsg);
        setError(errorMsg);
      }
    } catch (err: any) {
      console.error('Upload error:', err);
      console.error('Error details:', err.response?.data);
      
      if (err.response?.status === 404) {
        setError('Upload endpoint not found. Please check backend API is running.');
      } else if (err.message === 'Network Error') {
        setError('Cannot connect to server. Please check if backend is running on the correct port.');
      } else {
        setError(err.response?.data?.message || err.message || 'Failed to upload video. Please try again.');
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="video-upload-modal">
      <div className="video-upload-container">
        <div className="upload-header">
          <h2>📹 Upload New Video</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="upload-form">
          {error && (
            <div className="upload-error">
              <span>⚠️</span>
              <p>{error}</p>
            </div>
          )}

          <div className="upload-row">
            <div className="upload-section video-section">
              <h3>Video File *</h3>
              <div className="file-upload-area">
                {videoPreview ? (
                  <div className="preview-container">
                    <video src={videoPreview} controls className="video-preview" />
                    <button 
                      type="button" 
                      className="change-file-btn"
                      onClick={() => {
                        setVideoFile(null);
                        setVideoPreview('');
                      }}
                    >
                      Change Video
                    </button>
                  </div>
                ) : (
                  <label className="file-upload-label">
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handleVideoChange}
                      required
                    />
                    <div className="upload-placeholder">
                      <span className="upload-icon">🎥</span>
                      <p>Click to select video</p>
                      <span className="upload-hint">Max size: 100MB</span>
                    </div>
                  </label>
                )}
              </div>
            </div>

            <div className="upload-section thumbnail-section">
              <h3>Thumbnail (Auto-generated)</h3>
              <div className="file-upload-area">
                {thumbnailPreview ? (
                  <div className="preview-container">
                    <img src={thumbnailPreview} alt="Thumbnail" className="thumbnail-preview" />
                    <p style={{ fontSize: '0.75rem', color: '#10b981', margin: '0.5rem 0' }}>✅ Auto-generated from video</p>
                    <label className="change-file-btn" style={{ cursor: 'pointer' }}>
                      Change Thumbnail
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleThumbnailChange}
                        style={{ display: 'none' }}
                      />
                    </label>
                  </div>
                ) : (
                  <div className="upload-placeholder">
                    <span className="upload-icon">🖼️</span>
                    <p>Thumbnail will be auto-generated</p>
                    <span className="upload-hint">Select a video first</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="form-group">
            <label>Video Title *</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              placeholder="Enter video title"
              required
              maxLength={200}
            />
          </div>

          <div className="form-group">
            <label>Description *</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Describe your video..."
              required
              rows={4}
              maxLength={2000}
            />
          </div>

          <div className="upload-row">
            <div className="form-group">
              <label>Doctor Name</label>
              <input
                type="text"
                name="doctor_name"
                value={formData.doctor_name}
                onChange={handleInputChange}
                placeholder="Dr. Name"
              />
            </div>

            <div className="form-group">
              <label>Doctor Degree</label>
              <input
                type="text"
                name="doctor_degree"
                value={formData.doctor_degree}
                onChange={handleInputChange}
                placeholder="MBBS, MD, etc."
              />
            </div>
          </div>

          <div className="form-group">
            <label>Tags <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '400' }}>({tags.length}/10)</span></label>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                placeholder="Type tag and press Enter or Add"
                style={{ flex: 1 }}
                maxLength={30}
                disabled={tags.length >= 10}
              />
              <button
                type="button"
                onClick={handleAddTag}
                disabled={!tagInput.trim() || tags.length >= 10}
                style={{
                  padding: '0.5rem 1rem',
                  background: tagInput.trim() && tags.length < 10 ? '#3b82f6' : '#e2e8f0',
                  color: tagInput.trim() && tags.length < 10 ? '#ffffff' : '#94a3b8',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: '500',
                  cursor: tagInput.trim() && tags.length < 10 ? 'pointer' : 'not-allowed',
                  transition: 'all 0.2s ease',
                  whiteSpace: 'nowrap'
                }}
              >
                + Add
              </button>
            </div>
            {tags.length > 0 && (
              <div style={{ 
                display: 'flex', 
                flexWrap: 'wrap', 
                gap: '0.5rem',
                padding: '0.75rem',
                background: '#f8fafc',
                borderRadius: '8px',
                border: '1px solid #e2e8f0'
              }}>
                {tags.map((tag, index) => (
                  <span
                    key={index}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.375rem',
                      padding: '0.375rem 0.75rem',
                      background: '#dbeafe',
                      color: '#1e40af',
                      borderRadius: '20px',
                      fontSize: '0.8125rem',
                      fontWeight: '500'
                    }}
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '18px',
                        height: '18px',
                        background: '#93c5fd',
                        border: 'none',
                        borderRadius: '50%',
                        color: '#1e40af',
                        fontSize: '0.875rem',
                        cursor: 'pointer',
                        lineHeight: '1'
                      }}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
            <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.375rem' }}>
              Add tags like: health, cardiology, surgery, tips, wellness
            </p>
          </div>

          <div className="upload-row">
            <div className="form-group">
              <label>Visibility Radius (km)</label>
              <input
                type="number"
                name="visibility_radius_km"
                value={formData.visibility_radius_km}
                onChange={handleInputChange}
                min="1"
                max="1000"
              />
            </div>

            <div className="form-group">
              <label>Publish Status</label>
              <select
                name="publish_status"
                value={formData.publish_status}
                onChange={handleInputChange}
              >
                <option value="published">Publish Now</option>
                <option value="draft">Save as Draft</option>
                <option value="scheduled">Schedule for Later</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              Video End Date 
              <span style={{ 
                fontSize: '0.6875rem', 
                color: '#64748b', 
                fontWeight: '400',
                background: '#f1f5f9',
                padding: '0.125rem 0.5rem',
                borderRadius: '4px'
              }}>
                Optional
              </span>
            </label>
            <input
              type="date"
              name="end_date"
              value={formData.end_date}
              onChange={handleInputChange}
              min={new Date().toISOString().split('T')[0]}
              style={{ cursor: 'pointer' }}
            />
            <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.375rem' }}>
              Video will auto-expire and hide from users after this date. Leave empty for no expiry.
            </p>
          </div>

          {uploading && (
            <div className="upload-progress">
              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p>Uploading... {uploadProgress}%</p>
            </div>
          )}

          <div className="form-actions">
            <button 
              type="button" 
              className="cancel-btn" 
              onClick={onClose}
              disabled={uploading}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="upload-btn"
              disabled={uploading || !videoFile || !thumbnailFile}
            >
              {uploading ? 'Uploading...' : 'Upload Video'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default VideoUpload;
