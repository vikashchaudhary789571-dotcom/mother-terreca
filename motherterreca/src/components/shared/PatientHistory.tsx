import React, { useState, useEffect } from 'react';
import { useNotifications } from '../../contexts/NotificationContext';

interface MedicalRecord {
  id: string;
  date: string;
  type: 'consultation' | 'prescription' | 'lab-test' | 'procedure' | 'vaccination' | 'emergency';
  title: string;
  description: string;
  doctor: string;
  facility: string;
  documents?: string[];
  status: 'completed' | 'pending' | 'in-progress' | 'cancelled';
  severity?: 'low' | 'medium' | 'high' | 'critical';
  tags?: string[];
  vitals?: {
    bloodPressure?: string;
    heartRate?: number;
    temperature?: number;
    weight?: number;
    height?: number;
    bloodSugar?: number;
    oxygen?: number;
  };
  medications?: {
    name: string;
    dosage: string;
    frequency: string;
    duration: string;
  }[];
  labResults?: {
    test: string;
    value: string;
    normal: string;
    unit: string;
    status: 'normal' | 'abnormal' | 'critical';
  }[];
}

interface PatientInfo {
  id: string;
  name: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  bloodType: string;
  allergies: string[];
  chronicConditions: string[];
  emergencyContact: {
    name: string;
    phone: string;
    relation: string;
  };
  insurance: {
    provider: string;
    policyNumber: string;
  };
  lastVisit: string;
}

interface PatientHistoryProps {
  patientId: string;
  onClose: () => void;
  onScheduleFollowup?: (patientId: string) => void;
  onAddRecord?: (patientId: string) => void;
}

const PatientHistory: React.FC<PatientHistoryProps> = ({ 
  patientId, 
  onClose, 
  onScheduleFollowup,
  onAddRecord 
}) => {
  const { addNotification } = useNotifications();
  const [patient, setPatient] = useState<PatientInfo | null>(null);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [filteredRecords, setFilteredRecords] = useState<MedicalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRecord, setSelectedRecord] = useState<MedicalRecord | null>(null);
  const [viewMode, setViewMode] = useState<'timeline' | 'category' | 'summary'>('timeline');
  const [filterType, setFilterType] = useState<string>('all');
  const [dateRange, setDateRange] = useState<'all' | '30d' | '90d' | '1y' | '5y'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Mock data - in real app, this would come from API
  useEffect(() => {
    const fetchPatientData = async () => {
      setLoading(true);
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const mockPatient: PatientInfo = {
        id: patientId,
        name: 'Sarah Johnson',
        age: 34,
        gender: 'female',
        bloodType: 'O+',
        allergies: ['Penicillin', 'Shellfish'],
        chronicConditions: ['Hypertension', 'Type 2 Diabetes'],
        emergencyContact: {
          name: 'John Johnson',
          phone: '+1-555-0123',
          relation: 'Spouse'
        },
        insurance: {
          provider: 'BlueCross BlueShield',
          policyNumber: 'BC-123456789'
        },
        lastVisit: '2024-11-15'
      };

      const mockRecords: MedicalRecord[] = [
        {
          id: 'rec_001',
          date: '2024-11-15',
          type: 'consultation',
          title: 'Routine Diabetes Check-up',
          description: 'Regular monitoring of diabetes management. Blood sugar levels stable.',
          doctor: 'Dr. Emily Chen',
          facility: 'HealthCare Plus Clinic',
          status: 'completed',
          severity: 'low',
          tags: ['diabetes', 'routine'],
          vitals: {
            bloodPressure: '125/80',
            heartRate: 72,
            temperature: 98.6,
            weight: 68,
            bloodSugar: 145
          },
          medications: [
            { name: 'Metformin', dosage: '500mg', frequency: 'Twice daily', duration: '3 months' },
            { name: 'Lisinopril', dosage: '10mg', frequency: 'Once daily', duration: '3 months' }
          ]
        },
        {
          id: 'rec_002',
          date: '2024-11-10',
          type: 'lab-test',
          title: 'HbA1c and Lipid Panel',
          description: 'Quarterly blood work to monitor diabetes and cardiovascular health.',
          doctor: 'Dr. Emily Chen',
          facility: 'MediLab Testing Center',
          status: 'completed',
          severity: 'medium',
          tags: ['lab-test', 'diabetes', 'cardiovascular'],
          labResults: [
            { test: 'HbA1c', value: '7.2', normal: '<7.0', unit: '%', status: 'abnormal' },
            { test: 'Total Cholesterol', value: '195', normal: '<200', unit: 'mg/dL', status: 'normal' },
            { test: 'HDL Cholesterol', value: '45', normal: '>40', unit: 'mg/dL', status: 'normal' },
            { test: 'LDL Cholesterol', value: '120', normal: '<100', unit: 'mg/dL', status: 'abnormal' },
            { test: 'Triglycerides', value: '150', normal: '<150', unit: 'mg/dL', status: 'normal' }
          ]
        },
        {
          id: 'rec_003',
          date: '2024-10-28',
          type: 'prescription',
          title: 'Blood Pressure Medication Adjustment',
          description: 'Increased Lisinopril dosage due to elevated blood pressure readings.',
          doctor: 'Dr. Emily Chen',
          facility: 'HealthCare Plus Clinic',
          status: 'completed',
          severity: 'medium',
          tags: ['hypertension', 'medication-change'],
          medications: [
            { name: 'Lisinopril', dosage: '10mg', frequency: 'Once daily', duration: 'Ongoing' }
          ]
        },
        {
          id: 'rec_004',
          date: '2024-09-15',
          type: 'procedure',
          title: 'Diabetic Eye Exam',
          description: 'Annual retinal screening for diabetic complications. No signs of retinopathy detected.',
          doctor: 'Dr. Michael Rodriguez',
          facility: 'Vision Care Specialists',
          status: 'completed',
          severity: 'low',
          tags: ['diabetes', 'eye-exam', 'screening'],
          documents: ['retinal_scan_2024_09_15.pdf', 'eye_exam_report.pdf']
        },
        {
          id: 'rec_005',
          date: '2024-08-22',
          type: 'vaccination',
          title: 'Annual Flu Vaccination',
          description: 'Seasonal influenza vaccine administered. No adverse reactions observed.',
          doctor: 'Dr. Sarah Kim',
          facility: 'Community Health Center',
          status: 'completed',
          severity: 'low',
          tags: ['vaccination', 'prevention']
        },
        {
          id: 'rec_006',
          date: '2024-07-03',
          type: 'emergency',
          title: 'Hypoglycemic Episode',
          description: 'Patient presented with severe hypoglycemia. Blood glucose 45 mg/dL. Treated with IV dextrose.',
          doctor: 'Dr. James Wilson',
          facility: 'City General Hospital ER',
          status: 'completed',
          severity: 'critical',
          tags: ['emergency', 'hypoglycemia', 'diabetes'],
          vitals: {
            bloodPressure: '110/70',
            heartRate: 95,
            bloodSugar: 45,
            oxygen: 98
          }
        }
      ];

      setPatient(mockPatient);
      setRecords(mockRecords);
      setFilteredRecords(mockRecords);
      setLoading(false);
    };

    fetchPatientData();
  }, [patientId]);

  // Filter and search functionality
  useEffect(() => {
    let filtered = records;

    // Filter by type
    if (filterType !== 'all') {
      filtered = filtered.filter(record => record.type === filterType);
    }

    // Filter by date range
    if (dateRange !== 'all') {
      const now = new Date();
      const cutoffDate = new Date();
      
      switch (dateRange) {
        case '30d':
          cutoffDate.setDate(now.getDate() - 30);
          break;
        case '90d':
          cutoffDate.setDate(now.getDate() - 90);
          break;
        case '1y':
          cutoffDate.setFullYear(now.getFullYear() - 1);
          break;
        case '5y':
          cutoffDate.setFullYear(now.getFullYear() - 5);
          break;
      }
      
      filtered = filtered.filter(record => new Date(record.date) >= cutoffDate);
    }

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(record =>
        record.title.toLowerCase().includes(query) ||
        record.description.toLowerCase().includes(query) ||
        record.doctor.toLowerCase().includes(query) ||
        record.tags?.some(tag => tag.toLowerCase().includes(query))
      );
    }

    setFilteredRecords(filtered);
  }, [records, filterType, dateRange, searchQuery]);

  const getTypeIcon = (type: MedicalRecord['type']) => {
    const icons = {
      consultation: '👩‍⚕️',
      prescription: '💊',
      'lab-test': '🧪',
      procedure: '🏥',
      vaccination: '💉',
      emergency: '🚨'
    };
    return icons[type] || '📄';
  };

  const getSeverityColor = (severity?: string) => {
    switch (severity) {
      case 'critical': return '#e74c3c';
      case 'high': return '#f39c12';
      case 'medium': return '#f1c40f';
      case 'low': return '#27ae60';
      default: return '#95a5a6';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const exportHistory = () => {
    addNotification({ type: 'info', title: 'Export Started', message: 'Patient history export started. You will receive an email when ready.' });
  };

  const scheduleFollowup = () => {
    if (onScheduleFollowup && patient) {
      onScheduleFollowup(patient.id);
      addNotification({ type: 'success', title: 'Scheduling Opened', message: 'Follow-up appointment scheduling opened.' });
    }
  };

  if (loading) {
    return (
      <div className="patient-history-overlay">
        <div className="patient-history-modal">
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>Loading patient history...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="patient-history-overlay">
        <div className="patient-history-modal">
          <div className="error-state">
            <h3>Patient Not Found</h3>
            <p>Unable to load patient information.</p>
            <button onClick={onClose}>Close</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="patient-history-overlay">
      <div className="patient-history-modal">
        <div className="patient-history-header">
          <div className="patient-header-info">
            <div className="patient-avatar">
              <span>{patient.name.split(' ').map(n => n[0]).join('')}</span>
            </div>
            <div className="patient-details">
              <h2>{patient.name}</h2>
              <div className="patient-meta">
                <span>{patient.age} years • {patient.gender} • {patient.bloodType}</span>
                <span>Last visit: {formatDate(patient.lastVisit)}</span>
              </div>
            </div>
          </div>
          <div className="patient-header-actions">
            <button 
              className="action-btn secondary"
              onClick={scheduleFollowup}
              title="Schedule Follow-up"
            >
              📅 Schedule
            </button>
            <button 
              className="action-btn secondary"
              onClick={exportHistory}
              title="Export History"
            >
              📄 Export
            </button>
            <button 
              className="action-btn primary"
              onClick={() => onAddRecord && patient && onAddRecord(patient.id)}
              title="Add New Record"
            >
              ➕ Add Record
            </button>
            <button className="close-btn" onClick={onClose}>✕</button>
          </div>
        </div>

        <div className="patient-quick-info">
          <div className="info-card">
            <label>Allergies</label>
            <div className="info-tags">
              {patient.allergies.map((allergy, index) => (
                <span key={index} className="tag allergy">{allergy}</span>
              ))}
            </div>
          </div>
          <div className="info-card">
            <label>Chronic Conditions</label>
            <div className="info-tags">
              {patient.chronicConditions.map((condition, index) => (
                <span key={index} className="tag condition">{condition}</span>
              ))}
            </div>
          </div>
          <div className="info-card">
            <label>Emergency Contact</label>
            <div className="contact-info">
              <span>{patient.emergencyContact.name}</span>
              <span>{patient.emergencyContact.phone}</span>
            </div>
          </div>
        </div>

        <div className="patient-history-controls">
          <div className="view-controls">
            <div className="view-modes">
              <button 
                className={`view-btn ${viewMode === 'timeline' ? 'active' : ''}`}
                onClick={() => setViewMode('timeline')}
              >
                📅 Timeline
              </button>
              <button 
                className={`view-btn ${viewMode === 'category' ? 'active' : ''}`}
                onClick={() => setViewMode('category')}
              >
                📋 Category
              </button>
              <button 
                className={`view-btn ${viewMode === 'summary' ? 'active' : ''}`}
                onClick={() => setViewMode('summary')}
              >
                📊 Summary
              </button>
            </div>
          </div>

          <div className="filter-controls">
            <div className="filter-group">
              <label>Type</label>
              <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                <option value="all">All Types</option>
                <option value="consultation">Consultations</option>
                <option value="prescription">Prescriptions</option>
                <option value="lab-test">Lab Tests</option>
                <option value="procedure">Procedures</option>
                <option value="vaccination">Vaccinations</option>
                <option value="emergency">Emergency</option>
              </select>
            </div>

            <div className="filter-group">
              <label>Time Range</label>
              <select value={dateRange} onChange={(e) => setDateRange(e.target.value as any)}>
                <option value="all">All Time</option>
                <option value="30d">Last 30 Days</option>
                <option value="90d">Last 3 Months</option>
                <option value="1y">Last Year</option>
                <option value="5y">Last 5 Years</option>
              </select>
            </div>

            <div className="search-group">
              <input
                type="text"
                placeholder="Search records..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button className="search-btn">🔍</button>
            </div>
          </div>
        </div>

        <div className="patient-history-content">
          {viewMode === 'timeline' && (
            <div className="timeline-view">
              {filteredRecords.length === 0 ? (
                <div className="empty-state">
                  <p>No medical records found for the selected filters.</p>
                </div>
              ) : (
                <div className="timeline">
                  {filteredRecords.map((record) => (
                    <div 
                      key={record.id} 
                      className={`timeline-item ${record.severity ? `severity-${record.severity}` : ''}`}
                      onClick={() => setSelectedRecord(record)}
                    >
                      <div className="timeline-marker">
                        <span style={{ backgroundColor: getSeverityColor(record.severity) }}>
                          {getTypeIcon(record.type)}
                        </span>
                      </div>
                      <div className="timeline-content">
                        <div className="record-header">
                          <div className="record-title">
                            <h4>{record.title}</h4>
                            <span className="record-type">{record.type.replace('-', ' ')}</span>
                          </div>
                          <div className="record-date">{formatDate(record.date)}</div>
                        </div>
                        <div className="record-summary">
                          <p>{record.description}</p>
                          <div className="record-meta">
                            <span>👨‍⚕️ {record.doctor}</span>
                            <span>🏥 {record.facility}</span>
                          </div>
                        </div>
                        {record.tags && (
                          <div className="record-tags">
                            {record.tags.map((tag, index) => (
                              <span key={index} className="tag">{tag}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {viewMode === 'category' && (
            <div className="category-view">
              {['consultation', 'prescription', 'lab-test', 'procedure', 'vaccination', 'emergency'].map(type => {
                const typeRecords = filteredRecords.filter(r => r.type === type);
                if (typeRecords.length === 0) return null;
                
                return (
                  <div key={type} className="category-section">
                    <h3>{getTypeIcon(type as any)} {type.replace('-', ' ').toUpperCase()} ({typeRecords.length})</h3>
                    <div className="category-records">
                      {typeRecords.map(record => (
                        <div 
                          key={record.id} 
                          className="record-card"
                          onClick={() => setSelectedRecord(record)}
                        >
                          <div className="card-header">
                            <span className="record-title">{record.title}</span>
                            <span className="record-date">{formatDate(record.date)}</span>
                          </div>
                          <div className="card-content">
                            <p>{record.description}</p>
                            <span className="doctor-name">👨‍⚕️ {record.doctor}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {viewMode === 'summary' && (
            <div className="summary-view">
              <div className="summary-stats">
                <div className="stat-card">
                  <div className="stat-value">{records.length}</div>
                  <div className="stat-label">Total Records</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{records.filter(r => r.type === 'consultation').length}</div>
                  <div className="stat-label">Consultations</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{records.filter(r => r.type === 'lab-test').length}</div>
                  <div className="stat-label">Lab Tests</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{records.filter(r => r.severity === 'critical').length}</div>
                  <div className="stat-label">Critical Events</div>
                </div>
              </div>
              
              <div className="summary-recent">
                <h3>Recent Activity</h3>
                {records.slice(0, 5).map(record => (
                  <div key={record.id} className="recent-item">
                    <span className="recent-icon">{getTypeIcon(record.type)}</span>
                    <div className="recent-content">
                      <span className="recent-title">{record.title}</span>
                      <span className="recent-date">{formatDate(record.date)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {selectedRecord && (
          <div className="record-detail-overlay" onClick={() => setSelectedRecord(null)}>
            <div className="record-detail-modal" onClick={(e) => e.stopPropagation()}>
              <div className="detail-header">
                <div className="detail-title">
                  <span className="detail-icon">{getTypeIcon(selectedRecord.type)}</span>
                  <h3>{selectedRecord.title}</h3>
                </div>
                <button onClick={() => setSelectedRecord(null)}>✕</button>
              </div>
              
              <div className="detail-content">
                <div className="detail-info">
                  <div className="info-row">
                    <label>Date:</label>
                    <span>{formatDate(selectedRecord.date)}</span>
                  </div>
                  <div className="info-row">
                    <label>Doctor:</label>
                    <span>{selectedRecord.doctor}</span>
                  </div>
                  <div className="info-row">
                    <label>Facility:</label>
                    <span>{selectedRecord.facility}</span>
                  </div>
                  <div className="info-row">
                    <label>Status:</label>
                    <span className={`status ${selectedRecord.status}`}>{selectedRecord.status}</span>
                  </div>
                </div>

                <div className="detail-description">
                  <label>Description:</label>
                  <p>{selectedRecord.description}</p>
                </div>

                {selectedRecord.vitals && (
                  <div className="detail-vitals">
                    <label>Vital Signs:</label>
                    <div className="vitals-grid">
                      {Object.entries(selectedRecord.vitals).map(([key, value]) => (
                        <div key={key} className="vital-item">
                          <span className="vital-label">{key.replace(/([A-Z])/g, ' $1').toLowerCase()}:</span>
                          <span className="vital-value">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedRecord.medications && (
                  <div className="detail-medications">
                    <label>Medications:</label>
                    <div className="medications-list">
                      {selectedRecord.medications.map((med, index) => (
                        <div key={index} className="medication-item">
                          <strong>{med.name}</strong> - {med.dosage}
                          <div className="med-details">
                            {med.frequency} • {med.duration}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedRecord.labResults && (
                  <div className="detail-lab-results">
                    <label>Lab Results:</label>
                    <div className="lab-results-table">
                      {selectedRecord.labResults.map((result, index) => (
                        <div key={index} className={`lab-result-row ${result.status}`}>
                          <span className="test-name">{result.test}</span>
                          <span className="test-value">{result.value} {result.unit}</span>
                          <span className="normal-range">Normal: {result.normal}</span>
                          <span className={`test-status ${result.status}`}>{result.status}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedRecord.documents && (
                  <div className="detail-documents">
                    <label>Documents:</label>
                    <div className="documents-list">
                      {selectedRecord.documents.map((doc, index) => (
                        <div key={index} className="document-item">
                          <span className="doc-icon">📄</span>
                          <span className="doc-name">{doc}</span>
                          <button className="doc-download">📥 Download</button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientHistory;