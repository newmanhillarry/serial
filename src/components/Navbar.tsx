import React, { useState, useEffect } from 'react';
import { User, ViewState } from '../types';
import { BarChart3, User as UserIcon, LogOut, Shield, Users, Home, FileText, Clock, Download, Loader2, Database, Coins } from 'lucide-react';
import { ZipExporter } from '../services/zipExporter';
import { StorageService } from '../services/storage';

interface NavbarProps {
  currentUser: User | null;
  currentView: ViewState;
  onNavigate: (view: ViewState) => void;
  onLogout: () => void;
  onOpenFlaskSetup?: () => void;
  onShowFlash?: (msg: string, type: 'success' | 'danger' | 'warning' | 'info') => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  currentView,
  onNavigate,
  onLogout,
  onOpenFlaskSetup,
  onShowFlash,
}) => {
  const [serverTime, setServerTime] = useState<string>('');
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [showPrompt, setShowPrompt] = useState<boolean>(false);
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [passwordError, setPasswordError] = useState<string>('');

  const handleDownloadClick = () => {
    if (!currentUser || currentUser.username !== 'admin') {
      if (onShowFlash) {
        onShowFlash("Security Access Denied: Only the system default Superadmin 'admin' is authorized to download project source files.", "danger");
      }
      return;
    }
    setPasswordInput('');
    setPasswordError('');
    setShowPrompt(true);
  };

  const handleConfirmDownload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput !== 'admin123') {
      setPasswordError('Invalid authorization credentials. Download blocked.');
      if (onShowFlash) {
        onShowFlash("Security Violation: Incorrect download password. Action blocked.", "danger");
      }
      return;
    }

    setShowPrompt(false);
    setIsDownloading(true);
    if (onShowFlash) {
      onShowFlash("Security Authenticated! Preparing secure source code ZIP...", "success");
    }
    const success = await ZipExporter.downloadProjectZip();
    setIsDownloading(false);
    if (success && onShowFlash) {
      onShowFlash("Source code bundle downloaded successfully.", "success");
    }
  };

  useEffect(() => {
    const updateClock = () => {
      // Simulate CAT offset (UTC+2) or current local time
      const now = new Date();
      const hours = now.getHours().toString().padStart(2, '0');
      const minutes = now.getMinutes().toString().padStart(2, '0');
      const seconds = now.getSeconds().toString().padStart(2, '0');
      setServerTime(`${hours}:${minutes}:${seconds}`);
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <nav className="bg-[#1a252f] text-white px-6 py-3.5 shadow-lg sticky top-0 z-40 flex flex-wrap justify-between items-center transition-all print:hidden">
      {/* Brand Logo */}
      <button
        onClick={() => currentUser && onNavigate('dashboard')}
        className="flex items-center gap-2.5 text-lg font-extrabold tracking-wider text-white hover:opacity-90 transition-opacity focus:outline-none"
      >
        <BarChart3 className="w-6 h-6 text-[#3498db]" />
        <span>
          SERIAL<span className="text-[#3498db]">TRACKER</span>
        </span>
      </button>

      {/* Right Side Controls */}
      <div className="flex items-center gap-3 sm:gap-4 mt-2 sm:mt-0 flex-wrap justify-end">
        {/* Download Integrated React + Flask ZIP Button */}
        <button
          onClick={handleDownloadClick}
          disabled={isDownloading}
          className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:from-emerald-700 active:to-teal-700 disabled:opacity-60 text-white px-3 py-1.5 rounded-lg font-bold text-xs shadow-md hover:shadow-lg transition-all flex items-center gap-1.5 cursor-pointer border border-emerald-400/30"
          title="Download the fully integrated React + Python Flask source code"
        >
          {isDownloading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
          ) : (
            <Download className="w-3.5 h-3.5 text-emerald-200" />
          )}
          <span>Download Project ZIP</span>
        </button>

        {currentUser ? (
          <>
            {/* Live Time Pill */}
            <div className="hidden lg:flex items-center gap-1.5 text-xs text-slate-300 bg-slate-800/80 px-3 py-1 rounded-full border border-slate-700 font-mono">
              <Clock className="w-3.5 h-3.5 text-[#3498db] animate-pulse" />
              <span>CAT Time: <strong>{serverTime}</strong></span>
            </div>

            {/* The Identity Pill */}
            <div className="bg-white/10 px-4 py-1.5 rounded-full border border-white/20 flex items-center gap-2.5 text-sm shadow-inner">
              <span className="font-medium text-[#ecf0f1] flex items-center gap-1.5">
                <UserIcon className="w-4 h-4 text-slate-300" />
                {currentUser.username}
              </span>
              <span
                className={`text-[11px] font-black px-2.5 py-0.5 rounded uppercase tracking-wider ${
                  currentUser.role === 'SUPERADMIN'
                    ? 'bg-[#f1c40f] text-[#1a252f] shadow-sm'
                    : 'bg-[#3498db] text-white shadow-sm'
                }`}
              >
                {currentUser.role}
              </span>
            </div>

            {/* Navigation Actions */}
            <div className="flex items-center gap-4 text-sm font-semibold">
              <button
                onClick={() => onNavigate('dashboard')}
                className={`flex items-center gap-1.5 transition-colors pb-0.5 ${
                  currentView === 'dashboard'
                    ? 'text-[#3498db] border-b-2 border-[#3498db]'
                    : 'text-[#bdc3c7] hover:text-[#3498db]'
                }`}
              >
                <Home className="w-4 h-4" />
                <span className="hidden sm:inline">Home</span>
              </button>

              <button
                onClick={() => onNavigate('records')}
                className={`flex items-center gap-1.5 transition-colors pb-0.5 ${
                  currentView === 'records'
                    ? 'text-[#3498db] border-b-2 border-[#3498db]'
                    : 'text-[#bdc3c7] hover:text-[#3498db]'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span className="hidden sm:inline">Records</span>
              </button>

              <button
                onClick={() => onNavigate('cash_balancing')}
                className={`flex items-center gap-1.5 transition-colors pb-0.5 ${
                  currentView === 'cash_balancing'
                    ? 'text-[#3498db] border-b-2 border-[#3498db]'
                    : 'text-[#bdc3c7] hover:text-[#3498db]'
                }`}
              >
                <Coins className="w-4 h-4" />
                <span className="hidden sm:inline">Cash Balancing</span>
              </button>

              {currentUser.role === 'SUPERADMIN' && (
                <button
                  onClick={() => onNavigate('users')}
                  className={`flex items-center gap-1.5 transition-colors pb-0.5 ${
                    currentView === 'users'
                      ? 'text-[#3498db] border-b-2 border-[#3498db]'
                      : 'text-[#bdc3c7] hover:text-[#3498db]'
                  }`}
                >
                  <Users className="w-4 h-4 text-amber-400" />
                  <span className="hidden sm:inline text-amber-300">Manage Users</span>
                </button>
              )}

              {/* Polished Logout Button matching their CSS */}
              <button
                onClick={onLogout}
                className="bg-[#e74c3c] hover:bg-[#ff5e4d] active:bg-[#c0392b] text-white px-3.5 py-1.5 rounded-md font-semibold text-xs tracking-wide border border-white/10 shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-1.5 cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0"
                title="Sign Out of SerialTracker"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400 font-medium">Enterprise Security Mode</span>
            <button
              onClick={() => onNavigate('dashboard')}
              className="bg-[#3498db] hover:bg-[#2980b9] text-white px-4 py-1.5 rounded-md font-bold text-sm shadow-md transition-all flex items-center gap-1.5"
            >
              <Shield className="w-4 h-4" />
              Sign In
            </button>
          </div>
        )}
      </div>

      {showPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-6 text-slate-800 animate-scaleIn">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3 mb-4">
              <div className="p-2.5 bg-rose-50 rounded-lg text-rose-600">
                <Shield className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <h3 className="font-black text-slate-900 text-sm tracking-wide uppercase">Superadmin Verification Required</h3>
                <p className="text-[10px] text-rose-500 font-bold uppercase tracking-wider">Project Source Code Export Control</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              Downloading full React/Python Flask source files is a strictly restricted security operation. To proceed, please authorize with the Superadmin credentials.
            </p>

            <form onSubmit={handleConfirmDownload} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Superadmin Password
                </label>
                <input
                  type="password"
                  required
                  autoFocus
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    setPasswordError('');
                  }}
                  placeholder="Enter admin123 to authorize"
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-xs font-semibold focus:ring-2 focus:ring-[#3498db] focus:border-[#3498db] transition-all bg-slate-50 outline-none text-slate-800"
                />
                {passwordError && (
                  <p className="text-[10px] font-bold text-rose-600 mt-1.5 flex items-center gap-1">
                    <span>⚠️</span>
                    <span>{passwordError}</span>
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowPrompt(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg shadow-md transition-all"
                >
                  Authorize & Download
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </nav>
  );
};
