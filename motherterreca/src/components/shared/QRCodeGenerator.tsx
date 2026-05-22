import { useCallback, useEffect, useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { FaCheckCircle, FaDownload, FaGooglePlay, FaPrint, FaSyncAlt, FaUserCircle, FaUsers } from 'react-icons/fa';
import { MdCurrencyRupee, MdHealthAndSafety, MdSecurity, MdVolunteerActivism } from 'react-icons/md';
import { userWalletAPI } from '../../utils/api';
import './QRCodeGenerator.css';

interface QRCodeGeneratorProps {
  onClose: () => void;
  onSuccess?: (qrData: GeneratedQRData) => void;
  userName?: string;
}

interface PaymentRequestInfo {
  requestId: string;
  amount: string | number;
  purpose: string;
  expiresAt: string;
  maxUsage: string | number;
  receiverName?: string;
}

interface GeneratedQRData {
  qrCodeImage: string;
  paymentRequest: PaymentRequestInfo;
}

interface GenerateQRPayload {
  amount: number | null;
  purpose: string;
  expiryHours: number | null;
  maxUsage: number | null;
}

interface ApiError {
  code?: string;
  response?: {
    status?: number;
    data?: {
      message?: string;
    };
  };
  message?: string;
}

const QRCodeGenerator = ({ onClose, onSuccess, userName }: QRCodeGeneratorProps) => {
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [qrData, setQrData] = useState<GeneratedQRData | null>(null);
  const [error, setError] = useState('');
  const posterRef = useRef<HTMLDivElement | null>(null);

  // Capture latest onSuccess without it being a useEffect dependency.
  const onSuccessRef = useRef(onSuccess);
  useEffect(() => { onSuccessRef.current = onSuccess; });

  const userNameRef = useRef(userName);
  useEffect(() => { userNameRef.current = userName; });

  const generateQR = useCallback(async () => {
    const abortController = new AbortController();
    const abortTimer = window.setTimeout(() => {
      abortController.abort();
    }, 16000);

    try {
      setLoading(true);
      setError('');
      setQrData(null);

      const name = userNameRef.current;
      const payload: GenerateQRPayload = {
        amount: null,
        purpose: name?.trim() ? `${name.trim()} Payment` : 'General Payment',
        expiryHours: null,
        maxUsage: null
      };

      const response = await userWalletAPI.generateQR(payload, {
        timeout: 15000,
        signal: abortController.signal
      });

      if (response.data.success) {
        setQrData(response.data.data);
        onSuccessRef.current?.(response.data.data);
      } else {
        setError(response.data.message || 'Failed to generate QR code');
      }
    } catch (err: unknown) {
      const apiError = err as ApiError;
      const isTimeout =
        apiError.code === 'ECONNABORTED' ||
        /timeout|aborted|abort/i.test(apiError.message || '');

      if (apiError.response?.status === 401) {
        setError('Authentication failed. Please login again.');
      } else if (apiError.response?.status === 500) {
        setError('Server error. Please try again or contact support.');
      } else if (apiError.response?.status === 404) {
        setError('API endpoint not found. Please check backend configuration.');
      } else if (isTimeout) {
        setError('QR generation timed out. Please check your connection and try again.');
      } else {
        setError(apiError.response?.data?.message || apiError.message || 'Failed to generate QR code');
      }
    } finally {
      window.clearTimeout(abortTimer);
      setLoading(false);
    }
  }, []); // ← empty deps: stable reference, never re-triggers useEffect

  // Run ONCE on mount only.
  useEffect(() => {
    generateQR();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDownload = async () => {
    if (!qrData?.qrCodeImage || !posterRef.current || downloading) return;

    try {
      setDownloading(true);

      const posterCanvas = await html2canvas(posterRef.current, {
        backgroundColor: '#ffffff',
        scale: Math.min(3, window.devicePixelRatio || 2),
        useCORS: true,
        logging: false,
        ignoreElements: (element) => element.classList.contains('qrp-actions')
      });

      // Fixed export size: 5in x 7in (portrait) at 300 DPI.
      const targetDpi = 300;
      const finalWidth = 5 * targetDpi;
      const finalHeight = 7 * targetDpi;
      const borderSize = 36;

      const finalCanvas = document.createElement('canvas');
      finalCanvas.width = finalWidth;
      finalCanvas.height = finalHeight;

      const ctx = finalCanvas.getContext('2d');
      if (!ctx) {
        throw new Error('Unable to create canvas context');
      }

      // White background and centered poster within 5x7 frame.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, finalCanvas.width, finalCanvas.height);

      const maxDrawWidth = finalCanvas.width - borderSize * 2;
      const maxDrawHeight = finalCanvas.height - borderSize * 2;
      const scale = Math.min(maxDrawWidth / posterCanvas.width, maxDrawHeight / posterCanvas.height);

      const drawWidth = Math.round(posterCanvas.width * scale);
      const drawHeight = Math.round(posterCanvas.height * scale);
      const drawX = Math.round((finalCanvas.width - drawWidth) / 2);
      const drawY = Math.round((finalCanvas.height - drawHeight) / 2);

      ctx.drawImage(posterCanvas, drawX, drawY, drawWidth, drawHeight);

      const link = document.createElement('a');
      link.href = finalCanvas.toDataURL('image/png');
      link.download = `QR_Poster_${qrData.paymentRequest.requestId}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      // Fallback to QR image-only download when poster capture fails.
      const link = document.createElement('a');
      link.href = qrData.qrCodeImage;
      link.download = `QR_${qrData.paymentRequest.requestId}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    if (!qrData?.qrCodeImage) return;
    const providerName = userName || qrData.paymentRequest.receiverName || 'Provider';
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      const logoUrl = `${window.location.origin}/logo.png`;
      printWindow.document.write(`
        <!DOCTYPE html><html><head><title>NOVAMAX QR</title>
        <meta charset="utf-8">
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700;900&display=swap');
          *{margin:0;padding:0;box-sizing:border-box;}
          body{background:#f0f0f0;display:flex;align-items:center;justify-content:center;min-height:100vh;font-family:Poppins,Arial,sans-serif;}
          .poster{width:420px;border-radius:20px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,0.4);}
          .ph{background:linear-gradient(135deg,#080c18 0%,#0d1526 100%);padding:18px 20px 14px;display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #c9a84c;}
          .ph-left .title{font-size:22px;font-weight:900;background:linear-gradient(135deg,#f5d47f,#c9a84c);-webkit-background-clip:text;-webkit-text-fill-color:transparent;letter-spacing:1px;}
          .ph-left .sub{font-size:11px;font-weight:600;color:#a0aec0;letter-spacing:2px;margin-top:2px;}
          .ph-left .found{display:inline-block;margin-top:5px;padding:3px 10px;border:1.5px solid #c9a84c;color:#c9a84c;font-size:10px;font-weight:700;letter-spacing:2px;border-radius:3px;}
          .ph-logo{width:60px;height:60px;border-radius:50%;border:2px solid #c9a84c;background:#111827;display:flex;align-items:center;justify-content:center;overflow:hidden;box-shadow:0 0 16px rgba(201,168,76,0.35);}
          .ph-logo img{width:86%;height:86%;object-fit:cover;border-radius:50%;background:#070b16;padding:0;display:block;}
          .pb{background:radial-gradient(circle at 6% 52%, rgba(41, 121, 255, 0.35), transparent 36%),radial-gradient(circle at 94% 55%, rgba(41, 121, 255, 0.35), transparent 36%),linear-gradient(180deg,#f8fbff 0%,#ffffff 50%,#f5f9ff 100%);padding:16px 18px 12px;position:relative;overflow:hidden;}
          .ecg{position:absolute;bottom:0;left:0;right:0;opacity:0.25;}
          .scan-row{display:flex;align-items:center;justify-content:center;gap:12px;margin-bottom:14px;position:relative;z-index:1;}
          .coin{width:50px;height:50px;border-radius:50%;background:linear-gradient(145deg,#f5d47f,#c9a84c,#a07830);display:flex;align-items:center;justify-content:center;font-size:22px;box-shadow:0 4px 12px rgba(180,140,50,0.5);flex-shrink:0;}
          .instr{text-align:center;}
          .instr .s1{font-size:14px;font-weight:900;color:#0b1220;letter-spacing:1px;}
          .instr .s2{background:linear-gradient(135deg,#1d4ed8,#3b82f6);padding:4px 14px;border-radius:4px;font-size:11px;font-weight:700;color:#fff;letter-spacing:1px;margin:5px 0;display:inline-block;}
          .instr .s3{font-size:14px;font-weight:900;color:#0b1220;letter-spacing:1px;}
          .qr-box{background:#fff;border:4px solid #111827;outline:2px solid #f5d47f;border-radius:16px;padding:12px;margin:0 auto 0;width:220px;height:220px;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 24px rgba(0,0,0,0.28);position:relative;z-index:1;}
          .qr-box img{width:190px;height:190px;display:block;}
          .provider{background:linear-gradient(135deg,#c9a84c,#f5d47f,#c9a84c);border:1.5px solid #111827;border-radius:999px;padding:6px 14px;text-align:center;margin:10px auto 0;max-width:260px;font-size:12px;font-weight:800;color:#1a0a00;}
          .upi{background:linear-gradient(135deg,#c9a84c,#f5d47f,#c9a84c);border-radius:0 0 12px 12px;border:2px solid #111827;border-top:none;padding:8px 14px;text-align:center;margin:0 auto 10px;width:220px;position:relative;z-index:1;font-size:13px;font-weight:900;color:#1a0a00;}
          .divider{background:#fff;padding:8px;text-align:center;color:#0f172a;font-size:11px;font-weight:700;letter-spacing:0.3px;border-top:1px solid #dbeafe;border-bottom:1px solid #dbeafe;}
          .pf{background:#080c18;padding:10px 10px 12px;}
          .tagline{background:linear-gradient(135deg,#c9a84c,#f5d47f);border-radius:8px;padding:8px 14px;text-align:center;margin-bottom:10px;}
          .tagline span{font-size:13px;font-weight:700;color:#1a0a00;}
          .feats{display:flex;justify-content:space-around;}
          .feats span{font-size:9px;color:#4ade80;font-weight:600;}
          @media print{body{background:#fff;}}
        </style></head><body>
        <div class="poster">
          <div class="ph">
            <div class="ph-left">
              <div class="title">NOVAMAX DIGITAL</div>
              <div class="sub">HELP FOR HUMANS</div>
              <div class="found">FOUNDATION</div>
            </div>
            <div class="ph-logo"><img src="${logoUrl}" alt="NOVAMAX logo"/></div>
          </div>
          <div class="pb">
            <svg class="ecg" viewBox="0 0 420 50" preserveAspectRatio="none" height="50">
              <polyline points="0,25 80,25 100,8 120,42 140,25 200,25 215,5 230,45 245,25 420,25" fill="none" stroke="#60a5fa" stroke-width="2"/>
            </svg>
            <div class="scan-row">
              <div class="coin">₹</div>
              <div class="instr"><div class="s1">SCAN KARE</div><div class="s2">NOVAMAX APP / UPI SE</div><div class="s3">PAYMENT KARE</div></div>
              <div class="coin">👨‍👩‍👧</div>
            </div>
            <div class="qr-box"><img src="${qrData.qrCodeImage}" alt="QR"/></div>
            <div class="provider">👤 ${providerName}</div>
          </div>
          <div class="divider">— Accepted by Digital UPI Wallets —</div>
          <div class="pf">
            <div class="tagline"><span>आपके परिवार की हेल्थ का सच्चा साथी</span></div>
            <div class="feats"><span>✅ Safe &amp; Secure Payment</span><span>✅ NGO Support Initiative</span><span>✅ Health &amp; Wellness Mission</span></div>
          </div>
        </div>
        <script>window.onload=function(){window.print();}</` + `
        </body></html>`);
      printWindow.document.close();
    }
  };

  const handleReset = () => {
    generateQR();
  };

  const providerName = userName || qrData?.paymentRequest.receiverName || 'Provider';

  return (
    <div className="qr-generator-overlay">
      <div className={`qr-generator-modal${qrData ? ' qr-modal-poster' : ''}`}>

        {/* ── Loading / Error state ── */}
        {!qrData && (
          <>
            <div className="qr-generator-header">
              <h2>Generate Payment QR</h2>
              <button className="qr-hdr-close" onClick={onClose}>✕</button>
            </div>
            <div className="qr-generator-auto">
              {loading && (
                <div className="qr-auto-state">
                  <div className="qr-loader" />
                  <h3>Generating your QR code...</h3>
                  <p>Please wait. Your payment QR is being prepared.</p>
                </div>
              )}
              {!loading && error && (
                <div className="qr-auto-state">
                  <div className="error-message">⚠️ {error}</div>
                  <div className="form-actions">
                    <button type="button" className="btn-secondary" onClick={onClose}>Close</button>
                    <button type="button" className="btn-primary" onClick={generateQR}>Retry</button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* ── Branded QR Poster ── */}
        {qrData && (
          <>
            {/* Floating close */}
            <button className="qr-poster-close" onClick={onClose} aria-label="Close">✕</button>

            {/* ===== POSTER CARD ===== */}
            <div ref={posterRef} className="qr-poster">

              {/* Header – dark brand strip */}
              <div className="qrp-header">
                <div className="qrp-brand">
                  <div className="qrp-brand-title">NOVAMAX DIGITAL</div>
                  <div className="qrp-brand-sub">HELP FOR HUMANS</div>
                  <div className="qrp-foundation-badge">FOUNDATION</div>
                </div>
                <div className="qrp-logo-ring">
                  <img src="/logo.png" alt="NOVAMAX logo" className="qrp-logo-image" />
                </div>
              </div>

              {/* Body – blue medical background */}
              <div className="qrp-body">
                {/* ECG line decoration */}
                <svg className="qrp-ecg" viewBox="0 0 420 36" preserveAspectRatio="none" aria-hidden="true">
                  <polyline
                    points="0,18 70,18 90,5 110,31 130,18 200,18 216,3 232,33 248,18 420,18"
                    fill="none" stroke="rgba(96,165,250,0.45)" strokeWidth="2"
                  />
                </svg>

                {/* Background cross icons */}
                <div className="qrp-crosses" aria-hidden="true">
                  {['12% 20%','82% 15%','8% 65%','88% 70%','50% 7%'].map((pos, i) => (
                    <span key={i} className="qrp-cross" style={{ left: pos.split(' ')[0], top: pos.split(' ')[1] }}>+</span>
                  ))}
                </div>

                {/* Scan instruction row */}
                <div className="qrp-scan-row">
                  <div className="qrp-coin qrp-coin-left">
                    <MdCurrencyRupee className="qrp-coin-icon" />
                  </div>
                  <div className="qrp-instr">
                    <div className="qrp-scan-title">SCAN KARE</div>
                    <div className="qrp-scan-banner">NOVAMAX APP / UPI SE</div>
                    <div className="qrp-scan-sub">PAYMENT KARE</div>
                  </div>
                  <div className="qrp-coin qrp-coin-right">
                    <FaUsers className="qrp-coin-icon" />
                  </div>
                </div>

                {/* QR Code box */}
                <div className="qrp-qr-box">
                  <img src={qrData.qrCodeImage} alt="Payment QR Code" className="qrp-qr-img" />
                </div>

                <div className="qrp-provider-name">
                  <FaUserCircle className="qrp-provider-icon" aria-hidden="true" />
                  <span>{providerName}</span>
                </div>
              </div>

              {/* Divider */}
              <div className="qrp-divider">— Accepted by Digital UPI Wallets —</div>

              {/* Footer */}
              <div className="qrp-footer">
                <div className="qrp-tagline">आपके परिवार की हेल्थ का सच्चा साथी</div>
                <div className="qrp-playstore">
                  <span className="qrp-play-icon" aria-hidden="true"><FaGooglePlay /></span>
                  <span>प्ले स्टोर से डाउनलोड करें · NOVAMAX APP</span>
                </div>
                <div className="qrp-features">
                  <span className="qrp-feature-item">
                    <MdSecurity className="qrp-feature-icon qrp-security" />
                    <span>Safe &amp; Secure Payment</span>
                  </span>
                  <span className="qrp-feature-item">
                    <MdVolunteerActivism className="qrp-feature-icon qrp-ngo" />
                    <span>NGO Support Initiative</span>
                  </span>
                  <span className="qrp-feature-item">
                    <MdHealthAndSafety className="qrp-feature-icon qrp-health" />
                    <span>Health &amp; Wellness Mission</span>
                  </span>
                </div>
              </div>

                {/* Action buttons – inside poster card so they never overflow outside */}
                <div className="qrp-actions">
                  <button onClick={handleDownload} disabled={downloading}>
                    <span className="qrp-action-content">
                      <FaDownload className="qrp-btn-icon" />
                      <span>{downloading ? 'Preparing...' : 'Download'}</span>
                    </span>
                  </button>
                  <button onClick={handlePrint}>
                    <span className="qrp-action-content">
                      <FaPrint className="qrp-btn-icon" />
                      <span>Print</span>
                    </span>
                  </button>
                  <button onClick={handleReset}>
                    <span className="qrp-action-content">
                      <FaSyncAlt className="qrp-btn-icon" />
                      <span>New QR</span>
                    </span>
                  </button>
                  <button className="qrp-act-done" onClick={onClose}>
                    <span className="qrp-action-content">
                      <FaCheckCircle className="qrp-btn-icon" />
                      <span>Done</span>
                    </span>
                  </button>
                </div>
              </div>
              {/* ===== END POSTER ===== */}
          </>
        )}

      </div>
    </div>
  );
};

export default QRCodeGenerator;
