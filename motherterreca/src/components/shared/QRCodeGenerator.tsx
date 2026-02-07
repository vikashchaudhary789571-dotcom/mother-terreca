import { useState } from 'react';
import { userWalletAPI } from '../../utils/api';
import './QRCodeGenerator.css';

interface QRCodeGeneratorProps {
  onClose: () => void;
  onSuccess?: (qrData: any) => void;
  userName?: string;
}

const QRCodeGenerator = ({ onClose, onSuccess, userName }: QRCodeGeneratorProps) => {
  const [formData, setFormData] = useState({
    amount: '',
    purpose: '',
    expiryHours: '',
    maxUsage: ''
  });
  const [loading, setLoading] = useState(false);
  const [qrData, setQrData] = useState<any>(null);
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation - amount is optional (can be empty for dynamic)
    if (formData.amount && parseInt(formData.amount) < 1) {
      setError('Amount must be at least 1 rupee');
      return;
    }
    
    try {
      setLoading(true);
      setError('');

      // Prepare payload - send null for optional fields if empty (backend expects null, not undefined)
      const payload: any = {
        amount: formData.amount ? parseInt(formData.amount) : null,
        purpose: formData.purpose?.trim() || 'Payment',
        expiryHours: formData.expiryHours ? parseInt(formData.expiryHours) : null,
        maxUsage: formData.maxUsage ? parseInt(formData.maxUsage) : null
      };

      console.log('🔄 Generating QR Code with payload:', payload);

      const response = await userWalletAPI.generateQR(payload);
      
      console.log('✅ Full API Response:', response);
      console.log('✅ Response Data:', response.data);

      if (response.data.success) {
        console.log('✅ QR Data received:', response.data.data);
        setQrData(response.data.data);
        onSuccess?.(response.data.data);
      } else {
        const errorMsg = response.data.message || 'Failed to generate QR code';
        console.error('❌ API returned error:', errorMsg);
        setError(errorMsg);
      }
    } catch (err: any) {
      console.error('❌ Error generating QR:', err);
      console.error('❌ Error response:', err.response);
      console.error('❌ Error data:', err.response?.data);
      
      const errorMsg = err.response?.data?.message || err.message || 'Failed to generate QR code';
      setError(errorMsg);
      
      // Log detailed error for debugging
      if (err.response?.status === 401) {
        setError('Authentication failed. Please login again.');
      } else if (err.response?.status === 500) {
        setError('Server error. Please try again or contact support.');
      } else if (err.response?.status === 404) {
        setError('API endpoint not found. Please check backend configuration.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!qrData?.qrCodeImage) return;

    // Create download link
    const link = document.createElement('a');
    link.href = qrData.qrCodeImage;
    link.download = `QR_${qrData.paymentRequest.requestId}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    if (!qrData?.qrCodeImage) return;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Payment QR Code</title>
            <style>
              body {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                padding: 40px;
                font-family: Arial, sans-serif;
              }
              img {
                max-width: 400px;
                margin: 20px 0;
              }
              .info {
                text-align: center;
                margin: 20px 0;
              }
              .info h2 {
                margin: 10px 0;
              }
              @media print {
                body { padding: 20px; }
              }
            </style>
          </head>
          <body>
            <img src="${qrData.qrCodeImage}" alt="Payment QR Code" />
            <div class="info">
              <h1 style="margin: 10px 0; font-size: 2rem; color: #0f172a;">Mother Teressa</h1>
              <h2 style="margin: 10px 0; font-size: 1.5rem; color: #0f172a;">${userName || qrData.paymentRequest.receiverName}</h2>
              <p>${qrData.paymentRequest.purpose}</p>
              ${qrData.paymentRequest.amount !== 'Dynamic' ? `<h3>Amount: ${qrData.paymentRequest.amount} Rupees</h3>` : '<h3>Scan to Pay</h3>'}
            </div>
            <div class="info">
              <p>Request ID: ${qrData.paymentRequest.requestId}</p>
              <p>${qrData.paymentRequest.expiresAt === 'Never Expires' ? 'Valid Forever' : `Valid Until: ${new Date(qrData.paymentRequest.expiresAt).toLocaleString()}`}</p>
            </div>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    }
  };

  const handleReset = () => {
    setQrData(null);
    setFormData({
      amount: '',
      purpose: '',
      expiryHours: '',
      maxUsage: ''
    });
    setError('');
  };

  return (
    <div className="qr-generator-overlay">
      <div className="qr-generator-modal">
        <div className="qr-generator-header">
          <h2>🎫 Generate Payment QR Code</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        {!qrData ? (
          <form onSubmit={handleGenerate} className="qr-generator-form">
            <div className="form-group">
              <label>Purpose / Description *</label>
              <textarea
                name="purpose"
                value={formData.purpose}
                onChange={handleChange}
                placeholder="e.g., Consultation Fee, Lab Test, Emergency Treatment, General Payment"
                rows={2}
                maxLength={200}
                required
              />
              <small className="form-hint">
                Describe what this payment is for
              </small>
            </div>

            <div className="form-group">
              <label>Amount (Optional)</label>
              <input
                type="number"
                name="amount"
                value={formData.amount}
                onChange={handleChange}
                placeholder="Leave empty - patient will enter amount"
                min="1"
              />
              <small className="form-hint">
                {formData.amount ? `Fixed: ${formData.amount} rupees` : '💡 Recommended: Let patient enter amount'}
              </small>
            </div>

            {error && (
              <div className="error-message">
                ⚠️ {error}
              </div>
            )}

            <div className="form-actions">
              <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? '⏳ Generating...' : '✨ Generate QR Code'}
              </button>
            </div>
          </form>
        ) : (
          <div className="qr-result">
            <div className="qr-display">
              <img src={qrData.qrCodeImage} alt="Payment QR Code" className="qr-image" />
              <div style={{ textAlign: 'center', marginTop: '1rem' }}>
                <div style={{ fontSize: '1.25rem', fontWeight: '700', color: '#0f172a', marginBottom: '0.5rem' }}>
                  Mother Teressa
                </div>
                <div style={{ fontSize: '1rem', fontWeight: '600', color: '#0f172a' }}>
                  {userName || 'Provider'}
                </div>
              </div>
            </div>

            <div className="qr-info">
              <h3>✅ QR Code Generated Successfully!</h3>
              
              <div className="info-grid">
                <div className="info-item">
                  <span className="info-label">Request ID:</span>
                  <span className="info-value">{qrData.paymentRequest.requestId}</span>
                </div>
                
                <div className="info-item">
                  <span className="info-label">Amount:</span>
                  <span className="info-value amount">
                    {qrData.paymentRequest.amount === 'Dynamic' ? 
                      '💰 Dynamic (Patient enters)' : 
                      `🪙 ${qrData.paymentRequest.amount} Rupees`
                    }
                  </span>
                </div>

                <div className="info-item">
                  <span className="info-label">Purpose:</span>
                  <span className="info-value">{qrData.paymentRequest.purpose}</span>
                </div>

                <div className="info-item">
                  <span className="info-label">Validity:</span>
                  <span className="info-value">
                    {qrData.paymentRequest.expiresAt === 'Never Expires' ? 
                      '♾️ Never Expires' : 
                      `⏰ Until ${new Date(qrData.paymentRequest.expiresAt).toLocaleString()}`
                    }
                  </span>
                </div>

                <div className="info-item">
                  <span className="info-label">Max Uses:</span>
                  <span className="info-value">
                    {qrData.paymentRequest.maxUsage === 'Unlimited' ? 
                      '♾️ Unlimited' : 
                      `🎯 ${qrData.paymentRequest.maxUsage} time(s)`
                    }
                  </span>
                </div>
              </div>

              <div className="instructions">
                <h4>📱 How to Use:</h4>
                <ol>
                  <li>Display this QR code to patients</li>
                  <li>Patient scans with mobile app</li>
                  <li>Payment transfers instantly to your wallet</li>
                  <li>Track payments in "Received Payments" section</li>
                </ol>
              </div>
            </div>

            <div className="qr-actions">
              <button className="btn-action" onClick={handleDownload}>
                💾 Download QR
              </button>
              <button className="btn-action" onClick={handlePrint}>
                🖨️ Print QR
              </button>
              <button className="btn-action" onClick={handleReset}>
                ➕ Generate New
              </button>
              <button className="btn-primary" onClick={onClose}>
                ✅ Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default QRCodeGenerator;
