import SecuritySettings from '../SecuritySettings';
import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useRealTime } from '../../contexts/RealTimeContext';
import type { Post } from '../../types';
import PostCreator from '../shared/PostCreator';
import InventoryAlerts from '../shared/InventoryAlerts';
import QRCodeGenerator from '../shared/QRCodeGenerator';

import './PharmacyDashboard.css';

const PharmacyDashboard = () => {
  const { user, logout } = useAuth();
  const {
    events,
    isConnected,
    unreadCount,
    showPanel,
    togglePanel,
    clearAllEvents
  } = useRealTime();

  // Persist activeTab in localStorage to maintain state on refresh
  const [activeTab, setActiveTab] = useState(() => {
    const saved = localStorage.getItem('pharmacy_dashboard_tab');
    return saved || 'overview';
  });

  // Save activeTab to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('pharmacy_dashboard_tab', activeTab);
  }, [activeTab]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [showPostCreator, setShowPostCreator] = useState(false);
  const [showQRGenerator, setShowQRGenerator] = useState(false);
  const [walletBalance, setWalletBalance] = useState(1850);
  const [recentSales, setRecentSales] = useState<any[]>([
    { id: 1, customer: 'Rajesh Kumar', items: 'Paracetamol, Vitamin D', amount: 145, time: '1 hour ago', paymentMethod: 'HealthCoins' },
    { id: 2, customer: 'Priya Sharma', items: 'Blood Pressure Monitor', amount: 2500, time: '3 hours ago', paymentMethod: 'HealthCoins' },
    { id: 3, customer: 'Amit Singh', items: 'Insulin Pen', amount: 450, time: '5 hours ago', paymentMethod: 'HealthCoins' }
  ]);

  const handleCreatePost = (newPost: Omit<Post, 'id' | 'createdAt' | 'authorId' | 'authorName'>) => {
    const post: Post = {
      ...newPost,
      id: `post_${Date.now()}`,
      createdAt: new Date(),
      authorId: user!.id,
      authorName: user!.name,
      pharmacyId: user!.id
    };
    setPosts([post, ...posts]);
    setShowPostCreator(false);
  };

  const stats = {
    dailyOrders: 156,
    monthlyRevenue: 125000,
    totalMedicines: 2800,
    prescriptionsFilled: 89,
    labTestsCompleted: 45,
    customerFollowers: 850
  };

  const getTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <div className="overview-content">
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon">📦</div>
                <div className="stat-info">
                  <div className="stat-value">{stats.dailyOrders}</div>
                  <div className="stat-label">Today's Orders</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">💰</div>
                <div className="stat-info">
                  <div className="stat-value">₹{stats.monthlyRevenue.toLocaleString()}</div>
                  <div className="stat-label">Monthly Revenue</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">💊</div>
                <div className="stat-info">
                  <div className="stat-value">{stats.totalMedicines.toLocaleString()}</div>
                  <div className="stat-label">Total Medicines</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">📋</div>
                <div className="stat-info">
                  <div className="stat-value">{stats.prescriptionsFilled}</div>
                  <div className="stat-label">Prescriptions Filled</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">🧪</div>
                <div className="stat-info">
                  <div className="stat-value">{stats.labTestsCompleted}</div>
                  <div className="stat-label">Lab Tests Completed</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">❤️</div>
                <div className="stat-info">
                  <div className="stat-value">{stats.customerFollowers}</div>
                  <div className="stat-label">Customer Followers</div>
                </div>
              </div>
            </div>

            <div className="recent-orders">
              <h3>Recent Orders</h3>
              <div className="orders-list">
                <div className="order-item">
                  <div className="order-id">#ORD001</div>
                  <div className="customer-info">
                    <div className="customer-name">John Doe</div>
                    <div className="order-details">2 items • Prescription</div>
                  </div>
                  <div className="order-amount">₹450</div>
                  <div className="order-status">Ready</div>
                </div>
                <div className="order-item">
                  <div className="order-id">#ORD002</div>
                  <div className="customer-info">
                    <div className="customer-name">Sarah Johnson</div>
                    <div className="order-details">1 item • OTC</div>
                  </div>
                  <div className="order-amount">₹125</div>
                  <div className="order-status">Processing</div>
                </div>
                <div className="order-item">
                  <div className="order-id">#LAB003</div>
                  <div className="customer-info">
                    <div className="customer-name">Mike Wilson</div>
                    <div className="order-details">Blood Test Package</div>
                  </div>
                  <div className="order-amount">₹800</div>
                  <div className="order-status">Completed</div>
                </div>
              </div>
            </div>

            <div className="quick-actions">
              <h3>Quick Actions</h3>
              <div className="action-buttons">
                <button className="action-btn" onClick={() => setShowPostCreator(true)}>
                  📹 Share Medicine Info
                </button>
                <button className="action-btn">
                  📝 Health Awareness Post
                </button>
                <button className="action-btn">
                  ℹ️ Update Pharmacy Info
                </button>
                <button className="action-btn">
                  📊 View Sales Analytics
                </button>
              </div>
            </div>
          </div>
        );

      case 'posts':
        return (
          <div className="posts-content">
            <div className="posts-header">
              <h2>Content & Media Management</h2>
              <button
                className="create-post-btn"
                onClick={() => setShowPostCreator(true)}
              >
                ➕ Create Content
              </button>
            </div>

            <div className="content-types">
              <div className="content-type-card">
                <div className="content-icon">💊</div>
                <h4>Medicine Information</h4>
                <p>Share information about medicines, drug interactions, and proper usage</p>
                <button onClick={() => setShowPostCreator(true)}>Create Video</button>
              </div>
              <div className="content-type-card">
                <div className="content-icon">🧪</div>
                <h4>Lab Test Information</h4>
                <p>Educate about various lab tests, preparation, and understanding results</p>
                <button onClick={() => setShowPostCreator(true)}>Write Story</button>
              </div>
              <div className="content-type-card">
                <div className="content-icon">ℹ️</div>
                <h4>Pharmacy Services</h4>
                <p>Update pharmacy details, services offered, and operational information</p>
                <button onClick={() => setShowPostCreator(true)}>Update Info</button>
              </div>
            </div>

            <div className="posts-grid">
              {posts.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">💊</div>
                  <h3>No content yet</h3>
                  <p>Start sharing valuable pharmaceutical and health information</p>
                  <button
                    className="create-first-post-btn"
                    onClick={() => setShowPostCreator(true)}
                  >
                    Create Your First Post
                  </button>
                </div>
              ) : (
                posts.map(post => (
                  <div key={post.id} className="post-card">
                    <div className="post-header">
                      <span className={`post-type ${post.type}`}>{post.type}</span>
                      <span className={`post-status ${post.status}`}>{post.status}</span>
                    </div>
                    <div className="post-content">
                      <h4>{post.title}</h4>
                      <p>{post.description}</p>
                    </div>
                    <div className="post-stats">
                      <span>👁️ {post.likes}</span>
                      <span>💬 {post.comments}</span>
                      <span>↗️ {post.shares}</span>
                    </div>
                    <div className="post-actions">
                      <button className="edit-btn">✏️ Edit</button>
                      <button className="delete-btn">🗑️ Delete</button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        );

      default:
        if (activeTab === 'inventory') {
          return (
            <div className="inventory-content">
              <InventoryAlerts
                onAlertAction={(alertId, action) => {
                  // Handle alert actions here
                  console.log('Alert action:', alertId, action);
                }}
              />
            </div>
          );
        }

        if (activeTab === 'prescriptions') {
          return (
            <div className="prescriptions-content">
              <div className="page-header">
                <h2>Digital Prescriptions</h2>
                <div className="header-actions">
                  <button className="scan-prescription-btn">
                    📷 Scan Prescription
                  </button>
                  <button className="create-prescription-btn">
                    ➕ Create Prescription
                  </button>
                </div>
              </div>

              <div className="prescriptions-stats">
                <div className="filter-group">
                  <label>Category</label>
                  <select>
                    <option>All Categories</option>
                    <option>Tablets</option>
                    <option>Capsules</option>
                    <option>Syrups</option>
                    <option>Injections</option>
                    <option>Ointments</option>
                  </select>
                </div>
                <div className="filter-group">
                  <label>Stock Status</label>
                  <select>
                    <option>All Stock</option>
                    <option>In Stock</option>
                    <option>Low Stock</option>
                    <option>Out of Stock</option>
                  </select>
                </div>
                <div className="filter-group">
                  <label>Expiry Status</label>
                  <select>
                    <option>All Items</option>
                    <option>Expiring Soon</option>
                    <option>Expired</option>
                  </select>
                </div>
              </div>

              <div className="inventory-table">
                <div className="table-header">
                  <div className="table-actions">
                    <button className="bulk-action">Bulk Actions</button>
                    <button className="export-btn">📊 Export</button>
                  </div>
                </div>

                <div className="medicine-grid">
                  <div className="medicine-card">
                    <div className="medicine-image">💊</div>
                    <div className="medicine-info">
                      <div className="medicine-name">Paracetamol 500mg</div>
                      <div className="medicine-category">Tablets</div>
                      <div className="medicine-manufacturer">ABC Pharma</div>
                    </div>
                    <div className="medicine-stock">
                      <div className="stock-quantity">250 units</div>
                      <div className="stock-status in-stock">In Stock</div>
                    </div>
                    <div className="medicine-price">₹2.50/unit</div>
                    <div className="medicine-expiry">Exp: Dec 2025</div>
                    <div className="medicine-actions">
                      <button className="edit-btn">✏️</button>
                      <button className="delete-btn">🗑️</button>
                    </div>
                  </div>

                  <div className="medicine-card">
                    <div className="medicine-image">🧴</div>
                    <div className="medicine-info">
                      <div className="medicine-name">Amoxicillin 250mg</div>
                      <div className="medicine-category">Capsules</div>
                      <div className="medicine-manufacturer">XYZ Pharma</div>
                    </div>
                    <div className="medicine-stock">
                      <div className="stock-quantity">45 units</div>
                      <div className="stock-status low-stock">Low Stock</div>
                    </div>
                    <div className="medicine-price">₹8.75/unit</div>
                    <div className="medicine-expiry">Exp: Mar 2025</div>
                    <div className="medicine-actions">
                      <button className="edit-btn">✏️</button>
                      <button className="delete-btn">🗑️</button>
                    </div>
                  </div>

                  <div className="medicine-card">
                    <div className="medicine-image">🧴</div>
                    <div className="medicine-info">
                      <div className="medicine-name">Cough Syrup 100ml</div>
                      <div className="medicine-category">Syrups</div>
                      <div className="medicine-manufacturer">DEF Pharma</div>
                    </div>
                    <div className="medicine-stock">
                      <div className="stock-quantity">0 units</div>
                      <div className="stock-status out-stock">Out of Stock</div>
                    </div>
                    <div className="medicine-price">₹45.00/unit</div>
                    <div className="medicine-expiry">Exp: Jun 2025</div>
                    <div className="medicine-actions">
                      <button className="edit-btn">✏️</button>
                      <button className="delete-btn">🗑️</button>
                    </div>
                  </div>

                  <div className="medicine-card">
                    <div className="medicine-image">💉</div>
                    <div className="medicine-info">
                      <div className="medicine-name">Insulin Injection</div>
                      <div className="medicine-category">Injections</div>
                      <div className="medicine-manufacturer">GHI Pharma</div>
                    </div>
                    <div className="medicine-stock">
                      <div className="stock-quantity">15 units</div>
                      <div className="stock-status low-stock">Low Stock</div>
                    </div>
                    <div className="medicine-price">₹125.00/unit</div>
                    <div className="medicine-expiry">Exp: Jan 2025</div>
                    <div className="medicine-actions">
                      <button className="edit-btn">✏️</button>
                      <button className="delete-btn">🗑️</button>
                    </div>
                  </div>

                  <div className="medicine-card">
                    <div className="medicine-image">🧴</div>
                    <div className="medicine-info">
                      <div className="medicine-name">Antiseptic Cream</div>
                      <div className="medicine-category">Ointments</div>
                      <div className="medicine-manufacturer">JKL Pharma</div>
                    </div>
                    <div className="medicine-stock">
                      <div className="stock-quantity">88 units</div>
                      <div className="stock-status in-stock">In Stock</div>
                    </div>
                    <div className="medicine-price">₹35.50/unit</div>
                    <div className="medicine-expiry">Exp: Sep 2025</div>
                    <div className="medicine-actions">
                      <button className="edit-btn">✏️</button>
                      <button className="delete-btn">🗑️</button>
                    </div>
                  </div>

                  <div className="medicine-card">
                    <div className="medicine-image">💊</div>
                    <div className="medicine-info">
                      <div className="medicine-name">Vitamin D3 Tablets</div>
                      <div className="medicine-category">Tablets</div>
                      <div className="medicine-manufacturer">MNO Pharma</div>
                    </div>
                    <div className="medicine-stock">
                      <div className="stock-quantity">200 units</div>
                      <div className="stock-status in-stock">In Stock</div>
                    </div>
                    <div className="medicine-price">₹12.25/unit</div>
                    <div className="medicine-expiry">Exp: Nov 2025</div>
                    <div className="medicine-actions">
                      <button className="edit-btn">✏️</button>
                      <button className="delete-btn">🗑️</button>
                    </div>
                  </div>
                </div>

                <div className="table-pagination">
                  <div className="pagination-info">
                    Showing 1-6 of 2,800 medicines
                  </div>
                  <div className="pagination-controls">
                    <button className="prev-btn" disabled>← Previous</button>
                    <div className="page-numbers">
                      <button className="page-btn active">1</button>
                      <button className="page-btn">2</button>
                      <button className="page-btn">3</button>
                      <span>...</span>
                      <button className="page-btn">467</button>
                    </div>
                    <button className="next-btn">Next →</button>
                  </div>
                </div>
              </div>
            </div>
          );
        }
        if (activeTab === 'prescriptions') {
          return (
            <div className="prescriptions-content">
              <div className="page-header">
                <h2>Digital Prescriptions</h2>
                <div className="header-actions">
                  <button className="scan-prescription-btn">
                    📷 Scan Prescription
                  </button>
                  <div className="search-bar">
                    <input type="text" placeholder="Search prescriptions..." />
                    <button>🔍</button>
                  </div>
                </div>
              </div>

              <div className="prescription-stats">
                <div className="stat-card">
                  <div className="stat-icon">📋</div>
                  <div className="stat-info">
                    <div className="stat-value">{stats.prescriptionsFilled}</div>
                    <div className="stat-label">Prescriptions Filled Today</div>
                    <div className="stat-change positive">+12 vs yesterday</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">⏳</div>
                  <div className="stat-info">
                    <div className="stat-value">23</div>
                    <div className="stat-label">Pending Prescriptions</div>
                    <div className="stat-change neutral">Awaiting approval</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">✅</div>
                  <div className="stat-info">
                    <div className="stat-value">156</div>
                    <div className="stat-label">Completed Today</div>
                    <div className="stat-change positive">+8% vs yesterday</div>
                  </div>
                </div>
              </div>

              <div className="prescription-filters">
                <div className="filter-group">
                  <label>Status</label>
                  <select>
                    <option>All Status</option>
                    <option>Pending</option>
                    <option>Processing</option>
                    <option>Ready</option>
                    <option>Completed</option>
                  </select>
                </div>
                <div className="filter-group">
                  <label>Priority</label>
                  <select>
                    <option>All Priority</option>
                    <option>Urgent</option>
                    <option>Normal</option>
                    <option>Low</option>
                  </select>
                </div>
                <div className="filter-group">
                  <label>Doctor</label>
                  <select>
                    <option>All Doctors</option>
                    <option>Dr. Smith</option>
                    <option>Dr. Patel</option>
                    <option>Dr. Kumar</option>
                  </select>
                </div>
              </div>

              <div className="prescriptions-list">
                <div className="prescription-card">
                  <div className="prescription-header">
                    <div className="prescription-id">RX-001247</div>
                    <div className="prescription-status pending">Pending</div>
                  </div>
                  <div className="prescription-patient">
                    <div className="patient-name">Rajesh Kumar</div>
                    <div className="patient-contact">+91 9876543210</div>
                  </div>
                  <div className="prescription-doctor">
                    <div className="doctor-name">Dr. Smith</div>
                    <div className="doctor-hospital">City Hospital</div>
                  </div>
                  <div className="prescription-medicines">
                    <div className="medicine-item">
                      <span>Paracetamol 500mg</span>
                      <span>2x daily for 3 days</span>
                    </div>
                    <div className="medicine-item">
                      <span>Amoxicillin 250mg</span>
                      <span>3x daily for 7 days</span>
                    </div>
                  </div>
                  <div className="prescription-actions">
                    <button className="process-btn">⚙️ Process</button>
                    <button className="view-btn">👁️ View</button>
                    <button className="reject-btn">❌ Reject</button>
                  </div>
                </div>

                <div className="prescription-card">
                  <div className="prescription-header">
                    <div className="prescription-id">RX-001248</div>
                    <div className="prescription-status processing">Processing</div>
                  </div>
                  <div className="prescription-patient">
                    <div className="patient-name">Priya Sharma</div>
                    <div className="patient-contact">+91 9876543211</div>
                  </div>
                  <div className="prescription-doctor">
                    <div className="doctor-name">Dr. Patel</div>
                    <div className="doctor-hospital">Medical Center</div>
                  </div>
                  <div className="prescription-medicines">
                    <div className="medicine-item">
                      <span>Insulin Injection</span>
                      <span>Morning dose daily</span>
                    </div>
                  </div>
                  <div className="prescription-actions">
                    <button className="ready-btn">✓ Mark Ready</button>
                    <button className="view-btn">👁️ View</button>
                    <button className="pause-btn">⏸️ Pause</button>
                  </div>
                </div>
              </div>
            </div>
          );
        }

        if (activeTab === 'lab-tests') {
          return (
            <div className="lab-tests-content">
              <div className="page-header">
                <h2>Laboratory Tests</h2>
                <div className="header-actions">
                  <button className="add-test-btn">
                    + Add Test Package
                  </button>
                  <select className="test-category">
                    <option>All Categories</option>
                    <option>Blood Tests</option>
                    <option>Urine Tests</option>
                    <option>X-Ray</option>
                    <option>MRI/CT Scan</option>
                  </select>
                </div>
              </div>

              <div className="lab-stats">
                <div className="stat-card">
                  <div className="stat-icon">🧪</div>
                  <div className="stat-info">
                    <div className="stat-value">{stats.labTestsCompleted}</div>
                    <div className="stat-label">Tests Completed Today</div>
                    <div className="stat-change positive">+8 vs yesterday</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">⏰</div>
                  <div className="stat-info">
                    <div className="stat-value">15</div>
                    <div className="stat-label">Tests in Progress</div>
                    <div className="stat-change neutral">Currently processing</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">📈</div>
                  <div className="stat-info">
                    <div className="stat-value">98%</div>
                    <div className="stat-label">Accuracy Rate</div>
                    <div className="stat-change positive">Excellent</div>
                  </div>
                </div>
              </div>

              <div className="test-packages">
                <h3>Available Test Packages</h3>
                <div className="packages-grid">
                  <div className="test-package">
                    <div className="package-name">Complete Blood Count (CBC)</div>
                    <div className="package-price">₹500</div>
                    <div className="package-duration">2-4 hours</div>
                    <div className="package-tests">
                      <span>WBC Count</span>
                      <span>RBC Count</span>
                      <span>Platelet Count</span>
                      <span>Hemoglobin</span>
                    </div>
                    <button className="book-test-btn">Book Test</button>
                  </div>

                  <div className="test-package">
                    <div className="package-name">Lipid Profile</div>
                    <div className="package-price">₹800</div>
                    <div className="package-duration">4-6 hours</div>
                    <div className="package-tests">
                      <span>Total Cholesterol</span>
                      <span>HDL Cholesterol</span>
                      <span>LDL Cholesterol</span>
                      <span>Triglycerides</span>
                    </div>
                    <button className="book-test-btn">Book Test</button>
                  </div>

                  <div className="test-package">
                    <div className="package-name">Liver Function Test</div>
                    <div className="package-price">₹600</div>
                    <div className="package-duration">3-5 hours</div>
                    <div className="package-tests">
                      <span>SGPT/ALT</span>
                      <span>SGOT/AST</span>
                      <span>Bilirubin</span>
                      <span>Albumin</span>
                    </div>
                    <button className="book-test-btn">Book Test</button>
                  </div>
                </div>
              </div>

              <div className="recent-tests">
                <h3>Recent Test Results</h3>
                <div className="test-results">
                  <div className="test-result">
                    <div className="test-patient">Rajesh Kumar</div>
                    <div className="test-name">CBC</div>
                    <div className="test-date">Dec 29, 2025</div>
                    <div className="test-status completed">Completed</div>
                    <button className="view-report-btn">📄 View Report</button>
                  </div>
                  <div className="test-result">
                    <div className="test-patient">Priya Sharma</div>
                    <div className="test-name">Lipid Profile</div>
                    <div className="test-date">Dec 28, 2025</div>
                    <div className="test-status pending">Processing</div>
                    <button className="update-status-btn">⚙️ Update</button>
                  </div>
                </div>
              </div>
            </div>
          );
        }

        if (activeTab === 'customers') {
          return (
            <div className="customers-content">
              <div className="page-header">
                <h2>Customer Management</h2>
                <div className="header-actions">
                  <button className="add-customer-btn">
                    + Add Customer
                  </button>
                  <div className="search-bar">
                    <input type="text" placeholder="Search customers..." />
                    <button>🔍</button>
                  </div>
                </div>
              </div>

              <div className="customer-stats">
                <div className="stat-card">
                  <div className="stat-icon">👥</div>
                  <div className="stat-info">
                    <div className="stat-value">{stats.customerFollowers}</div>
                    <div className="stat-label">Total Customers</div>
                    <div className="stat-change positive">+25 this month</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">❤️</div>
                  <div className="stat-info">
                    <div className="stat-value">156</div>
                    <div className="stat-label">Regular Customers</div>
                    <div className="stat-change positive">18% loyalty rate</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">💳</div>
                  <div className="stat-info">
                    <div className="stat-value">₹45K</div>
                    <div className="stat-label">Average Spending</div>
                    <div className="stat-change positive">+12% vs last month</div>
                  </div>
                </div>
              </div>

              <div className="customers-list">
                <div className="customer-card">
                  <div className="customer-avatar">👨</div>
                  <div className="customer-info">
                    <div className="customer-name">Rajesh Kumar</div>
                    <div className="customer-contact">+91 9876543210</div>
                    <div className="customer-email">rajesh@email.com</div>
                    <div className="customer-address">123 Main St, City</div>
                  </div>
                  <div className="customer-stats">
                    <div className="total-orders">28 orders</div>
                    <div className="total-spent">₹12,450</div>
                    <div className="last-visit">2 days ago</div>
                    <div className="customer-type regular">Regular</div>
                  </div>
                  <div className="customer-actions">
                    <button className="view-history-btn">📈 History</button>
                    <button className="send-offer-btn">🎁 Send Offer</button>
                  </div>
                </div>

                <div className="customer-card">
                  <div className="customer-avatar">👩</div>
                  <div className="customer-info">
                    <div className="customer-name">Priya Sharma</div>
                    <div className="customer-contact">+91 9876543211</div>
                    <div className="customer-email">priya@email.com</div>
                    <div className="customer-address">456 Health Ave, City</div>
                  </div>
                  <div className="customer-stats">
                    <div className="total-orders">45 orders</div>
                    <div className="total-spent">₹18,900</div>
                    <div className="last-visit">1 week ago</div>
                    <div className="customer-type vip">VIP</div>
                  </div>
                  <div className="customer-actions">
                    <button className="view-history-btn">📈 History</button>
                    <button className="send-offer-btn">🎁 Send Offer</button>
                  </div>
                </div>
              </div>
            </div>
          );
        }

        if (activeTab === 'analytics') {
          return (
            <div className="analytics-content">
              <div className="page-header">
                <h2>Pharmacy Analytics</h2>
                <div className="analytics-filters">
                  <select>
                    <option>Last 7 days</option>
                    <option>Last 30 days</option>
                    <option>Last 3 months</option>
                  </select>
                </div>
              </div>

              <div className="analytics-grid">
                <div className="chart-card">
                  <h3>Sales Trends</h3>
                  <div className="chart-placeholder">
                    <div className="chart-bar" style={{ height: '60%' }}></div>
                    <div className="chart-bar" style={{ height: '80%' }}></div>
                    <div className="chart-bar" style={{ height: '45%' }}></div>
                    <div className="chart-bar" style={{ height: '90%' }}></div>
                    <div className="chart-bar" style={{ height: '70%' }}></div>
                    <div className="chart-bar" style={{ height: '85%' }}></div>
                    <div className="chart-bar" style={{ height: '95%' }}></div>
                  </div>
                </div>

                <div className="chart-card">
                  <h3>Top Selling Medicines</h3>
                  <div className="top-medicines">
                    <div className="medicine-rank">
                      <span className="rank">1</span>
                      <span className="name">Paracetamol 500mg</span>
                      <span className="sales">450 units</span>
                    </div>
                    <div className="medicine-rank">
                      <span className="rank">2</span>
                      <span className="name">Amoxicillin 250mg</span>
                      <span className="sales">320 units</span>
                    </div>
                    <div className="medicine-rank">
                      <span className="rank">3</span>
                      <span className="name">Vitamin D3</span>
                      <span className="sales">280 units</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        }

        if (activeTab === 'settings') {
          return (
            <div className="settings-content">
              <div className="page-header">
                <h2>Pharmacy Settings</h2>
              </div>

              <div className="settings-grid">
                <div className="settings-card">
                  <h3>Pharmacy Information</h3>
                  <form className="settings-form">
                    <div className="form-group">
                      <label>Pharmacy Name</label>
                      <input type="text" defaultValue={user?.name || 'Pharmacy Name'} />
                    </div>
                    <div className="form-group">
                      <label>License Number</label>
                      <input type="text" defaultValue="PH001247" />
                    </div>
                    <div className="form-group">
                      <label>Address</label>
                      <textarea rows={3} defaultValue="123 Medical Street, Healthcare City, State 12345"></textarea>
                    </div>
                    <button type="submit" className="save-btn">Save Changes</button>
                  </form>
                </div>

                <div className="settings-card">
                  <h3>Operating Hours</h3>
                  <form className="operating-hours">
                    <div className="day-schedule">
                      <label>Monday - Friday</label>
                      <div className="time-inputs">
                        <input type="time" defaultValue="09:00" />
                        <span>to</span>
                        <input type="time" defaultValue="21:00" />
                      </div>
                    </div>
                    <div className="day-schedule">
                      <label>Saturday</label>
                      <div className="time-inputs">
                        <input type="time" defaultValue="09:00" />
                        <span>to</span>
                        <input type="time" defaultValue="18:00" />
                      </div>
                    </div>
                    <div className="day-schedule">
                      <label>Sunday</label>
                      <div className="time-inputs">
                        <input type="time" defaultValue="10:00" />
                        <span>to</span>
                        <input type="time" defaultValue="17:00" />
                      </div>
                    </div>
                    <button type="submit" className="save-btn">Update Hours</button>
                  </form>
                </div>
              </div>
            </div>
          );
        }
    }
  };

  return (
    <div className="pharmacy-dashboard">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="pharmacy-info">
            <div className="pharmacy-avatar">
              {user?.profileImage ? (
                <img src={getImageUrl(user.profileImage)} alt={user.name} />
              ) : (
                <div className="avatar-placeholder">
                  {user?.role === 'pharmacy' ? '💊' : '🧪'}
                </div>
              )}
            </div>
            <div className="pharmacy-details">
              <h2>{user?.name}</h2>
              <p>{user?.role === 'pharmacy' ? 'Pharmacy' : 'Pathology & Lab'} Dashboard</p>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {[
            { id: 'overview', label: 'Overview', icon: '📊' },
            { id: 'posts', label: 'Content & Media', icon: '📹' },
            { id: 'inventory', label: user?.role === 'pharmacy' ? 'Inventory' : 'Test Catalog', icon: '📦' },
            { id: 'prescriptions', label: user?.role === 'pharmacy' ? 'Prescriptions' : 'Test Orders', icon: '📋' },
            { id: 'lab-tests', label: user?.role === 'pharmacy' ? 'Lab Tests' : 'Results', icon: '🧪' },
            { id: 'customers', label: 'Customers', icon: '👥' },
            { id: 'analytics', label: 'Analytics', icon: '📈' },
            { id: 'payments', label: 'Payments & Sales', icon: '💰' },

            { id: 'profile', label: 'Pharmacy Profile', icon: '👤' },
            { id: 'settings', label: 'Settings', icon: '⚙️' }
          ].map(tab => (
            <button
              key={tab.id}
              className={`nav-item ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="nav-icon">{tab.icon}</span>
              <span className="nav-label">{tab.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button onClick={logout} className="logout-btn">
            <span className="nav-icon">🚪</span>
            <span className="nav-label">Logout</span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        {/* Real-time Indicator */}
        <div
          className={`realtime-indicator ${isConnected ? 'connected' : 'disconnected'}`}
          onClick={togglePanel}
        >
          <div className="status-dot"></div>
          <span>Live Updates</span>
          {unreadCount > 0 && <div className="unread-badge">{unreadCount}</div>}
        </div>

        {getTabContent()}

        {activeTab === 'wallet' && (
          <div className="wallet-content">
            <div className="wallet-header">
              <h2>💰 HealthCoins Wallet</h2>
              <div className="wallet-balance">
                <span className="balance-amount">🪙 {pharmacyWallet.balance}</span>
                <span className="balance-label">HealthCoins</span>
              </div>
            </div>

            <div className="wallet-grid">
              {/* Wallet Overview */}
              <div className="wallet-card">
                <div className="card-header">
                  <h3>💳 Wallet Overview</h3>
                </div>
                <div className="wallet-stats">
                  <div className="stat-item">
                    <div className="stat-icon">💰</div>
                    <div className="stat-details">
                      <div className="stat-number">{pharmacyWallet.balance}</div>
                      <div className="stat-label">Total Balance</div>
                    </div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-icon">📈</div>
                    <div className="stat-details">
                      <div className="stat-number">₹{pharmacyWallet.balance * 0.75}</div>
                      <div className="stat-label">INR Value</div>
                    </div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-icon">📊</div>
                    <div className="stat-details">
                      <div className="stat-number">{pharmacyWallet.recentTransactions.length}</div>
                      <div className="stat-label">Transactions</div>
                    </div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-icon">⭐</div>
                    <div className="stat-details">
                      <div className="stat-number">Bronze</div>
                      <div className="stat-label">Tier Status</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Transaction History */}
              <div className="wallet-card full-width">
                <div className="card-header">
                  <h3>📋 Transaction History</h3>
                  <div className="transaction-filters">
                    <button className="filter-btn active">All</button>
                    <button className="filter-btn">Received</button>
                    <button className="filter-btn">Earned</button>
                  </div>
                </div>
                <div className="transactions-list">
                  {pharmacyWallet.recentTransactions.map(transaction => (
                    <div key={transaction.id} className="transaction-item">
                      <div className="transaction-icon">
                        {transaction.type === 'received' ? '⬇️' :
                          transaction.type === 'earned' ? '💰' : '⬆️'}
                      </div>
                      <div className="transaction-details">
                        <div className="transaction-desc">{transaction.description}</div>
                        <div className="transaction-time">
                          {transaction.timestamp.toLocaleDateString()} • {transaction.timestamp.toLocaleTimeString()}
                        </div>
                      </div>
                      <div className="transaction-amount">
                        <span className={`amount ${transaction.type}`}>
                          {transaction.type === 'received' || transaction.type === 'earned' ? '+' : '-'}
                          🪙 {transaction.amount}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Actions */}
              <div className="wallet-card">
                <div className="card-header">
                  <h3>⚡ Quick Actions</h3>
                </div>
                <div className="quick-actions">
                  <button className="action-btn" onClick={() => setShowQRGenerator(true)}>
                    <span className="action-icon">🎫</span>
                    <span className="action-text">Generate QR</span>
                  </button>
                  <button className="action-btn">
                    <span className="action-icon">💸</span>
                    <span className="action-text">Send Rupees</span>
                  </button>
                  <button className="action-btn">
                    <span className="action-icon">📨</span>
                    <span className="action-text">Request Payment</span>
                  </button>
                  <button className="action-btn">
                    <span className="action-icon">🔄</span>
                    <span className="action-text">Exchange</span>
                  </button>
                </div>
              </div>

              {/* Earnings Summary */}
              <div className="wallet-card">
                <div className="card-header">
                  <h3>📈 Earnings Summary</h3>
                </div>
                <div className="earnings-summary">
                  <div className="earning-period">
                    <span className="period-label">Today</span>
                    <span className="period-amount">🪙 320</span>
                  </div>
                  <div className="earning-period">
                    <span className="period-label">This Week</span>
                    <span className="period-amount">🪙 1,850</span>
                  </div>
                  <div className="earning-period">
                    <span className="period-label">This Month</span>
                    <span className="period-amount">🪙 7,200</span>
                  </div>
                  <div className="earning-period">
                    <span className="period-label">All Time</span>
                    <span className="period-amount">🪙 38,900</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}



        {activeTab === 'profile' && (
          <div className="profile-content">
            <div className="profile-header">
              <h2>🏪 Pharmacy Profile</h2>
              <button className="edit-profile-btn">✏️ Edit Profile</button>
            </div>

            <div className="profile-grid">
              {/* Pharmacy Information */}
              <div className="profile-card">
                <div className="card-header">
                  <h3>🏪 Pharmacy Information</h3>
                </div>
                <div className="pharmacy-avatar">
                  <div className="avatar-image">🏪</div>
                  <button className="change-photo-btn">📷 Change Photo</button>
                </div>
                <div className="profile-info">
                  <div className="info-row">
                    <span className="label">Pharmacy Name:</span>
                    <span className="value">HealthCare Plus Pharmacy</span>
                  </div>
                  <div className="info-row">
                    <span className="label">License Number:</span>
                    <span className="value">MH-PHARM-67890</span>
                  </div>
                  <div className="info-row">
                    <span className="label">Owner:</span>
                    <span className="value">{user?.name || 'Pharmacist Kumar'}</span>
                  </div>
                  <div className="info-row">
                    <span className="label">Registration Year:</span>
                    <span className="value">2015</span>
                  </div>
                  <div className="info-row">
                    <span className="label">GST Number:</span>
                    <span className="value">27ABCDE1234F1Z5</span>
                  </div>
                </div>
              </div>

              {/* Contact Information */}
              <div className="profile-card">
                <div className="card-header">
                  <h3>📞 Contact Information</h3>
                </div>
                <div className="profile-info">
                  <div className="info-row">
                    <span className="label">Email:</span>
                    <span className="value">{user?.email || 'pharmacy@motherterecca.com'}</span>
                  </div>
                  <div className="info-row">
                    <span className="label">Phone:</span>
                    <span className="value">+91 87654 32109</span>
                  </div>
                  <div className="info-row">
                    <span className="label">Store Address:</span>
                    <span className="value">789 Medicine Street, Health Plaza</span>
                  </div>
                  <div className="info-row">
                    <span className="label">City:</span>
                    <span className="value">Mumbai</span>
                  </div>
                  <div className="info-row">
                    <span className="label">Pincode:</span>
                    <span className="value">400001</span>
                  </div>
                </div>
              </div>

              {/* Business Stats */}
              <div className="profile-card">
                <div className="card-header">
                  <h3>📊 Business Statistics</h3>
                </div>
                <div className="profile-stats">
                  <div className="stat-item">
                    <div className="stat-icon">🛒</div>
                    <div className="stat-details">
                      <div className="stat-number">2,850</div>
                      <div className="stat-label">Orders Fulfilled</div>
                    </div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-icon">💊</div>
                    <div className="stat-details">
                      <div className="stat-number">1,200+</div>
                      <div className="stat-label">Medicines</div>
                    </div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-icon">⭐</div>
                    <div className="stat-details">
                      <div className="stat-number">4.8</div>
                      <div className="stat-label">Rating</div>
                    </div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-icon">👥</div>
                    <div className="stat-details">
                      <div className="stat-number">850</div>
                      <div className="stat-label">Customers</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Store Hours */}
              <div className="profile-card">
                <div className="card-header">
                  <h3>🕐 Store Hours</h3>
                </div>
                <div className="schedule-info">
                  <div className="schedule-row">
                    <span className="day">Monday - Saturday</span>
                    <span className="time">8:00 AM - 10:00 PM</span>
                  </div>
                  <div className="schedule-row">
                    <span className="day">Sunday</span>
                    <span className="time">9:00 AM - 8:00 PM</span>
                  </div>
                  <div className="schedule-row emergency">
                    <span className="day">Emergency</span>
                    <span className="time">24/7 Available</span>
                  </div>
                  <div className="schedule-row">
                    <span className="day">Home Delivery</span>
                    <span className="time">9:00 AM - 9:00 PM</span>
                  </div>
                </div>
              </div>

              {/* Services & Specialties */}
              <div className="profile-card full-width">
                <div className="card-header">
                  <h3>💊 Services & Specialties</h3>
                </div>
                <div className="specialties-grid">
                  <div className="specialty-item">
                    <span className="specialty-icon">💊</span>
                    <span className="specialty-name">Prescription Medicines</span>
                  </div>
                  <div className="specialty-item">
                    <span className="specialty-icon">🩹</span>
                    <span className="specialty-name">OTC Medicines</span>
                  </div>
                  <div className="specialty-item">
                    <span className="specialty-icon">🏠</span>
                    <span className="specialty-name">Home Delivery</span>
                  </div>
                  <div className="specialty-item">
                    <span className="specialty-icon">💉</span>
                    <span className="specialty-name">Injections</span>
                  </div>
                  <div className="specialty-item">
                    <span className="specialty-icon">🧴</span>
                    <span className="specialty-name">Health Supplements</span>
                  </div>
                  <div className="specialty-item">
                    <span className="specialty-icon">🩺</span>
                    <span className="specialty-name">Medical Equipment</span>
                  </div>
                  <div className="specialty-item">
                    <span className="specialty-icon">👶</span>
                    <span className="specialty-name">Baby Care</span>
                  </div>
                  <div className="specialty-item">
                    <span className="specialty-icon">💄</span>
                    <span className="specialty-name">Personal Care</span>
                  </div>
                </div>
              </div>

              {/* Certifications */}
              <div className="profile-card">
                <div className="card-header">
                  <h3>📜 Certifications & Licenses</h3>
                </div>
                <div className="certifications-list">
                  <div className="cert-item">
                    <span className="cert-icon">✅</span>
                    <div className="cert-details">
                      <div className="cert-name">Drug License</div>
                      <div className="cert-validity">Valid till: Dec 2025</div>
                    </div>
                  </div>
                  <div className="cert-item">
                    <span className="cert-icon">✅</span>
                    <div className="cert-details">
                      <div className="cert-name">GST Registration</div>
                      <div className="cert-validity">Active</div>
                    </div>
                  </div>
                  <div className="cert-item">
                    <span className="cert-icon">✅</span>
                    <div className="cert-details">
                      <div className="cert-name">FSSAI License</div>
                      <div className="cert-validity">Valid till: Mar 2026</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Real-time Events Panel */}
      {showPanel && (
        <div className="realtime-panel-overlay" onClick={togglePanel}>
          <div className="realtime-panel" onClick={(e) => e.stopPropagation()}>
            <div className="panel-header">
              <h3>Live Updates</h3>
              <div className="panel-actions">
                <button className="clear-btn" onClick={clearAllEvents}>
                  Clear All
                </button>
                <button className="cancel-btn" onClick={togglePanel}>
                  ✕
                </button>
              </div>
            </div>
            <div className="panel-content">
              {events.length === 0 ? (
                <div className="no-events">
                  <div className="no-events-icon">📭</div>
                  <p>No recent events</p>
                  <small>Live updates will appear here</small>
                </div>
              ) : (
                <div className="events-list">
                  {events.map((event) => (
                    <div
                      key={event.id}
                      className={`event-item ${event.read ? '' : 'unread'} priority-${event.priority}`}
                    >
                      <div className="event-icon">
                        {event.type === 'appointment' && '📅'}
                        {event.type === 'emergency' && '🚨'}
                        {event.type === 'prescription' && '💊'}
                        {event.type === 'lab_result' && '🔬'}
                        {event.type === 'message' && '💬'}
                      </div>
                      <div className="event-content">
                        <div className="event-title">{event.title}</div>
                        <div className="event-message">{event.message}</div>
                        <div className="event-time">
                          {new Date(event.timestamp).toLocaleTimeString()}
                        </div>
                      </div>
                      <div className={`priority-indicator priority-${event.priority}`}></div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showPostCreator && (
        <PostCreator
          onClose={() => setShowPostCreator(false)}
          onSubmit={handleCreatePost}
          userRole="pharmacy"
        />
      )}

      {/* QR Code Generator Modal */}
      {showQRGenerator && (
        <QRCodeGenerator
          onClose={() => setShowQRGenerator(false)}
          userName={user?.name}
          onSuccess={(data) => {
            console.log('✅ QR Generated:', data);
            // Optionally refresh wallet data here
          }}
        />
      )}
    </div>
  );
};

export default PharmacyDashboard;