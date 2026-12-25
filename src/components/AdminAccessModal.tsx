import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Smartphone,
  X,
} from 'lucide-react';
import type { AdminAuthConfig } from '../types';
import { hashSimple } from '../utils/billingMath';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface AdminAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  auth: AdminAuthConfig;
  isAuthenticated: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onUpdateAuth: (next: AdminAuthConfig) => void;
  onOpenBillingApp: () => void;
}

export const AdminAccessModal: React.FC<AdminAccessModalProps> = ({
  isOpen,
  onClose,
  auth,
  isAuthenticated,
  onSignIn,
  onSignOut,
  onUpdateAuth,
  onOpenBillingApp,
}) => {
  const { isInstallable, isInstalled, isIOS, promptInstall } = usePWAInstall();

  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [recoveryPin, setRecoveryPin] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [downloadInitiated, setDownloadInitiated] = useState(false);
  const [showInstallHelp, setShowInstallHelp] = useState(false);

  if (!isOpen) return null;

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const cleanUser = username.trim().toLowerCase();
    if (!cleanUser || !password) {
      setError('Please enter both username and password.');
      return;
    }

    if (cleanUser !== auth.username.toLowerCase() || hashSimple(password) !== auth.passwordHash) {
      setError('Incorrect username or password. Use Forgot password? to reset.');
      return;
    }

    setPassword('');
    onSignIn();
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!recoveryPin.trim()) {
      setError('Please enter your owner recovery PIN.');
      return;
    }
    if (hashSimple(recoveryPin) !== auth.recoveryPinHash) {
      setError('Invalid recovery PIN.');
      return;
    }
    if (newPassword.length < 4) {
      setError('New password must be at least 4 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    onUpdateAuth({
      ...auth,
      passwordHash: hashSimple(newPassword),
    });
    setRecoveryPin('');
    setNewPassword('');
    setConfirmPassword('');
    setMode('login');
    setSuccessMsg('Password updated. Sign in with your new password.');
  };

  const handleDownloadBillingApp = async () => {
    setError('');
    if (isInstallable) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        setDownloadInitiated(true);
        return;
      }
    }

    if (isIOS) {
      setShowInstallHelp(true);
      setDownloadInitiated(true);
      return;
    }

    try {
      const appUrl = `${window.location.origin}/?app=billing`;
      const htmlLauncher = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="refresh" content="0;url=${appUrl}" />
  <title>Ice &amp; Hot Billing App</title>
  <style>
    body { font-family: system-ui, sans-serif; background:#F8F4EC; color:#1F1D1A; display:flex; align-items:center; justify-content:center; height:100vh; margin:0; text-align:center; }
    a { color:#FFFFFF; background:#0B2E8A; font-weight:700; text-decoration:none; padding:12px 24px; display:inline-block; margin-top:16px; }
  </style>
</head>
<body>
  <div>
    <h1>Ice &amp; Hot Billing App</h1>
    <p>Opening your offline-ready POS, analytics &amp; thermal billing counter…</p>
    <a href="${appUrl}">Open Billing App</a>
  </div>
</body>
</html>`;
      const blob = new Blob([htmlLauncher], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Ice-and-Hot-Billing-App.html';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // ignore fallback errors
    }
    setDownloadInitiated(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Owner Admin Access"
      className="fixed inset-0 z-50 bg-[#111210]/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-[#E5DDD0] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0B2E8A] text-white px-6 py-4 flex items-center justify-between border-b-2 border-[#C98E23]">
          <div>
            <p className="text-[11px] font-semibold tracking-wide text-[#F5D68B] uppercase">Owner Access</p>
            <h2 className="text-xl font-bold tracking-tight mt-0.5 text-white">
              {isAuthenticated ? 'Billing App' : mode === 'login' ? 'Admin Sign In' : 'Reset Password'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin panel"
            className="p-2 text-white hover:bg-white/15 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 sm:p-7">
          {isAuthenticated ? (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="w-11 h-11 bg-[#EEF2FB] border border-[#C6D3F0] text-[#0B2E8A] flex items-center justify-center">
                  <Download className="w-5 h-5" />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDownloadInitiated(false);
                    setShowInstallHelp(false);
                    onSignOut();
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C544B] hover:text-[#1F1D1A] cursor-pointer py-1"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </div>

              <div>
                <h3 className="text-2xl font-bold tracking-tight text-[#1F1D1A]">
                  Download Billing App
                </h3>
                <p className="text-sm text-[#5C544B] mt-1.5 leading-relaxed">
                  Install once on your counter laptop, tablet, or phone. Works completely offline
                  with 2-inch thermal printing, analytics, expenses, and website editing.
                </p>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleDownloadBillingApp}
                  className="w-full min-h-[46px] px-5 bg-[#C98E23] hover:bg-[#B27B1A] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {isInstalled || downloadInitiated ? (
                    <>
                      <Check className="w-4 h-4" />
                      Download Billing App Again
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      Download Billing App
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenBillingApp();
                  }}
                  className="w-full min-h-[46px] px-5 bg-[#0B2E8A] hover:bg-[#072063] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  Open Billing App
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {showInstallHelp && (
                <div className="p-3.5 bg-[#F8F4EC] border border-[#E5DDD0] text-xs text-[#1F1D1A] leading-relaxed">
                  <div className="flex items-center gap-1.5 font-semibold mb-1">
                    <Smartphone className="w-3.5 h-3.5 text-[#0B2E8A]" />
                    Install Offline App on iOS
                  </div>
                  Tap <strong>Share</strong> in Safari, then choose <strong>Add to Home Screen</strong>.
                </div>
              )}

              {downloadInitiated && !showInstallHelp && (
                <p className="text-xs text-[#0B2E8A] text-center font-semibold">
                  Offline launcher saved. Tap <strong>Open Billing App</strong> to start billing.
                </p>
              )}
            </div>
          ) : mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4" noValidate>
              {error && (
                <div
                  role="alert"
                  className="text-xs text-[#9E1B1F] bg-[#FDECEC] border border-[#E5B8B9] px-3.5 py-2.5 font-medium"
                >
                  {error}
                </div>
              )}
              {successMsg && (
                <div
                  role="status"
                  className="text-xs text-[#0B2E8A] bg-[#EEF2FB] border border-[#C6D3F0] px-3.5 py-2.5 font-medium"
                >
                  {successMsg}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="modal-admin-user" className="block text-xs font-semibold text-[#1F1D1A]">
                  Username
                </label>
                <input
                  id="modal-admin-user"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="owner"
                  className="w-full min-h-[44px] px-3.5 bg-[#F8F4EC] border border-[#D4CBB9] text-sm text-[#1F1D1A] focus:outline-none focus:border-[#0B2E8A] focus:bg-white transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="modal-admin-pass" className="block text-xs font-semibold text-[#1F1D1A]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setSuccessMsg('');
                      setMode('forgot');
                    }}
                    className="text-xs font-medium text-[#0B2E8A] hover:text-[#072063] underline underline-offset-2 cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="modal-admin-pass"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full min-h-[44px] pl-3.5 pr-11 bg-[#F8F4EC] border border-[#D4CBB9] text-sm text-[#1F1D1A] focus:outline-none focus:border-[#0B2E8A] focus:bg-white transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#5C544B] hover:text-[#1F1D1A] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[46px] bg-[#0B2E8A] hover:bg-[#072063] text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                Sign In to Billing App
              </button>

              <p className="text-[11px] text-[#5C544B] pt-1 text-center">
                Initial login: <span className="font-mono font-semibold text-[#1F1D1A]">owner</span> /{' '}
                <span className="font-mono font-semibold text-[#1F1D1A]">icehot2026</span>
              </p>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4" noValidate>
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#1F1D1A]">
                  <KeyRound className="w-3.5 h-3.5 text-[#0B2E8A]" />
                  Recover Owner Password
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setMode('login');
                  }}
                  className="text-[#5C544B] hover:text-[#1F1D1A] underline cursor-pointer"
                >
                  Back
                </button>
              </div>

              <p className="text-xs text-[#5C544B]">
                Hint: {auth.securityHint} (default PIN: <span className="font-mono font-semibold text-[#1F1D1A]">2026</span>)
              </p>

              {error && (
                <div
                  role="alert"
                  className="text-xs text-[#9E1B1F] bg-[#FDECEC] border border-[#E5B8B9] px-3.5 py-2.5 font-medium"
                >
                  {error}
                </div>
              )}

              <input
                type="password"
                aria-label="Recovery PIN"
                value={recoveryPin}
                onChange={(e) => setRecoveryPin(e.target.value)}
                placeholder="Recovery PIN"
                className="w-full min-h-[44px] px-3.5 bg-[#F8F4EC] border border-[#D4CBB9] text-sm focus:outline-none focus:border-[#0B2E8A]"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="password"
                  aria-label="New password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password"
                  className="w-full min-h-[44px] px-3.5 bg-[#F8F4EC] border border-[#D4CBB9] text-sm focus:outline-none focus:border-[#0B2E8A]"
                />
                <input
                  type="password"
                  aria-label="Confirm password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm"
                  className="w-full min-h-[44px] px-3.5 bg-[#F8F4EC] border border-[#D4CBB9] text-sm focus:outline-none focus:border-[#0B2E8A]"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[46px] bg-[#0B2E8A] hover:bg-[#072063] text-white font-semibold text-sm cursor-pointer transition-colors"
              >
                Update Password
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
