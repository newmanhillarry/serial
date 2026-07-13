import React, { useState } from 'react';
import { StorageService } from '../services/storage';
import { Lock, Key, LogOut, ShieldAlert } from 'lucide-react';

interface ReloginModalProps {
  username: string;
  onUnlockSuccess: () => void;
  onLogoutDifferent: () => void;
  onShowFlash: (message: string, type: 'success' | 'danger' | 'warning' | 'info') => void;
}

export const ReloginModal: React.FC<ReloginModalProps> = ({
  username,
  onUnlockSuccess,
  onLogoutDifferent,
  onShowFlash,
}) => {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      onShowFlash('Please enter your password.', 'warning');
      return;
    }

    setLoading(true);
    try {
      const res = await StorageService.loginAsync(username, password);
      setLoading(false);

      if (res.success) {
        onShowFlash('Session unlocked successfully. Welcome back!', 'success');
        onUnlockSuccess();
      } else {
        onShowFlash(res.error || 'Incorrect password. Please try again.', 'danger');
      }
    } catch (err: any) {
      setLoading(false);
      onShowFlash(`Unlock error: ${err.message || 'Server connection failed'}`, 'danger');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 border border-slate-200 text-center">
        <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4 border border-amber-200 shadow-inner">
          <ShieldAlert className="w-8 h-8 text-amber-600 animate-pulse" />
        </div>

        <h2 className="text-2xl font-extrabold text-slate-800 mb-2">Session Expired</h2>
        <p className="text-slate-600 text-sm mb-6">
          Your session timed out after 2 minutes of inactivity. Please enter your password to resume as{' '}
          <span className="font-bold text-[#2c3e50] bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
            {username}
          </span>
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Key className="w-5 h-5 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter Password to resume"
              required
              autoFocus
              className="w-full pl-11 pr-4 py-3 border-2 border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#3498db] transition-all font-medium"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#3498db] hover:bg-[#2980b9] active:bg-[#1c6ea4] disabled:opacity-60 text-white py-3 rounded-xl font-bold text-base shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Unlocking Session...</span>
              </>
            ) : (
              <>
                <Lock className="w-5 h-5" />
                <span>Unlock Session</span>
              </>
            )}
          </button>
        </form>

        <hr className="my-6 border-slate-100" />

        <div>
          <button
            onClick={onLogoutDifferent}
            className="text-xs font-semibold text-slate-500 hover:text-[#e74c3c] transition-colors flex items-center justify-center gap-1.5 mx-auto py-1"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Login as a different user</span>
          </button>
        </div>
      </div>
    </div>
  );
};
