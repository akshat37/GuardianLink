import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ConfirmationResult } from 'firebase/auth';
import { Shield } from 'lucide-react';
import toast from 'react-hot-toast';
import { setupRecaptcha, sendPhoneOtp, confirmOtp } from '../lib/firebase';
import { authApi } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import { Button } from '../components/ui/Button';

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 30;

export default function Login() {
  const navigate = useNavigate();
  const { setAuth, isAuthenticated } = useAuthStore();

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [resendCountdown, setResendCountdown] = useState(0);

  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const recaptchaContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isAuthenticated) navigate('/dashboard');
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (resendCountdown <= 0) return;
    const timer = setInterval(() => setResendCountdown((c) => c - 1), 1000);
    return () => clearInterval(timer);
  }, [resendCountdown]);

  const validatePhone = (value: string): boolean => /^[6-9]\d{9}$/.test(value);

  const handleSendOtp = async () => {
    setError('');
    if (!validatePhone(phone)) {
      setError('Enter a valid 10-digit Indian mobile number');
      return;
    }
    setLoading(true);
    try {
      setupRecaptcha('recaptcha-container');
      const result = await sendPhoneOtp(`+91${phone}`);
      setConfirmationResult(result);
      setStep('otp');
      setResendCountdown(RESEND_COOLDOWN);
      toast.success('OTP sent!');
      setTimeout(() => otpInputRefs.current[0]?.focus(), 100);
    } catch {
      setError('Something went wrong. Check your connection.');
    
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d?$/.test(value)) return;
    const next = [...otp];
    next[index] = value;
    setOtp(next);
    if (value && index < OTP_LENGTH - 1) {
      otpInputRefs.current[index + 1]?.focus();
    }
    if (next.every(Boolean) && next.join('').length === OTP_LENGTH) {
      void handleVerifyOtp(next.join(''));
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = async (code?: string) => {
    const otpCode = code ?? otp.join('');
    if (otpCode.length < OTP_LENGTH) return;
    if (!confirmationResult) return;

    setLoading(true);
    setError('');
    try {
      const idToken = await confirmOtp(confirmationResult, otpCode);
      const resp = await authApi.verifyOtp(`+91${phone}`, idToken, 'firebase');
      const { access_token, user } = resp.data;
      setAuth(user, access_token, user.id);
      navigate('/dashboard');
    } catch {
      setError('Incorrect code. Please try again.');
      setOtp(Array(OTP_LENGTH).fill(''));
      otpInputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <div id="recaptcha-container" ref={recaptchaContainerRef} />
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-lg">
        <div className="mb-8 flex flex-col items-center gap-2">
          <Shield size={40} className="text-danger" />
          <h1 className="text-2xl font-bold text-gray-900">GuardianLink</h1>
          <p className="text-sm text-gray-500">Family Safety Dashboard</p>
        </div>

        {step === 'phone' ? (
          <div className="space-y-4">
            <label className="block text-sm font-medium text-gray-700">
              Mobile Number
            </label>
            <div className="flex overflow-hidden rounded-lg border border-gray-300 focus-within:ring-2 focus-within:ring-danger">
              <span className="flex items-center bg-gray-100 px-3 text-sm text-gray-500">+91</span>
              <input
                type="tel"
                inputMode="numeric"
                pattern="[6-9][0-9]{9}"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                onKeyDown={(e) => e.key === 'Enter' && void handleSendOtp()}
                placeholder="9876543210"
                className="flex-1 py-2.5 px-3 text-sm outline-none"
                autoFocus
              />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button
              variant="primary"
              className="w-full"
              loading={loading}
              onClick={() => void handleSendOtp()}
            >
              Send OTP
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Enter the 6-digit code sent to <strong>+91{phone}</strong>
            </p>
            <div className="flex justify-center gap-2">
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => { otpInputRefs.current[i] = el; }}
                  type="tel"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(i, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(i, e)}
                  className="h-12 w-10 rounded-lg border border-gray-300 text-center text-lg font-semibold focus:border-danger focus:outline-none focus:ring-2 focus:ring-danger"
                />
              ))}
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button
              variant="primary"
              className="w-full"
              loading={loading}
              onClick={() => void handleVerifyOtp()}
            >
              Verify OTP
            </Button>
            <div className="text-center text-sm text-gray-500">
              {resendCountdown > 0 ? (
                <span>Resend in {resendCountdown}s</span>
              ) : (
                <button
                  className="text-danger hover:underline"
                  onClick={() => void handleSendOtp()}
                >
                  Didn't receive? Resend
                </button>
              )}
            </div>
            <button
              className="w-full text-sm text-gray-400 hover:text-gray-600"
              onClick={() => { setStep('phone'); setError(''); setOtp(Array(OTP_LENGTH).fill('')); }}
            >
              ← Change number
            </button>
          </div>
        )}
      </div>
    </div>
  );
}