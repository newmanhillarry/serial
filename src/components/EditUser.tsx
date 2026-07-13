import React, { useState, useEffect } from 'react';
import { User, ViewState } from '../types';
import { StorageService } from '../services/storage';
import { Edit, Check, ArrowLeft, Shield, Key, User as UserIcon } from 'lucide-react';

interface EditUserProps {
  currentUser: User;
  userId: number | null;
  onNavigate: (view: ViewState) => void;
  onShowFlash: (message: string, type: 'success' | 'danger' | 'warning' | 'info') => void;
}

export const EditUser: React.FC<EditUserProps> = ({
  currentUser,
  userId,
  onNavigate,
  onShowFlash,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState('');
  const [role, setRole] = useState<'ADMIN' | 'SUPERADMIN'>('ADMIN');
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (currentUser.role !== 'SUPERADMIN') {
      onShowFlash('Unauthorized access.', 'danger');
      onNavigate('users');
      return;
    }

    if (!userId) {
      onNavigate('users');
      return;
    }

    const u = StorageService.getUsers().find(usr => Number(usr.id) === Number(userId) || String(usr.id) === String(userId));
    if (!u) {
      onShowFlash('User not found.', 'danger');
      onNavigate('users');
      return;
    }

    setUser(u);
    setUsername(u.username);
    setRole(u.role);
  }, [userId, currentUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!username.trim()) {
      onShowFlash('Username is required.', 'warning');
      return;
    }

    const res = await StorageService.updateUserAsync(user.id, username.trim(), role, password);
    if (res.success) {
      onShowFlash(`User '${username.trim()}' updated successfully.`, 'success');
      onNavigate('users');
    } else {
      onShowFlash(res.error || 'Failed to update user.', 'danger');
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-xl mx-auto my-8 px-4 animate-fadeIn pb-12">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-lg p-8">
        <div className="flex items-center gap-3 mb-4 text-[#2c3e50]">
          <div className="p-3 bg-slate-100 rounded-xl">
            <Edit className="w-6 h-6 text-[#3498db]" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold">Edit User: {user.username}</h2>
            <p className="text-slate-500 text-xs mt-0.5">
              Modify account credentials, access levels, or reset password
            </p>
          </div>
        </div>

        <hr className="my-6 border-slate-100" />

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <UserIcon className="w-4 h-4 text-slate-400" />
              <span>Username</span>
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#3498db] transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-slate-400" />
              <span>Account Role</span>
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as any)}
              className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-[#3498db] transition-all"
            >
              <option value="ADMIN">ADMIN</option>
              <option value="SUPERADMIN">SUPERADMIN</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Key className="w-4 h-4 text-slate-400" />
              <span>New Password <span className="text-xs font-normal text-slate-400">(leave blank to keep current)</span></span>
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter new password if changing"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#3498db] transition-all"
            />
          </div>

          <div className="pt-4">
            <button
              type="submit"
              className="w-full bg-[#27ae60] hover:bg-[#219150] active:bg-[#1e8449] text-white py-3 rounded-xl font-bold text-base shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Check className="w-5 h-5" />
              <span>Update User</span>
            </button>
          </div>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => onNavigate('users')}
            className="text-[#3498db] hover:text-[#2980b9] font-bold text-sm inline-flex items-center gap-1.5 transition-all transform hover:-translate-x-1"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to User List</span>
          </button>
        </div>
      </div>
    </div>
  );
};
