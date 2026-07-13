import React, { useState } from 'react';
import { User, ViewState } from '../types';
import { StorageService } from '../services/storage';
import { UserPlus, Check, ArrowLeft, Shield, Key, User as UserIcon } from 'lucide-react';

interface SignupUserProps {
  currentUser: User;
  onNavigate: (view: ViewState) => void;
  onShowFlash: (message: string, type: 'success' | 'danger' | 'warning' | 'info') => void;
}

export const SignupUser: React.FC<SignupUserProps> = ({
  currentUser,
  onNavigate,
  onShowFlash,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'ADMIN' | 'SUPERADMIN'>('ADMIN');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUser.role !== 'SUPERADMIN') {
      onShowFlash('Access Denied', 'danger');
      return;
    }

    if (!username.trim() || !password.trim()) {
      onShowFlash('Please enter both username and password.', 'warning');
      return;
    }

    const res = await StorageService.createUserAsync(username.trim(), password.trim(), role);
    if (res.success) {
      onShowFlash(`User '${username.trim()}' created successfully as ${role}.`, 'success');
      onNavigate('users');
    } else {
      onShowFlash(res.error || 'Username already exists.', 'danger');
    }
  };

  return (
    <div className="max-w-xl mx-auto my-8 px-4 animate-fadeIn pb-12">
      <div className="bg-[#e1f5fe] border-2 border-dashed border-[#3498db] rounded-2xl p-8 shadow-md">
        <div className="flex items-center gap-3 mb-4 text-[#2c3e50]">
          <div className="p-3 bg-[#3498db] text-white rounded-xl shadow-sm">
            <UserPlus className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold">Admin Panel: Create New User</h2>
            <p className="text-slate-600 text-xs mt-0.5">
              Use this form to provision new Admins or SuperAdmins to the system
            </p>
          </div>
        </div>

        <hr className="my-6 border-sky-200" />

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-bold text-slate-800 mb-1.5 flex items-center gap-1.5">
              <UserIcon className="w-4 h-4 text-slate-500" />
              <span>Username</span>
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter unique username"
              required
              autoFocus
              className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3498db] transition-all font-medium"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-800 mb-1.5 flex items-center gap-1.5">
              <Key className="w-4 h-4 text-slate-500" />
              <span>Password</span>
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter secure password"
              required
              className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3498db] transition-all font-medium"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-800 mb-1.5 flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-slate-500" />
              <span>Account Role</span>
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as any)}
              className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-[#3498db] transition-all"
            >
              <option value="ADMIN">ADMIN (Insert & View Records only)</option>
              <option value="SUPERADMIN">SUPERADMIN (Full Access & Auditing)</option>
            </select>
          </div>

          <div className="pt-3">
            <button
              type="submit"
              className="w-full bg-[#27ae60] hover:bg-[#219150] active:bg-[#1e8449] text-white py-3.5 rounded-xl font-bold text-base shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Check className="w-5 h-5" />
              <span>Register User</span>
            </button>
          </div>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => onNavigate('dashboard')}
            className="text-[#3498db] hover:text-[#2980b9] font-bold text-sm inline-flex items-center gap-1.5 transition-all transform hover:-translate-x-1"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Dashboard</span>
          </button>
        </div>
      </div>
    </div>
  );
};
