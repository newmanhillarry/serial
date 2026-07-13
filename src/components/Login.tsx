import React, { useState } from 'react';
import { StorageService } from '../services/storage';
import { Lock, User as UserIcon, ArrowRight, Key, CheckCircle, Download, Loader2, Database } from 'lucide-react';
import { ZipExporter } from '../services/zipExporter';

interface LoginProps {
  onLoginSuccess: () => void;
  onShowFlash: (message: string, type: 'success' | 'danger' | 'warning' | 'info') => void;
  onOpenFlaskSetup?: () => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess, onShowFlash, onOpenFlaskSetup }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownloadZip = async () => {
    setIsDownloading(true);
    await ZipExporter.downloadProjectZip();
    setIsDownloading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      onShowFlash('Please provide both username and password.', 'warning');
      return;
    }

    setLoading(true);
    const res = await StorageService.loginAsync(username.trim(), password);
    setLoading(false);

    if (res.success) {
      onShowFlash(`Welcome back, ${res.user?.username}! (${res.user?.role})`, 'success');
      onLoginSuccess();
    } else {
      onShowFlash(res.error || 'Login failed. Make sure your Flask backend server is running!', 'danger');
    }
  };

  const handleDemoClick = (demoUser: string, demoPass: string) => {
    setUsername(demoUser);
    setPassword(demoPass);
    onShowFlash(`Autofilled credentials for account: ${demoUser}. Click 'Sign In' below!`, 'info');
  };

  return (
    <div className="max-w-md mx-auto my-12 px-4 animate-fadeIn">
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl p-8 transition-all">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3 shadow-inner border border-slate-200">
            <Lock className="w-7 h-7 text-[#2c3e50]" />
          </div>
          <h2 className="text-2xl font-bold text-[#2c3e50]">System Login</h2>
          <p className="text-slate-500 text-sm mt-1">
            Please enter your credentials to continue
          </p>
        </div>

        <hr className="mb-6 border-t border-slate-100" />

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="username" className="block text-sm font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <UserIcon className="w-4 h-4 text-slate-400" />
              Username
            </label>
            <input
              type="text"
              id="username"
              name="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. admin"
              required
              autoFocus
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3498db] focus:border-transparent transition-all"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Key className="w-4 h-4 text-slate-400" />
              Password
            </label>
            <input
              type="password"
              id="password"
              name="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3498db] focus:border-transparent transition-all"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#3498db] hover:bg-[#2980b9] active:bg-[#1c6ea4] disabled:opacity-60 text-white py-3 rounded-lg font-bold text-base shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>Login to Dashboard</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </div>
        </form>

        {/* Footer Note */}
        <div className="mt-6 text-center text-xs text-slate-400">
          Note: If you are an Admin, please contact your SuperAdmin for account creation.
        </div>
      </div>
    </div>
  );
};
