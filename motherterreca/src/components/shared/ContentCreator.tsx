import React, { useState } from 'react';
import { useNotifications } from '../../contexts/NotificationContext';

interface ContentCreatorProps {
  userType: 'hospital' | 'clinic' | 'pharmacy' | 'medical';
  onContentCreated: (content: any) => void;
  onClose: () => void;
}

const ContentCreator: React.FC<ContentCreatorProps> = ({ userType, onContentCreated, onClose }) => {
  const { addNotification } = useNotifications();
  const [contentType, setContentType] = useState<'blog' | 'video' | 'service' | 'doctor-profile'>('blog');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [doctorSpecialty, setDoctorSpecialty] = useState('');
  const [servicePrice, setServicePrice] = useState('');
  const [media, setMedia] = useState<File | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);

  const getContentTypeConfig = () => {
    const configs = {
      hospital: {
        blog: { icon: '📝', label: 'Hospital Blog Post', placeholder: 'Share medical insights, health tips, or hospital updates...' },
        video: { icon: '🎥', label: 'Hospital Video', placeholder: 'Showcase facilities, medical procedures, or educational content...' },
        'doctor-profile': { icon: '👨‍⚕️', label: 'Doctor Profile', placeholder: 'Introduce your medical specialists and their expertise...' },
        service: { icon: '🏥', label: 'Medical Service', placeholder: 'Highlight specialized treatments and medical services...' }
      },
      clinic: {
        blog: { icon: '📝', label: 'Clinic Blog Post', placeholder: 'Share medical knowledge, patient care tips, or clinic updates...' },
        video: { icon: '🎥', label: 'Clinic Video', placeholder: 'Show your clinic facilities, consultation process, or health education...' },
        'doctor-profile': { icon: '👩‍⚕️', label: 'Doctor Info', placeholder: 'Share your medical background, specializations, and approach...' },
        service: { icon: '🩺', label: 'Clinic Service', placeholder: 'Promote your consultation services and treatment options...' }
      },
      pharmacy: {
        blog: { icon: '📝', label: 'Pharmacy Blog', placeholder: 'Share medication guidance, health tips, or pharmacy updates...' },
        video: { icon: '🎥', label: 'Pharmacy Video', placeholder: 'Show medicine information, usage guides, or pharmacy facilities...' },
        service: { icon: '💊', label: 'Medicine Service', placeholder: 'Highlight available medications and pharmaceutical services...' }
      },
      medical: {
        blog: { icon: '📝', label: 'Lab Blog Post', placeholder: 'Share lab test information, health screening tips, or updates...' },
        video: { icon: '🎥', label: 'Lab Video', placeholder: 'Show testing procedures, lab facilities, or result explanations...' },
        service: { icon: '🧪', label: 'Lab Service', placeholder: 'Promote diagnostic tests and pathology services...' }
      }
    };
    return configs[userType];
  };

  const handleAddTag = () => {
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      setTags([...tags, newTag.trim()]);
      setNewTag('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleMediaUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setMedia(e.target.files[0]);
    }
  };

  const handlePublish = async () => {
    if (!title.trim() || !description.trim()) {
      addNotification({ 
        type: 'warning', 
        title: 'Missing Information', 
        message: 'Please fill in all required fields' 
      });
      return;
    }

    setIsPublishing(true);
    
    // Simulate publishing delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const newContent = {
      id: `content_${Date.now()}`,
      type: contentType,
      title,
      description,
      tags,
      doctorName: contentType === 'doctor-profile' ? doctorName : undefined,
      doctorSpecialty: contentType === 'doctor-profile' ? doctorSpecialty : undefined,
      servicePrice: contentType === 'service' ? servicePrice : undefined,
      media: media?.name,
      createdAt: new Date(),
      views: 0,
      likes: 0,
      comments: []
    };

    onContentCreated(newContent);
    
    addNotification({
      type: 'success',
      title: 'Content Published!',
      message: `Your ${contentType} has been published successfully`
    });

    setIsPublishing(false);
    onClose();
  };

  const config = getContentTypeConfig();
  const availableTypes = Object.keys(config) as Array<keyof typeof config>;
  const currentConfig = config[contentType];

  return (
    <div className="content-creator-overlay">
      <div className="content-creator-modal">
        <div className="creator-header">
          <h2>✨ Create New Content</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="creator-content">
          <div className="content-type-selector">
            <h3>Select Content Type</h3>
            <div className="type-grid">
              {availableTypes.map(type => (
                <button
                  key={type}
                  className={`type-btn ${contentType === type ? 'active' : ''}`}
                  onClick={() => setContentType(type)}
                >
                  <span className="type-icon">{config[type].icon}</span>
                  <span className="type-label">{config[type].label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="content-form">
            <div className="form-header">
              <span className="current-type-icon">{currentConfig.icon}</span>
              <h4>{currentConfig.label}</h4>
            </div>

            <div className="form-group">
              <label>Title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`Enter ${currentConfig.label.toLowerCase()} title...`}
                maxLength={100}
              />
              <div className="char-count">{title.length}/100</div>
            </div>

            {contentType === 'doctor-profile' && (
              <>
                <div className="form-row">
                  <div className="form-group">
                    <label>Doctor Name *</label>
                    <input
                      type="text"
                      value={doctorName}
                      onChange={(e) => setDoctorName(e.target.value)}
                      placeholder="Dr. Full Name"
                    />
                  </div>
                  <div className="form-group">
                    <label>Specialization *</label>
                    <input
                      type="text"
                      value={doctorSpecialty}
                      onChange={(e) => setDoctorSpecialty(e.target.value)}
                      placeholder="Medical Specialty"
                    />
                  </div>
                </div>
              </>
            )}

            {contentType === 'service' && (
              <div className="form-group">
                <label>Service Price (HealthCoins)</label>
                <input
                  type="number"
                  value={servicePrice}
                  onChange={(e) => setServicePrice(e.target.value)}
                  placeholder="Enter price in HealthCoins"
                  min="0"
                />
              </div>
            )}

            <div className="form-group">
              <label>Description *</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={currentConfig.placeholder}
                maxLength={500}
                rows={6}
              />
              <div className="char-count">{description.length}/500</div>
            </div>

            <div className="form-group">
              <label>Media Upload</label>
              <div className="media-upload">
                <input
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleMediaUpload}
                  id="media-upload"
                />
                <label htmlFor="media-upload" className="upload-btn">
                  📎 Choose {contentType === 'video' ? 'Video' : 'Image/Video'}
                </label>
                {media && (
                  <div className="uploaded-file">
                    ✅ {media.name}
                  </div>
                )}
              </div>
            </div>

            <div className="form-group">
              <label>Tags</label>
              <div className="tags-input">
                <input
                  type="text"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  placeholder="Add tags (e.g., cardiology, emergency, medicines)"
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                />
                <button type="button" onClick={handleAddTag}>Add</button>
              </div>
              <div className="tags-list">
                {tags.map(tag => (
                  <span key={tag} className="tag">
                    {tag}
                    <button onClick={() => handleRemoveTag(tag)}>×</button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="creator-actions">
            <button className="cancel-btn" onClick={onClose}>Cancel</button>
            <button 
              className="publish-btn" 
              onClick={handlePublish}
              disabled={isPublishing || !title.trim() || !description.trim()}
            >
              {isPublishing ? '📤 Publishing...' : '🚀 Publish Content'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContentCreator;