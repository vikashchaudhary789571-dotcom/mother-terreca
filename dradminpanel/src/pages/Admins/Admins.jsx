import { useEffect, useState } from 'react';
import { FiShield, FiMail, FiPhone, FiEdit, FiTrash2, FiUserPlus } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const Admins = () => {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Fetch admins would go here
    setAdmins([]);
  }, []);

  return (
    <div className="container-fluid p-2 animate-fadeIn">
      {/* Page Header */}
      <div className="card border-0 rounded-3 shadow-lg mb-2 text-white" style={{ background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' }}>
        <div className="card-body p-2">
          <div className="d-flex justify-content-between align-items-center">
            <div>
              <h2 className="fw-bold mb-1 d-flex align-items-center gap-2" style={{ fontSize: '1.25rem' }}>
                <FiShield size={24} />
                Admin Management
              </h2>
              <p className="mb-0 opacity-75" style={{ fontSize: '0.75rem' }}>Manage admin users and permissions</p>
            </div>
            <button className="btn btn-light btn-sm d-flex align-items-center gap-1 shadow hover-lift px-2">
              <FiUserPlus size={14} />
              <span className="fw-semibold" style={{ fontSize: '0.75rem' }}>Add Admin</span>
            </button>
          </div>
        </div>
      </div>

      {/* Admins Grid */}
      <div className="row g-2">
        {loading ? (
          <div className="col-12 text-center py-3">
            <div className="spinner-border spinner-border-sm text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="text-muted mt-2" style={{ fontSize: '0.75rem' }}>Loading admins...</p>
          </div>
        ) : admins.length === 0 ? (
          <div className="col-12">
            <div className="card border-0 shadow rounded-3 text-center py-3">
              <div className="card-body p-2">
                <FiShield size={48} className="text-muted mb-2" />
                <h6 className="text-muted" style={{ fontSize: '0.9rem' }}>No admins found</h6>
                <p className="text-muted mb-0" style={{ fontSize: '0.7rem' }}>Add your first admin to get started</p>
              </div>
            </div>
          </div>
        ) : (
          admins.map((admin) => (
            <div key={admin._id} className="col-12 col-md-6 col-lg-4">
              <div className="card border-0 shadow hover-lift h-100 rounded-3">
                <div className="card-body p-2">
                  <div className="d-flex align-items-center gap-2 mb-2">
                    <div
                      className="d-flex align-items-center justify-content-center rounded-circle text-white fw-bold shadow"
                      style={{
                        width: '40px',
                        height: '40px',
                        background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                        fontSize: '1rem'
                      }}
                    >
                      {admin.name?.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-fill">
                      <h6 className="fw-bold mb-0" style={{ fontSize: '0.85rem' }}>{admin.name}</h6>
                      <span className="badge bg-light text-dark border px-2 py-1" style={{ fontSize: '0.65rem' }}>
                        {admin.role || 'Admin'}
                      </span>
                    </div>
                  </div>

                  <div className="d-flex flex-column gap-1 mb-2">
                    <div className="d-flex align-items-center gap-1 text-muted" style={{ fontSize: '0.7rem' }}>
                      <FiMail size={12} />
                      <span>{admin.email}</span>
                    </div>
                    <div className="d-flex align-items-center gap-1 text-muted" style={{ fontSize: '0.7rem' }}>
                      <FiPhone size={12} />
                      <span>{admin.phone || 'N/A'}</span>
                    </div>
                  </div>

                  <div className="d-flex gap-1 pt-2 border-top">
                    <button className="btn btn-sm btn-outline-primary flex-fill rounded-3 px-1" style={{ fontSize: '0.7rem' }}>
                      <FiEdit size={12} className="me-1" />
                      Edit
                    </button>
                    <button className="btn btn-sm btn-outline-danger rounded-3 px-1" style={{ fontSize: '0.7rem' }}>
                      <FiTrash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Admins;
