import { useState } from 'react';
import type { Post } from '../../types';
import './PostCreator.css';

interface PostCreatorProps {
  onClose: () => void;
  onSubmit: (post: Omit<Post, 'id' | 'createdAt' | 'authorId' | 'authorName'>) => void;
  userRole: 'hospital' | 'clinic' | 'pharmacy' | 'medical';
}

const PostCreator = ({ onClose, onSubmit, userRole: _ }: PostCreatorProps) => {
  const [postType, setPostType] = useState<'video' | 'story' | 'about'>('video');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    content: '',
    tags: '',
    visibility: 'public' as 'public' | 'members' | 'private',
    status: 'draft' as 'draft' | 'published' | 'scheduled'
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const post = {
      type: postType,
      title: formData.title,
      description: formData.description,
      content: formData.content,
      tags: formData.tags.split(',').map(tag => tag.trim()).filter(Boolean),
      visibility: formData.visibility,
      status: formData.status,
      publishedAt: formData.status === 'published' ? new Date() : undefined,
      likes: 0,
      comments: 0,
      shares: 0
    };

    onSubmit(post);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="post-creator-overlay">
      <div className="post-creator-modal">
        <div className="modal-header">
          <h2>Create New {postType === 'video' ? 'Video Post' : postType === 'story' ? 'Story' : 'About Content'}</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <form onSubmit={handleSubmit} className="post-form">
          <div className="post-type-selector">
            <label>Post Type:</label>
            <div className="type-buttons">
              <button
                type="button"
                className={`type-btn ${postType === 'video' ? 'active' : ''}`}
                onClick={() => setPostType('video')}
              >
                📹 Video
              </button>
              <button
                type="button"
                className={`type-btn ${postType === 'story' ? 'active' : ''}`}
                onClick={() => setPostType('story')}
              >
                📝 Story
              </button>
              <button
                type="button"
                className={`type-btn ${postType === 'about' ? 'active' : ''}`}
                onClick={() => setPostType('about')}
              >
                ℹ️ About
              </button>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="title">Title *</label>
              <input
                type="text"
                id="title"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                placeholder={
                  postType === 'video' ? 'Enter video title' :
                  postType === 'story' ? 'Enter story title' :
                  'Enter about section title'
                }
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="description">Description *</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Brief description or summary"
              rows={3}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="content">
              {postType === 'video' ? 'Video Details' : 
               postType === 'story' ? 'Story Content' : 
               'About Content'} *
            </label>
            <textarea
              id="content"
              name="content"
              value={formData.content}
              onChange={handleInputChange}
              placeholder={
                postType === 'video' ? 'Detailed video description, doctor information, etc.' :
                postType === 'story' ? 'Write your story content here...' :
                'Detailed information about your hospital/clinic...'
              }
              rows={6}
              required
            />
          </div>

          {postType === 'video' && (
            <div className="media-upload-section">
              <label>Video File</label>
              <div className="upload-area">
                <div className="upload-placeholder">
                  <span className="upload-icon">📹</span>
                  <p>Click to upload video or drag and drop</p>
                  <small>MP4, AVI, MOV up to 50MB</small>
                </div>
                <input type="file" accept="video/*" style={{ display: 'none' }} />
              </div>
            </div>
          )}

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="tags">Tags</label>
              <input
                type="text"
                id="tags"
                name="tags"
                value={formData.tags}
                onChange={handleInputChange}
                placeholder="Enter tags separated by commas (e.g., cardiology, emergency, pediatrics)"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="visibility">Visibility</label>
              <select
                id="visibility"
                name="visibility"
                value={formData.visibility}
                onChange={handleInputChange}
              >
                <option value="public">Public - Everyone can see</option>
                <option value="members">Members Only - Paid members only</option>
                <option value="private">Private - Internal use only</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="status">Status</label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleInputChange}
              >
                <option value="draft">Save as Draft</option>
                <option value="published">Publish Now</option>
                <option value="scheduled">Schedule for Later</option>
              </select>
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="cancel-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="submit-btn">
              {formData.status === 'published' ? 'Publish' : 
               formData.status === 'scheduled' ? 'Schedule' : 
               'Save Draft'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PostCreator;