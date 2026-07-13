import React, { useState, useEffect } from 'react';
import { User, ViewState } from '../types';
import { StorageService } from '../services/storage';
import { Users, UserPlus, Edit, Trash2, ArrowLeft, Shield, Lock, Unlock, CheckCircle } from 'lucide-react';

interface UserListProps {
  currentUser: User;
  onNavigate: (view: ViewState, userId?: number) => void;
  onShowFlash: (message: string, type: 'success' | 'danger' | 'warning' | 'info') => void;
  onRefreshNeeded: () => void;
}

export const UserList: React.FC<UserListProps> = ({
  currentUser,
  onNavigate,
  onShowFlash,
  onRefreshNeeded,
}) => {
  const [users, setUsers] = useState<User[]>(StorageService.getUsers());
  const [deleteConfirmUser, setDeleteConfirmUser] = useState<{ id: number; username: string } | null>(null);

  useEffect(() => {
    if (StorageService.getBackendMode() === 'flask') {
      StorageService.syncFromFlaskBackend().then(synced => {
        if (synced) setUsers(StorageService.getUsers());
      });
    }
  }, []);

  const handleDelete = (id: number, username: string) => {
    if (currentUser.role !== 'SUPERADMIN') {
      onShowFlash('Unauthorized access.', 'danger');
      return;
    }

    if (Number(id) === Number(currentUser.id) || String(id) === String(currentUser.id)) {
      onShowFlash('You cannot delete your own account.', 'danger');
      return;
    }

    setDeleteConfirmUser({ id, username });
  };

  const confirmDeleteUser = async () => {
    if (!deleteConfirmUser) return;
    const { id, username } = deleteConfirmUser;
    const res = await StorageService.deleteUserAsync(id, currentUser);
    if (res.success) {
      onShowFlash(`User '${username}' deleted successfully.`, 'success');
      setUsers(StorageService.getUsers());
      onRefreshNeeded();
    } else {
      onShowFlash(res.error || 'Failed to delete user.', 'danger');
    }
    setDeleteConfirmUser(null);
  };

  const handleUnlock = async (id: number, username: string) => {
    const res = await StorageService.unlockUserAsync(id, currentUser);
    if (res.success) {
      onShowFlash(`User '${username}' unlocked successfully.`, 'success');
      setUsers(StorageService.getUsers());
      onRefreshNeeded();
    } else {
      onShowFlash(res.error || 'Unlock failed.', 'danger');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn pb-12">
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#2c3e50] flex items-center gap-2">
            <Users className="w-7 h-7 text-[#3498db]" />
            <span>Manage Users</span>
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Administer system credentials, role assignments, and account lockouts
          </p>
        </div>

        <button
          onClick={() => onNavigate('signup_user')}
          className="bg-[#27ae60] hover:bg-[#219150] text-white px-4 py-2 rounded-lg font-bold text-sm shadow-sm transition-all flex items-center gap-2 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Register New User</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm border-collapse">
          <thead>
            <tr className="bg-[#ecf0f1] text-[#2c3e50] border-b border-slate-300 font-bold">
              <th className="p-4">Username</th>
              <th className="p-4">Role</th>
              <th className="p-4">Account Status</th>
              <th className="p-4">Last Accessed (UTC)</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => {
              const isLocked = u.locked_until && new Date(u.locked_until).getTime() > Date.now();
              return (
                <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="p-4 font-bold text-slate-900">
                    <div className="flex items-center gap-2">
                      <span>{u.username}</span>
                      {u.id === currentUser.id && (
                        <span className="text-[10px] bg-slate-200 text-slate-700 font-extrabold px-1.5 py-0.5 rounded">
                          YOU
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="p-4">
                    <span
                      className={`text-xs font-black px-2.5 py-0.5 rounded uppercase ${
                        u.role === 'SUPERADMIN'
                          ? 'bg-[#f1c40f] text-[#1a252f]'
                          : 'bg-[#3498db] text-white'
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>

                  <td className="p-4">
                    {isLocked ? (
                      <div className="flex items-center gap-1.5 text-rose-600 font-bold text-xs bg-rose-50 px-2.5 py-1 rounded w-fit border border-rose-200">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>Locked Out</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-emerald-700 font-medium text-xs">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>Active</span>
                      </div>
                    )}
                  </td>

                  <td className="p-4 text-slate-500 text-xs font-mono">
                    {u.last_login ? new Date(u.last_login).toLocaleString() : 'Never'}
                  </td>

                  <td className="p-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {isLocked && (
                        <button
                          onClick={() => handleUnlock(u.id, u.username)}
                          className="bg-[#27ae60] hover:bg-[#219150] text-white px-2.5 py-1.5 rounded text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                          title="Unlock account"
                        >
                          <Unlock className="w-3.5 h-3.5" />
                          <span>Unlock</span>
                        </button>
                      )}

                      <button
                        onClick={() => onNavigate('edit_user', u.id)}
                        className="bg-[#3498db] hover:bg-[#2980b9] text-white px-3 py-1.5 rounded text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>

                      {Number(u.id) !== Number(currentUser.id) && String(u.id) !== String(currentUser.id) && (
                        <button
                          onClick={() => handleDelete(u.id, u.username)}
                          className="bg-[#e74c3c] hover:bg-[#c0392b] text-white px-3 py-1.5 rounded text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="pt-2">
        <button
          onClick={() => onNavigate('dashboard')}
          className="text-[#3498db] hover:text-[#2980b9] font-bold text-sm flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </button>
      </div>

      {/* Delete User Confirmation Modal */}
      {deleteConfirmUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 text-rose-600 mb-4">
              <div className="p-3 bg-rose-100 rounded-xl">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Confirm User Deletion</h3>
                <p className="text-xs text-slate-500">Permanent removal of system credentials</p>
              </div>
            </div>
            
            <p className="text-sm text-slate-700 mb-6 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              Are you absolutely sure you want to delete user <strong className="text-slate-900 font-bold">"{deleteConfirmUser.username}"</strong>? They will immediately lose access to the system.
            </p>

            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setDeleteConfirmUser(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm rounded-xl transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteUser}
                className="px-4 py-2 bg-[#e74c3c] hover:bg-[#c0392b] text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Yes, Delete User</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
