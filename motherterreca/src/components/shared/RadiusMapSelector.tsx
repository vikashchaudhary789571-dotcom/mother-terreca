import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Circle, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './RadiusMapSelector.css';

// Fix Leaflet default marker icon issue
const customIcon = L.divIcon({
  className: 'custom-map-pin',
  html: `<div style="
    width: 32px; height: 32px; 
    background: linear-gradient(135deg, #667eea, #764ba2); 
    border-radius: 50% 50% 50% 0; 
    transform: rotate(-45deg); 
    border: 3px solid #fff; 
    box-shadow: 0 3px 10px rgba(0,0,0,0.3);
    display: flex; align-items: center; justify-content: center;
  ">
    <div style="
      width: 10px; height: 10px; 
      background: #fff; 
      border-radius: 50%; 
      transform: rotate(45deg);
    "></div>
  </div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 32],
});

interface RadiusMapSelectorProps {
  latitude: number;
  longitude: number;
  radiusKm: string;
  onRadiusChange: (radius: string) => void;
  locationName?: string;
}

// Component to auto-fit map bounds when radius changes
const MapUpdater: React.FC<{ lat: number; lng: number; radiusKm: number }> = ({ lat, lng, radiusKm }) => {
  const map = useMap();
  const prevRadius = useRef(radiusKm);

  useEffect(() => {
    if (prevRadius.current !== radiusKm) {
      const radiusMeters = radiusKm * 1000;
      const center = L.latLng(lat, lng);
      const bounds = center.toBounds(radiusMeters * 2.2);
      map.flyToBounds(bounds, { padding: [30, 30], duration: 0.8, maxZoom: 16 });
      prevRadius.current = radiusKm;
    }
  }, [map, lat, lng, radiusKm]);

  return null;
};

const radiusOptions = [
  { value: '5', label: '5 km', desc: 'Nearby' },
  { value: '10', label: '10 km', desc: 'City' },
  { value: '50', label: '50 km', desc: 'District' },
  { value: '100', label: '100 km', desc: 'Regional' },
  { value: '500', label: '500 km', desc: 'State' },
];

const RadiusMapSelector: React.FC<RadiusMapSelectorProps> = ({
  latitude,
  longitude,
  radiusKm,
  onRadiusChange,
  locationName
}) => {
  const radiusMeters = Number(radiusKm) * 1000;

  // Calculate initial zoom based on radius
  const getInitialZoom = (km: number) => {
    if (km <= 5) return 12;
    if (km <= 10) return 11;
    if (km <= 50) return 9;
    if (km <= 100) return 8;
    return 6;
  };

  return (
    <div className="radius-map-card">
      {/* Header */}
      <div className="radius-map-header">
        <div className="radius-map-header-left">
          <div className="radius-map-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <circle cx="12" cy="12" r="3" />
              <line x1="12" y1="2" x2="12" y2="4" />
              <line x1="12" y1="20" x2="12" y2="22" />
              <line x1="2" y1="12" x2="4" y2="12" />
              <line x1="20" y1="12" x2="22" y2="12" />
            </svg>
          </div>
          <div>
            <h4 className="radius-map-title">Video Visibility Radius</h4>
            <p className="radius-map-subtitle">
              {locationName || 'Your location'} — {radiusKm} km radius
            </p>
          </div>
        </div>
        <div className="radius-map-badge">
          <span className="radius-map-badge-value">{radiusKm} km</span>
        </div>
      </div>

      {/* Content: Map + Controls side by side */}
      <div className="radius-map-body">
        {/* Left: Real Map */}
        <div className="radius-map-container">
          <MapContainer
            center={[latitude, longitude]}
            zoom={getInitialZoom(Number(radiusKm))}
            scrollWheelZoom={false}
            zoomControl={true}
            dragging={true}
            style={{ width: '100%', height: '100%', borderRadius: '12px' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            
            {/* Radius circle */}
            <Circle
              center={[latitude, longitude]}
              radius={radiusMeters}
              pathOptions={{
                color: '#667eea',
                fillColor: '#667eea',
                fillOpacity: 0.15,
                weight: 2,
                dashArray: '6, 6',
              }}
            />
            
            {/* Inner glow circle */}
            <Circle
              center={[latitude, longitude]}
              radius={radiusMeters * 0.02}
              pathOptions={{
                color: '#764ba2',
                fillColor: '#764ba2',
                fillOpacity: 0.6,
                weight: 0,
              }}
            />

            {/* Provider location marker */}
            <Marker position={[latitude, longitude]} icon={customIcon} />

            {/* Auto-fit bounds */}
            <MapUpdater lat={latitude} lng={longitude} radiusKm={Number(radiusKm)} />
          </MapContainer>
          
          {/* Map overlay label */}
          <div className="radius-map-overlay-label">
            <span>{radiusKm} km around your location</span>
          </div>
        </div>

        {/* Right: Radius Options */}
        <div className="radius-map-controls">
          <div className="radius-controls-header">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 6v6l4 2" />
            </svg>
            <span>Select Radius</span>
          </div>
          
          <div className="radius-options-list">
            {radiusOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`radius-option-item ${radiusKm === option.value ? 'active' : ''}`}
                onClick={() => onRadiusChange(option.value)}
              >
                <div className="radius-option-radio">
                  {radiusKm === option.value && <div className="radius-option-radio-dot" />}
                </div>
                <div className="radius-option-info">
                  <span className="radius-option-label">{option.label}</span>
                  <span className="radius-option-desc">{option.desc}</span>
                </div>
                {radiusKm === option.value && (
                  <svg className="radius-option-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#667eea" strokeWidth="3">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </button>
            ))}
          </div>

          {/* Targeted location info */}
          <div className="radius-targeted-info">
            <div className="radius-targeted-header">
              <span>Targeted location (1)</span>
            </div>
            <div className="radius-targeted-item">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#667eea" strokeWidth="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span>{radiusKm} km around {locationName || 'your location'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="radius-map-footer">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
        <span>Your video will be visible to all app users within <strong>{radiusKm} km</strong> of your location on the map</span>
      </div>
    </div>
  );
};

export default RadiusMapSelector;
