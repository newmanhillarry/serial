import React, { useState, useEffect } from 'react';
import { User, MoneyRecordAudit, ViewState } from '../types';
import { StorageService } from '../services/storage';
import { 
  PlusCircle, 
  BarChart3, 
  Download, 
  ShieldAlert, 
  UserPlus, 
  Unlock, 
  History, 
  Users, 
  DollarSign, 
  Database, 
  FileCheck,
  AlertOctagon,
  TrendingUp,
  Clock,
  Loader2,
  Coins
} from 'lucide-react';
import { ZipExporter } from '../services/zipExporter';

interface DashboardProps {
  currentUser: User;
  onNavigate: (view: ViewState) => void;
  onShowFlash: (message: string, type: 'success' | 'danger' | 'warning' | 'info') => void;
  onRefreshNeeded: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  currentUser,
  onNavigate,
  onShowFlash,
  onRefreshNeeded,
}) => {
  const [logs, setLogs] = useState<MoneyRecordAudit[]>([]);
  const [activeUsers, setActiveUsers] = useState<User[]>([]);
  const [lockedUsers, setLockedUsers] = useState<User[]>([]);
  const [totalValue, setTotalValue] = useState<number>(0);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  const handleDownloadZip = async () => {
    setIsDownloading(true);
    await ZipExporter.downloadProjectZip();
    setIsDownloading(false);
  };

  const loadData = () => {
    const allRecords = StorageService.getRecords();
    const allAudits = StorageService.getAudits();
    const allUsers = StorageService.getUsers();

    setTotalRecords(allRecords.length);
    setTotalValue(allRecords.reduce((acc, r) => acc + Number(r.amount), 0));

    // Top 8 recent audits
    setLogs(allAudits.slice(0, 8));

    // 10 most recent logins
    setActiveUsers(allUsers.filter(u => u.last_login !== null).slice(0, 10));

    // Locked users
    const now = new Date().getTime();
    setLockedUsers(
      allUsers.filter(u => u.locked_until && new Date(u.locked_until).getTime() > now)
    );
  };

  useEffect(() => {
    loadData();
    if (StorageService.getBackendMode() === 'flask') {
      StorageService.syncFromFlaskBackend().then(synced => {
        if (synced) loadData();
      });
    }
    const interval = setInterval(loadData, 5000); // Live refresh locked users
    return () => clearInterval(interval);
  }, []);

  const handleUnlock = async (userId: number, username: string) => {
    const res = await StorageService.unlockUserAsync(userId, currentUser);
    if (res.success) {
      onShowFlash(`User '${username}' has been successfully unlocked.`, 'success');
      loadData();
      onRefreshNeeded();
    } else {
      onShowFlash(res.error || 'Failed to unlock user.', 'danger');
    }
  };

  const handleExportExcel = () => {
    try {
      StorageService.exportAuditToExcel();
      onShowFlash('Audit History downloaded to Excel (.xlsx) successfully.', 'success');
    } catch (err) {
      onShowFlash('Error generating Excel spreadsheet.', 'danger');
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fadeIn pb-12">
      {/* Dashboard Header */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#2c3e50] flex items-center gap-2">
            <span>Welcome, <strong>{currentUser.username}</strong></span>
            <span
              className={`text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider ${
                currentUser.role === 'SUPERADMIN'
                  ? 'bg-[#f1c40f] text-[#1a252f]'
                  : 'bg-[#3498db] text-white'
              }`}
            >
              {currentUser.role}
            </span>
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Financial auditing and serial number tracking control hub
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-50 px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-mono text-slate-600">
          <Clock className="w-4 h-4 text-[#3498db]" />
          <span>Server CAT Time: <strong>{new Date().toLocaleTimeString()}</strong></span>
        </div>
      </div>

      {/* Quick KPI Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-slate-800 to-[#1a252f] text-white p-5 rounded-xl shadow-md border border-slate-700 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Tracked Value</p>
            <h3 className="text-2xl font-extrabold mt-1 text-emerald-400 font-mono">
              ${totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
          </div>
          <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center text-emerald-400">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Registered Serials</p>
            <h3 className="text-2xl font-extrabold mt-1 text-[#2c3e50] font-mono">
              {totalRecords} <span className="text-xs font-normal text-slate-400">notes</span>
            </h3>
          </div>
          <div className="w-12 h-12 bg-sky-50 text-[#3498db] rounded-xl flex items-center justify-center">
            <Database className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Audit Trail Events</p>
            <h3 className="text-2xl font-extrabold mt-1 text-[#2c3e50] font-mono">
              {logs.length} <span className="text-xs font-normal text-slate-400">recent</span>
            </h3>
          </div>
          <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center">
            <FileCheck className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Action Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Insert Record */}
        <button
          onClick={() => onNavigate('new_record')}
          className="bg-white p-6 rounded-2xl border-2 border-slate-200 hover:border-[#3498db] hover:shadow-xl transition-all duration-200 flex flex-col items-center text-center group cursor-pointer transform hover:-translate-y-1"
        >
          <div className="w-14 h-14 bg-sky-50 group-hover:bg-[#3498db] text-[#3498db] group-hover:text-white rounded-2xl flex items-center justify-center mb-4 transition-colors shadow-sm">
            <PlusCircle className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-[#2c3e50] group-hover:text-[#3498db] transition-colors">
            Insert Record
          </h3>
          <p className="text-slate-500 text-xs mt-1 leading-relaxed">
            Add new serial numbers and banknote images to database.
          </p>
        </button>

        {/* View Records */}
        <button
          onClick={() => onNavigate('records')}
          className="bg-white p-6 rounded-2xl border-2 border-slate-200 hover:border-[#3498db] hover:shadow-xl transition-all duration-200 flex flex-col items-center text-center group cursor-pointer transform hover:-translate-y-1"
        >
          <div className="w-14 h-14 bg-emerald-50 group-hover:bg-emerald-600 text-emerald-600 group-hover:text-white rounded-2xl flex items-center justify-center mb-4 transition-colors shadow-sm">
            <BarChart3 className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-[#2c3e50] group-hover:text-emerald-600 transition-colors">
            View Records
          </h3>
          <p className="text-slate-500 text-xs mt-1 leading-relaxed">
            Browse, Edit, or Delete existing entries with audit logging.
          </p>
        </button>

        {/* Daily Cash Balancing */}
        <button
          onClick={() => onNavigate('cash_balancing')}
          className="bg-white p-6 rounded-2xl border-2 border-[#3498db] hover:border-[#2980b9] hover:shadow-xl transition-all duration-200 flex flex-col items-center text-center group cursor-pointer transform hover:-translate-y-1"
        >
          <div className="w-14 h-14 bg-amber-50 group-hover:bg-[#f1c40f] text-[#f1c40f] group-hover:text-white rounded-2xl flex items-center justify-center mb-4 transition-colors shadow-sm">
            <Coins className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-[#2c3e50] group-hover:text-[#f1c40f] transition-colors">
            Cash Balancing
          </h3>
          <p className="text-slate-500 text-xs mt-1 leading-relaxed">
            Verify cash box consecutive day recount balancing.
          </p>
        </button>

        {/* Export Report */}
        <button
          onClick={handleExportExcel}
          className="bg-white p-6 rounded-2xl border-2 border-slate-200 hover:border-[#3498db] hover:shadow-xl transition-all duration-200 flex flex-col items-center text-center group cursor-pointer transform hover:-translate-y-1"
        >
          <div className="w-14 h-14 bg-slate-50 group-hover:bg-slate-700 text-slate-500 group-hover:text-white rounded-2xl flex items-center justify-center mb-4 transition-colors shadow-sm">
            <Download className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-[#2c3e50] group-hover:text-slate-800 transition-colors">
            Export Report
          </h3>
          <p className="text-slate-500 text-xs mt-1 leading-relaxed">
            Download full Audit History to Excel (.xlsx) spreadsheet.
          </p>
        </button>
      </div>

      {/* SuperAdmin Control Center */}
      {currentUser.role === 'SUPERADMIN' && (
        <div className="border-2 border-dashed border-rose-300 rounded-2xl p-6 sm:p-8 bg-[#fffafb] shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-rose-200">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-rose-100 rounded-xl text-rose-700">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-[#721c24]">
                  🛡️ SuperAdmin Control Center
                </h2>
                <p className="text-xs text-rose-600 font-medium">
                  Privileged system administration, account unlocking, and security monitoring
                </p>
              </div>
            </div>

            <button
              onClick={() => onNavigate('signup_user')}
              className="bg-[#27ae60] hover:bg-[#219150] text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-md transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              <span>👤 Create New User Credentials</span>
            </button>
          </div>

          {/* LOCKED ACCOUNTS MONITOR */}
          {lockedUsers.length > 0 && (
            <div className="bg-rose-50 border-2 border-[#e74c3c] rounded-xl p-5 shadow-sm animate-pulse">
              <div className="flex items-center gap-2 text-[#e74c3c] font-extrabold text-sm mb-3">
                <AlertOctagon className="w-5 h-5" />
                <span>🔒 Locked Accounts ({lockedUsers.length})</span>
              </div>
              <div className="space-y-2">
                {lockedUsers.map((l_user) => {
                  const lockedUntilTime = l_user.locked_until
                    ? new Date(l_user.locked_until).toLocaleTimeString()
                    : 'N/A';
                  return (
                    <div
                      key={l_user.id}
                      className="bg-white p-3 rounded-lg border border-rose-200 flex flex-wrap items-center justify-between gap-3 shadow-2xs"
                    >
                      <div className="flex items-center gap-2 font-medium text-sm text-slate-800">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                        <span><strong>{l_user.username}</strong></span>
                        <span className="text-xs text-rose-600 font-mono bg-rose-100 px-2 py-0.5 rounded">
                          Locked until {lockedUntilTime} UTC
                        </span>
                      </div>
                      <button
                        onClick={() => handleUnlock(l_user.id, l_user.username)}
                        className="bg-[#27ae60] hover:bg-[#219150] text-white px-3 py-1.5 rounded-md text-xs font-bold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        <span>🔓 Unlock Account</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TWO-COLUMN AUDITS & LOGINS */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* COLUMN 1: SYSTEM ACTION LOGS */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col">
              <div className="flex items-center justify-between pb-3 border-b-2 border-[#3498db] mb-3">
                <h4 className="font-bold text-slate-800 flex items-center gap-2">
                  <History className="w-5 h-5 text-[#3498db]" />
                  <span>📜 Recent Actions Audit</span>
                </h4>
                <span className="text-xs font-semibold bg-sky-100 text-sky-800 px-2 py-0.5 rounded">
                  Live Stream
                </span>
              </div>

              <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                {logs.length > 0 ? (
                  logs.map((audit) => {
                    const isDelete = audit.action === 'DELETE';
                    return (
                      <div
                        key={audit.audit_id}
                        className={`p-3 rounded-lg border-l-4 text-xs transition-colors bg-slate-50 ${
                          isDelete ? 'border-l-[#e74c3c]' : 'border-l-[#3498db]'
                        }`}
                      >
                        <div className="flex justify-between items-center mb-1">
                          <span
                            className={`font-black uppercase px-1.5 py-0.5 rounded text-[10px] ${
                              isDelete
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-sky-100 text-sky-800'
                            }`}
                          >
                            {audit.action}
                          </span>
                          <span className="text-slate-400 font-mono">
                            {new Date(audit.changed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <div className="text-slate-700 font-medium">
                          By <strong className="text-slate-900">{audit.changed_by_username}</strong> | SN:{' '}
                          <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 font-mono text-slate-800">
                            {audit.old_serial}
                          </code>
                        </div>
                        {audit.action === 'UPDATE' && audit.new_amount && (
                          <div className="text-[11px] text-slate-500 mt-1">
                            Amount: <span className="line-through">${audit.old_amount}</span> ➔{' '}
                            <span className="font-bold text-emerald-700">${audit.new_amount}</span>
                          </div>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <p className="text-slate-400 italic text-center py-8">No actions logged yet.</p>
                )}
              </div>
            </div>

            {/* COLUMN 2: USER ACCESS LOGS */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col">
              <div className="flex items-center justify-between pb-3 border-b-2 border-[#27ae60] mb-3">
                <h4 className="font-bold text-slate-800 flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#27ae60]" />
                  <span>👥 Recent User Logins</span>
                </h4>
                <span className="text-xs font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
                  Top 10 Active
                </span>
              </div>

              <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                {activeUsers.map((u) => (
                  <div
                    key={u.id}
                    className="p-3 rounded-lg border-l-4 border-l-[#27ae60] bg-slate-50 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <strong className="text-slate-900 text-sm">{u.username}</strong>
                        <span
                          className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase ${
                            u.role === 'SUPERADMIN'
                              ? 'bg-[#f1c40f] text-[#1a252f]'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {u.role}
                        </span>
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        Accessed: {u.last_login ? new Date(u.last_login).toLocaleString() : 'N/A'}
                      </div>
                    </div>
                    <div className="w-2 h-2 rounded-full bg-emerald-500" title="Recent access" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
