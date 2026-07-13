import React, { useState, useEffect } from 'react';
import { User, CashBalance, ViewState } from '../types';
import { StorageService } from '../services/storage';
import { 
  ArrowLeft, 
  Printer, 
  Plus, 
  Coins, 
  Calendar, 
  CheckCircle2, 
  AlertTriangle, 
  UserCheck, 
  User2,
  PenTool, 
  FileText, 
  FileCheck,
  TrendingUp,
  DollarSign,
  Loader2,
  Signature,
  Edit,
  Trash2,
  Lock,
  ShieldAlert
} from 'lucide-react';

interface CashBalancingProps {
  currentUser: User;
  onNavigate: (view: ViewState) => void;
  onShowFlash: (message: string, type: 'success' | 'danger' | 'warning' | 'info') => void;
}

export const CashBalancing: React.FC<CashBalancingProps> = ({
  currentUser,
  onNavigate,
  onShowFlash,
}) => {
  const [balances, setBalances] = useState<CashBalance[]>([]);
  const [viewMode, setViewMode] = useState<'list' | 'add' | 'report'>('list');
  const [selectedBalance, setSelectedBalance] = useState<CashBalance | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Edit / Delete states
  const [editTarget, setEditTarget] = useState<CashBalance | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CashBalance | null>(null);
  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [authPassword, setAuthPassword] = useState<string>('');
  const [authReason, setAuthReason] = useState<string>('');
  const [authError, setAuthError] = useState<string>('');

  // Edit form states
  const [editCheckedBy, setEditCheckedBy] = useState<string>('');
  const [editVerifiedBy, setEditVerifiedBy] = useState<string>('');
  const [editAmountYesterday, setEditAmountYesterday] = useState<string>('');
  const [editAmountToday, setEditAmountToday] = useState<string>('');
  const [editSignatureBdo, setEditSignatureBdo] = useState<string>('');
  const [editSignatureLo, setEditSignatureLo] = useState<string>('');
  const [editExplanation, setEditExplanation] = useState<string>('');

  // Form states
  const [checkedBy, setCheckedBy] = useState<string>('');
  const [verifiedBy, setVerifiedBy] = useState<string>('');
  const [dateChecked, setDateChecked] = useState<string>(() => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  });
  const [amountYesterday, setAmountYesterday] = useState<string>('');
  const [amountToday, setAmountToday] = useState<string>('');
  const [signatureBdo, setSignatureBdo] = useState<string>('');
  const [signatureLo, setSignatureLo] = useState<string>('');
  const [explanation, setExplanation] = useState<string>('');

  const fetchBalances = async () => {
    setIsLoading(true);
    try {
      const data = await StorageService.getCashBalancesAsync();
      setBalances(data);
    } catch (err) {
      console.error(err);
      onShowFlash('Failed to load cash balancing logs.', 'danger');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBalances();
  }, []);

  const handleBackToList = () => {
    setViewMode('list');
    setSelectedBalance(null);
  };

  const handleOpenReport = (balance: CashBalance) => {
    setSelectedBalance(balance);
    setViewMode('report');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditClick = (balance: CashBalance) => {
    if (currentUser.username !== 'admin') {
      onShowFlash("Security Access Denied: Only the system default Superadmin 'admin' is authorized to edit daily cash counts.", "danger");
      return;
    }
    setEditTarget(balance);
    setEditCheckedBy(balance.checked_by);
    setEditVerifiedBy(balance.verified_by);
    setEditAmountYesterday(String(balance.amount_yesterday));
    setEditAmountToday(String(balance.amount_today));
    setEditSignatureBdo(balance.signature_bdo);
    setEditSignatureLo(balance.signature_lo);
    setEditExplanation(balance.explanation);
    setAuthPassword('');
    setAuthReason('');
    setAuthError('');
    setShowEditModal(true);
  };

  const handleDeleteClick = (balance: CashBalance) => {
    if (currentUser.username !== 'admin') {
      onShowFlash("Security Access Denied: Only the system default Superadmin 'admin' is authorized to delete daily cash counts.", "danger");
      return;
    }
    setDeleteTarget(balance);
    setAuthPassword('');
    setAuthReason('');
    setAuthError('');
    setShowDeleteModal(true);
  };

  const handleConfirmEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;

    if (authPassword !== 'admin123') {
      setAuthError('Invalid Superadmin authorization credentials.');
      onShowFlash("Security Violation: Incorrect password. Action blocked.", "danger");
      return;
    }

    if (!authReason.trim()) {
      setAuthError('Reason for editing is mandatory.');
      return;
    }

    // Standard cash balance field validations
    if (!editCheckedBy.trim()) {
      onShowFlash('Business Development Officer (BDO) name is required in Checked By.', 'danger');
      return;
    }
    if (!editVerifiedBy.trim()) {
      onShowFlash('Loan Officer (LO) name is required in Verified By.', 'danger');
      return;
    }
    if (!editAmountYesterday || isNaN(Number(editAmountYesterday)) || Number(editAmountYesterday) < 0) {
      onShowFlash('Please enter a valid numeric Yesterday closing Cash Box amount.', 'danger');
      return;
    }
    if (!editAmountToday || isNaN(Number(editAmountToday)) || Number(editAmountToday) < 0) {
      onShowFlash('Please enter a valid numeric Today recount amount.', 'danger');
      return;
    }
    if (!editSignatureBdo.trim()) {
      onShowFlash('BDO signature is required to certify the check.', 'danger');
      return;
    }
    if (!editSignatureLo.trim()) {
      onShowFlash('Loan Officer signature is required to certify the check.', 'danger');
      return;
    }

    // Strict validation: name must exactly match signature (case-insensitive)
    if (editCheckedBy.trim().toLowerCase() !== editSignatureBdo.trim().toLowerCase()) {
      onShowFlash(`Security Error: 'Checked By' BDO Name does not match BDO Signature. Both names must be identical.`, 'danger');
      return;
    }
    if (editVerifiedBy.trim().toLowerCase() !== editSignatureLo.trim().toLowerCase()) {
      onShowFlash(`Security Error: 'Verified By' Loan Officer Name does not match Loan Officer Signature. Both names must be identical.`, 'danger');
      return;
    }

    const yesterdayVal = Number(editAmountYesterday);
    const todayVal = Number(editAmountToday);
    const diff = todayVal - yesterdayVal;

    if (Math.abs(diff) > 0.001 && !editExplanation.trim()) {
      onShowFlash('A cash variance was detected. You must provide an explanation for the discrepancy.', 'warning');
      return;
    }

    setIsLoading(true);
    try {
      const res = await StorageService.updateCashBalanceAsync(editTarget.id, {
        checked_by: editCheckedBy.trim(),
        verified_by: editVerifiedBy.trim(),
        amount_yesterday: yesterdayVal,
        amount_today: todayVal,
        signature_bdo: editSignatureBdo.trim(),
        signature_lo: editSignatureLo.trim(),
        explanation: editExplanation.trim(),
        password: authPassword,
        reason: authReason.trim()
      });

      if (res.success) {
        onShowFlash('Cash Balance record modified successfully! Changes and audit reason logged.', 'success');
        setShowEditModal(false);
        setEditTarget(null);
        await fetchBalances();
      } else {
        onShowFlash(res.error || 'Failed to modify Cash Balance.', 'danger');
      }
    } catch (err: any) {
      onShowFlash(`Server error: ${err.message}`, 'danger');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget) return;

    if (authPassword !== 'admin123') {
      setAuthError('Invalid Superadmin authorization credentials.');
      onShowFlash("Security Violation: Incorrect password. Action blocked.", "danger");
      return;
    }

    if (!authReason.trim()) {
      setAuthError('Reason for deletion is mandatory.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await StorageService.deleteCashBalanceAsync(deleteTarget.id, {
        password: authPassword,
        reason: authReason.trim()
      });

      if (res.success) {
        onShowFlash('Cash Balance record soft-deleted. The deletion has been securely archived in the system audit logs.', 'success');
        setShowDeleteModal(false);
        setDeleteTarget(null);
        await fetchBalances();
      } else {
        onShowFlash(res.error || 'Failed to delete Cash Balance.', 'danger');
      }
    } catch (err: any) {
      onShowFlash(`Server error: ${err.message}`, 'danger');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkedBy.trim()) {
      onShowFlash('Business Development Officer (BDO) name is required in Checked By.', 'danger');
      return;
    }
    if (!verifiedBy.trim()) {
      onShowFlash('Loan Officer (LO) name is required in Verified By.', 'danger');
      return;
    }
    if (!dateChecked) {
      onShowFlash('Date Checked is required.', 'danger');
      return;
    }
    if (!amountYesterday || isNaN(Number(amountYesterday)) || Number(amountYesterday) < 0) {
      onShowFlash('Please enter a valid numeric Yesterday closing Cash Box amount.', 'danger');
      return;
    }
    if (!amountToday || isNaN(Number(amountToday)) || Number(amountToday) < 0) {
      onShowFlash('Please enter a valid numeric Today recount amount.', 'danger');
      return;
    }
    if (!signatureBdo.trim()) {
      onShowFlash('BDO signature is required to certify the check.', 'danger');
      return;
    }
    if (!signatureLo.trim()) {
      onShowFlash('Loan Officer signature is required to certify the check.', 'danger');
      return;
    }

    // Strict validation: name must exactly match signature (case-insensitive)
    if (checkedBy.trim().toLowerCase() !== signatureBdo.trim().toLowerCase()) {
      onShowFlash(`Security Error: 'Checked By' BDO Name ("${checkedBy.trim()}") does not match BDO Signature ("${signatureBdo.trim()}"). Both names must be identical.`, 'danger');
      return;
    }
    if (verifiedBy.trim().toLowerCase() !== signatureLo.trim().toLowerCase()) {
      onShowFlash(`Security Error: 'Verified By' Loan Officer Name ("${verifiedBy.trim()}") does not match Loan Officer Signature ("${signatureLo.trim()}"). Both names must be identical.`, 'danger');
      return;
    }

    const yesterdayVal = Number(amountYesterday);
    const todayVal = Number(amountToday);
    const diff = todayVal - yesterdayVal;

    if (Math.abs(diff) > 0.001 && !explanation.trim()) {
      onShowFlash('A cash variance was detected. You must provide an explanation for the discrepancy.', 'warning');
      return;
    }

    setIsLoading(true);
    try {
      const res = await StorageService.insertCashBalanceAsync({
        checked_by: checkedBy.trim(),
        verified_by: verifiedBy.trim(),
        date_checked: dateChecked,
        amount_yesterday: yesterdayVal,
        amount_today: todayVal,
        signature_bdo: signatureBdo.trim(),
        signature_lo: signatureLo.trim(),
        explanation: explanation.trim()
      });

      if (res.success && res.cash_balance) {
        onShowFlash('Daily Dual-Verified Cash Balance check recorded successfully!', 'success');
        // Reset Form
        setAmountYesterday('');
        setAmountToday('');
        setSignatureBdo('');
        setSignatureLo('');
        setExplanation('');
        
        // Refresh balance log list
        await fetchBalances();
        
        // Auto-show beautiful report of the newly created entry
        setSelectedBalance(res.cash_balance);
        setViewMode('report');
      } else {
        onShowFlash(res.error || 'Failed to record Cash Balance.', 'danger');
      }
    } catch (err: any) {
      onShowFlash(`Server error: ${err.message}`, 'danger');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrint = () => {
    window.focus();
    window.print();
  };

  // Helper calculation for lists/reports
  const getVarianceInfo = (yesterday: number, today: number) => {
    const diff = today - yesterday;
    if (Math.abs(diff) < 0.01) {
      return { text: 'Balanced', colorClass: 'text-emerald-700 bg-emerald-100 border-emerald-200', val: 0 };
    } else if (diff > 0) {
      return { text: `+$${diff.toFixed(2)} (Surplus)`, colorClass: 'text-amber-700 bg-amber-100 border-amber-200', val: diff };
    } else {
      return { text: `-$${Math.abs(diff).toFixed(2)} (Shortage)`, colorClass: 'text-rose-700 bg-rose-100 border-rose-200', val: diff };
    }
  };

  // Time formatting to match Southern Africa GMT+2 / CAT exactly
  const formatSADateTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      // 'en-ZA' corresponds to South African locale, formatting date in exactly the local standard.
      return date.toLocaleString('en-ZA', {
        dateStyle: 'medium',
        timeStyle: 'medium',
        hour12: false
      }) + ' (Southern Africa Local Time)';
    } catch (e) {
      return isoString;
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fadeIn pb-12">
      
      {/* 1. LISTING MODE */}
      {viewMode === 'list' && (
        <div className="space-y-6 print:hidden">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Coins className="w-6 h-6 text-[#3498db]" />
                <h1 className="text-2xl font-bold text-[#2c3e50]">Dual-Verified Cash Balancing Control</h1>
              </div>
              <p className="text-slate-500 text-sm mt-1">
                Mandatory consecutive-day double check. Fully compliant with BDO and Loan Officer physical log audits.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => onNavigate('dashboard')}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Dashboard</span>
              </button>
              <button
                onClick={() => setViewMode('add')}
                className="bg-[#3498db] hover:bg-[#2980b9] text-white px-4 py-2.5 rounded-lg text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Record New Dual Check</span>
              </button>
            </div>
          </div>

          {/* Protocol banner */}
          <div className="bg-gradient-to-r from-sky-50 to-indigo-50 border border-sky-100 p-5 rounded-xl shadow-xs">
            <h3 className="font-bold text-sky-950 text-sm flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#3498db]" />
              <span>Consecutive Day Double Recount Protocol</span>
            </h3>
            <p className="text-slate-600 text-xs mt-1.5 leading-relaxed">
              To prevent security leaks, cash box contents are closed and logged last night. The following morning, the cash box must be recounted by two individuals: the **Business Development Officer (BDO)** and the **Loan Officer (LO)**. If any discrepancy or variance occurs, a detailed description must be recorded immediately before signing.
            </p>
          </div>

          {/* Table Container */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-slate-800 text-sm">Past Joint-Balancing Audits</h3>
              <span className="text-xs font-semibold bg-sky-100 text-sky-800 px-2.5 py-1 rounded-full">
                {balances.length} Checks Logged
              </span>
            </div>

            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-16 space-y-3">
                <Loader2 className="w-8 h-8 animate-spin text-[#3498db]" />
                <span className="text-sm text-slate-500">Retrieving secure logs...</span>
              </div>
            ) : balances.filter(b => !b.is_deleted).length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                      <th className="py-3 px-4">Date Checked</th>
                      <th className="py-3 px-4">Checked By (BDO)</th>
                      <th className="py-3 px-4">Verified By (LO)</th>
                      <th className="py-3 px-4 text-right">Yesterday Cash</th>
                      <th className="py-3 px-4 text-right">Today Recount</th>
                      <th className="py-3 px-4 text-center">Variance</th>
                      <th className="py-3 px-4 text-center font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {balances.filter(b => !b.is_deleted).map((b) => {
                      const varInfo = getVarianceInfo(b.amount_yesterday, b.amount_today);
                      return (
                        <tr key={b.id} className="border-b border-slate-100 hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-4 font-bold text-slate-900 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>{b.date_checked}</span>
                            {b.edit_reason && (
                              <span className="bg-amber-100 text-amber-800 text-[9px] font-bold px-1.5 py-0.5 rounded border border-amber-200" title={`Edited: ${b.edit_reason}`}>
                                EDITED
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-700">{b.checked_by}</td>
                          <td className="py-3 px-4 font-semibold text-slate-700">{b.verified_by || 'N/A'}</td>
                          <td className="py-3 px-4 text-right font-mono text-slate-600">${b.amount_yesterday.toFixed(2)}</td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">${b.amount_today.toFixed(2)}</td>
                          <td className="py-3 px-4 text-center">
                            <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold uppercase border ${varInfo.colorClass}`}>
                              {varInfo.text}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => handleOpenReport(b)}
                                className="bg-emerald-50 hover:bg-emerald-100 text-[#27ae60] border border-emerald-200 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer"
                                title="View certificate report"
                              >
                                <FileCheck className="w-3.5 h-3.5" />
                                <span>View</span>
                              </button>
                              
                              {/* Show Edit and Delete buttons for Superadmin 'admin' */}
                              {currentUser.username === 'admin' && (
                                <>
                                  <button
                                    onClick={() => handleEditClick(b)}
                                    className="bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer"
                                    title="Edit cash count record"
                                  >
                                    <Edit className="w-3.5 h-3.5" />
                                    <span>Edit</span>
                                  </button>
                                  <button
                                    onClick={() => handleDeleteClick(b)}
                                    className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer"
                                    title="Delete cash count record"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Delete</span>
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-16 space-y-4">
                <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto">
                  <Coins className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <p className="text-slate-800 font-bold text-base">No dual-verified cash balancing records yet</p>
                  <p className="text-slate-500 text-xs max-w-sm mx-auto">
                    Record your first Joint BDO / Loan Officer cash verification check to generate high-quality print certificates.
                  </p>
                </div>
                <button
                  onClick={() => setViewMode('add')}
                  className="bg-[#3498db] hover:bg-[#2980b9] text-white px-4 py-2 rounded-lg text-xs font-bold shadow transition-all cursor-pointer"
                >
                  Create First Record
                </button>
              </div>
            )}

            {/* If currentUser is Superadmin 'admin', display compliance audit section */}
            {currentUser.username === 'admin' && (
              <div className="bg-slate-50 p-5 border-t border-slate-200 space-y-4">
                <div className="flex items-center gap-2">
                  <Lock className="w-4.5 h-4.5 text-slate-600" />
                  <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">
                    Regulatory Compliance Audit Log (System Retained Records)
                  </h4>
                </div>
                <p className="text-slate-500 text-[11px] leading-relaxed">
                  Underdefault financial compliance regulations, all modifications or deletions of daily cash checks are permanently retained. To maintain complete transaction audatibility, records are soft-deleted or archived instead of being physically purged.
                </p>

                {balances.filter(b => b.is_deleted || b.edit_reason).length === 0 ? (
                  <div className="text-center py-6 bg-white rounded-lg border border-slate-200/60">
                    <p className="text-slate-400 text-xs">No modified or deleted records logged in this session yet.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto bg-white rounded-lg border border-slate-200 shadow-xs">
                    <table className="w-full text-left text-[11px] border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-[9px]">
                          <th className="py-2.5 px-3">Date Checked</th>
                          <th className="py-2.5 px-3">Audit State</th>
                          <th className="py-2.5 px-3">BDO/LO Officers</th>
                          <th className="py-2.5 px-3 text-right">Amounts</th>
                          <th className="py-2.5 px-3">Compliance Reason / Audit Trail</th>
                        </tr>
                      </thead>
                      <tbody>
                        {balances.filter(b => b.is_deleted || b.edit_reason).map((b) => (
                          <tr key={`audit-${b.id}`} className="border-b border-slate-100 hover:bg-slate-50/70 transition-colors">
                            <td className="py-2.5 px-3 font-semibold text-slate-700">{b.date_checked}</td>
                            <td className="py-2.5 px-3">
                              {b.is_deleted ? (
                                <span className="inline-block px-2 py-0.5 rounded text-[9px] font-extrabold uppercase bg-red-100 text-red-800 border border-red-200">
                                  SOFT-DELETED
                                </span>
                              ) : (
                                <span className="inline-block px-2 py-0.5 rounded text-[9px] font-extrabold uppercase bg-amber-100 text-amber-800 border border-amber-200">
                                  MODIFIED
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">
                              {b.checked_by} / {b.verified_by || 'N/A'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                              ${b.amount_yesterday.toFixed(2)} / ${b.amount_today.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700">
                              <div className="space-y-1 my-1">
                                {b.is_deleted && (
                                  <p className="text-red-700 font-medium">
                                    <strong>Deletion Reason:</strong> {b.delete_reason || 'N/A'}
                                  </p>
                                )}
                                {b.edit_reason && (
                                  <p className="text-amber-700 font-medium">
                                    <strong>Latest Edit Reason:</strong> {b.edit_reason}
                                  </p>
                                )}
                                {b.edit_history && (
                                  <div className="text-[10px] text-slate-500 bg-slate-50 p-2 rounded border border-slate-100 font-mono whitespace-pre-line max-h-24 overflow-y-auto">
                                    <strong>Edit History Log:</strong>
                                    <br />
                                    {b.edit_history}
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. ADD / ENTRY FORM MODE */}
      {viewMode === 'add' && (
        <div className="space-y-6 print:hidden animate-fadeIn">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#2c3e50] flex items-center gap-2">
                <PenTool className="w-5 h-5 text-[#3498db]" />
                <span>New Joint Daily Cash Check Registration</span>
              </h2>
              <p className="text-slate-500 text-xs mt-1">
                Both Business Development Officer (BDO) and Loan Officer (LO) must enter names and certify signatures.
              </p>
            </div>
            <button
              onClick={handleBackToList}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Logs</span>
            </button>
          </div>

          {/* Form */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8 max-w-3xl mx-auto">
            <form onSubmit={handleSave} className="space-y-6">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Checked By (BDO) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                    Checked By (BDO Officer Name) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                      <UserCheck className="w-4 h-4" />
                    </span>
                    <input
                      type="text"
                      required
                      value={checkedBy}
                      onChange={(e) => setCheckedBy(e.target.value)}
                      placeholder="Enter Business Development Officer name"
                      className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#3498db] focus:border-[#3498db] text-sm font-semibold text-slate-800 transition-all outline-none"
                    />
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">BDO responsible for counting closing cash box</p>
                </div>

                {/* Verified By (Loan Officer) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                    Verified By (Loan Officer Name) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                      <User2 className="w-4 h-4" />
                    </span>
                    <input
                      type="text"
                      required
                      value={verifiedBy}
                      onChange={(e) => setVerifiedBy(e.target.value)}
                      placeholder="Enter Loan Officer name"
                      className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#3498db] focus:border-[#3498db] text-sm font-semibold text-slate-800 transition-all outline-none"
                    />
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">Loan Officer responsible for recounting next morning</p>
                </div>
              </div>

              {/* Date Checked */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
                    Date Cash Checked 🔒 <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[10px] font-extrabold text-amber-600 uppercase tracking-wider bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                    Security Locked: Today's Date
                  </span>
                </div>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                    <Calendar className="w-4 h-4" />
                  </span>
                  <input
                    type="date"
                    disabled
                    readOnly
                    required
                    value={dateChecked}
                    className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-slate-300 bg-slate-100 cursor-not-allowed text-sm font-bold text-slate-500 outline-none"
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  Security Lock: The system automatically locks the date of the audit to the current local laptop date to prevent back-dating or post-dating logs.
                </p>
              </div>

              {/* Amounts section */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 p-4 bg-slate-50 rounded-xl border border-slate-200">
                {/* Yesterday's Checked Amount */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                    Amount checked yesterday ($) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 font-bold text-sm">
                      $
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      required
                      min="0"
                      value={amountYesterday}
                      onChange={(e) => setAmountYesterday(e.target.value)}
                      placeholder="0.00"
                      className="w-full pl-7 pr-4 py-2.5 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-[#3498db] focus:border-[#3498db] text-sm font-mono font-bold text-slate-800 transition-all outline-none"
                    />
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">
                    Closing cash box amount counted by BDO last night
                  </p>
                </div>

                {/* Today's Recount Amount */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                    Amount checked the following day ($) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 font-bold text-sm">
                      $
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      required
                      min="0"
                      value={amountToday}
                      onChange={(e) => setAmountToday(e.target.value)}
                      placeholder="0.00"
                      className="w-full pl-7 pr-4 py-2.5 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-[#3498db] focus:border-[#3498db] text-sm font-mono font-bold text-slate-800 transition-all outline-none"
                    />
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">
                    Opening recount amount counted by Loan Officer this morning
                  </p>
                </div>
              </div>

              {/* Dynamic Variance Warning Section */}
              {amountYesterday && amountToday && !isNaN(Number(amountYesterday)) && !isNaN(Number(amountToday)) && (
                (() => {
                  const diff = Number(amountToday) - Number(amountYesterday);
                  const hasDiscrepancy = Math.abs(diff) > 0.009;
                  return (
                    <div className={`p-4 rounded-xl border text-xs flex gap-3 ${
                      hasDiscrepancy 
                        ? 'bg-rose-50 border-rose-200 text-rose-800' 
                        : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    }`}>
                      {hasDiscrepancy ? (
                        <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                      )}
                      <div>
                        <h4 className="font-bold uppercase tracking-wide">
                          {hasDiscrepancy ? 'Variance Discrepancy Alert' : 'Cash Perfectly Balanced'}
                        </h4>
                        <p className="mt-1 leading-relaxed">
                          {hasDiscrepancy 
                            ? `Discrepancy found! The recount shows a ${diff > 0 ? 'Surplus' : 'Shortage'} of $${Math.abs(diff).toFixed(2)}. An Explanation is MANDATORY for joint audit trail.`
                            : 'Perfect Match! Closing cash and recounting cash balance exactly. Good to go!'}
                        </p>
                      </div>
                    </div>
                  );
                })()
              )}

              {/* Explanation Field */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                  Explanation (Mandatory if there is any discrepancy)
                </label>
                <textarea
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="State the reason for any surplus, shortage or audit notes regarding cash box check..."
                  rows={3}
                  className="w-full p-3 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#3498db] focus:border-[#3498db] text-xs transition-all outline-none"
                />
              </div>

              {/* Dual Signatures Section */}
              <div className="p-5 bg-sky-50/50 rounded-xl border border-sky-100 space-y-4">
                <h4 className="font-bold text-xs text-sky-950 uppercase tracking-wide flex items-center gap-1.5">
                  <PenTool className="w-4 h-4 text-[#3498db]" />
                  <span>Dual Auditing Digital Certifications</span>
                </h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* BDO Signature */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                      Business Development Officer (BDO) Signature <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                        <Signature className="w-3.5 h-3.5" />
                      </span>
                      <input
                        type="text"
                        required
                        value={signatureBdo}
                        onChange={(e) => setSignatureBdo(e.target.value)}
                        placeholder="Type BDO Full Name to sign"
                        className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-[#3498db] focus:border-[#3498db] text-xs font-mono font-bold text-slate-800 outline-none"
                      />
                    </div>
                  </div>

                  {/* Loan Officer Signature */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                      Loan Officer (LO) Signature <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                        <Signature className="w-3.5 h-3.5" />
                      </span>
                      <input
                        type="text"
                        required
                        value={signatureLo}
                        onChange={(e) => setSignatureLo(e.target.value)}
                        placeholder="Type Loan Officer Full Name to sign"
                        className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-[#3498db] focus:border-[#3498db] text-xs font-mono font-bold text-slate-800 outline-none"
                      />
                    </div>
                  </div>
                </div>
                
                <p className="text-[10px] text-slate-500 leading-relaxed">
                  By signing, both officers legally certify under regulatory compliance that the cash balance closing values and morning recounts are personally checked and exact.
                </p>
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={handleBackToList}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-5 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="bg-[#27ae60] hover:bg-[#219150] text-white px-6 py-2.5 rounded-lg text-xs font-bold shadow transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Audit...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Log & View Official Certificate</span>
                    </>
                  )}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* 3. BEAUTIFUL PRINT REPORT MODE */}
      {viewMode === 'report' && selectedBalance && (
        <div className="space-y-6">
          {/* Non-printable action header */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex justify-between items-center print:hidden">
            <button
              onClick={handleBackToList}
              className="text-[#3498db] hover:text-[#2980b9] font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Logs</span>
            </button>
            <div className="flex gap-2">
              <button
                onClick={handlePrint}
                className="bg-[#2c3e50] hover:bg-[#1a252f] text-white px-5 py-2.5 rounded-lg font-bold text-xs shadow transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Official Sheet / Save PDF</span>
              </button>
            </div>
          </div>

          {/* Elegant printable page content designed to look outstanding on physical paper */}
          <div className="bg-white p-8 sm:p-12 rounded-xl shadow-lg border border-slate-200 animate-fadeIn print:shadow-none print:border-0 print:p-0 print:m-0 print:text-black">
            
            {/* Header section designed to look stunning with deep colors and classic bank typography */}
            <div className="border-b-4 border-[#1a252f] pb-4 print:pb-3 mb-4 print:mb-3 flex flex-col sm:flex-row justify-between items-start gap-4">
              <div>
                <div className="flex items-center gap-2 text-2xl print:text-xl font-black tracking-wider text-[#1a252f]">
                  <Coins className="w-8 h-8 print:w-6 print:h-6 text-[#3498db]" />
                  <span>SERIAL<span className="text-[#3498db]">TRACKER</span></span>
                </div>
                <h1 className="text-xl print:text-base font-bold text-slate-800 mt-1">Daily Cash Balancing & Audit Verification Certificate</h1>
                <p className="text-xs print:text-[10px] text-[#3498db] font-semibold mt-0.5 uppercase tracking-wider">Joint BDO & Loan Officer Dual-Signoff Protocol</p>
              </div>
              <div className="text-left sm:text-right">
                <div className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-300 px-3 py-1 rounded text-xs print:text-[10px] font-extrabold shadow-sm">
                  <CheckCircle2 className="w-4 h-4 print:w-3 h-3 text-emerald-600" />
                  <span>DUAL-SIGNATURE AUDIT SECURED</span>
                </div>
                <p className="text-xs print:text-[9px] font-mono text-slate-500 mt-2">
                  REF: CB-{selectedBalance.id}-{selectedBalance.date_checked.replace(/-/g, '')}-ST
                </p>
              </div>
            </div>

            {/* Three key numbers KPI summary - beautiful, high contrast blocks for print layout */}
            <div className="grid grid-cols-3 gap-4 mb-6 print:mb-4 bg-slate-50 p-4 print:p-3 rounded-lg border border-slate-200 print:bg-slate-100">
              <div className="border-r border-slate-200 pr-2">
                <span className="text-[10px] print:text-[9px] font-bold text-slate-500 uppercase tracking-wider block">1. Closing Cash (Yesterday)</span>
                <div className="text-xl print:text-lg font-black text-slate-900 font-mono mt-1">
                  ${selectedBalance.amount_yesterday.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
                <p className="text-[9px] print:text-[8px] text-slate-400 mt-0.5">Recorded by BDO</p>
              </div>
              <div className="border-r border-slate-200 px-2">
                <span className="text-[10px] print:text-[9px] font-bold text-slate-500 uppercase tracking-wider block">2. Recount Cash (Today)</span>
                <div className="text-xl print:text-lg font-black text-slate-900 font-mono mt-1">
                  ${selectedBalance.amount_today.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
                <p className="text-[9px] print:text-[8px] text-slate-400 mt-0.5">Verified by Loan Officer</p>
              </div>
              <div className="pl-2">
                <span className="text-[10px] print:text-[9px] font-bold text-slate-500 uppercase tracking-wider block">3. Audit Discrepancy Variance</span>
                {(() => {
                  const diff = selectedBalance.amount_today - selectedBalance.amount_yesterday;
                  const isBalanced = Math.abs(diff) < 0.01;
                  return (
                    <>
                      <div className={`text-xl print:text-lg font-black font-mono mt-1 ${isBalanced ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {diff >= 0 ? '+' : ''}${diff.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </div>
                      <p className={`text-[9px] print:text-[8px] font-bold uppercase ${isBalanced ? 'text-emerald-600' : 'text-rose-500'}`}>
                        {isBalanced ? 'Perfect Balance' : 'Discrepancy'}
                      </p>
                    </>
                  );
                })()}
              </div>
            </div>

            {/* Detailed Table Check list */}
            <h2 className="text-sm print:text-xs font-bold text-[#1a252f] mb-2 print:mb-1.5 uppercase tracking-wider border-b border-slate-300 pb-1">
              I. Formal Cash Box Audit Trail Details
            </h2>
            
            <div className="border border-slate-300 rounded-lg overflow-hidden mb-6 print:mb-4 shadow-xs">
              <table className="w-full text-left text-xs print:text-[11px] border-collapse">
                <tbody>
                  <tr className="border-b border-slate-200">
                    <td className="py-2.5 print:py-1.5 px-4 bg-slate-50 font-bold text-slate-600 w-1/3 border-r border-slate-200">Date of Inspection</td>
                    <td className="py-2.5 print:py-1.5 px-4 font-bold text-slate-800">{selectedBalance.date_checked}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="py-2.5 print:py-1.5 px-4 bg-slate-50 font-bold text-slate-600 border-r border-slate-200">BDO Checker (Individual 1)</td>
                    <td className="py-2.5 print:py-1.5 px-4 font-semibold text-slate-800">{selectedBalance.checked_by}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="py-2.5 print:py-1.5 px-4 bg-slate-50 font-bold text-slate-600 border-r border-slate-200">Loan Officer Verifier (Individual 2)</td>
                    <td className="py-2.5 print:py-1.5 px-4 font-semibold text-slate-800">{selectedBalance.verified_by || 'N/A'}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="py-2.5 print:py-1.5 px-4 bg-slate-50 font-bold text-slate-600 border-r border-slate-200">Closing Amount (Yesterday)</td>
                    <td className="py-2.5 print:py-1.5 px-4 font-mono font-bold text-slate-800">${selectedBalance.amount_yesterday.toFixed(2)}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="py-2.5 print:py-1.5 px-4 bg-slate-50 font-bold text-slate-600 border-r border-slate-200">Recount Amount (Today)</td>
                    <td className="py-2.5 print:py-1.5 px-4 font-mono font-bold text-slate-800">${selectedBalance.amount_today.toFixed(2)}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="py-2.5 print:py-1.5 px-4 bg-slate-50 font-bold text-slate-600 border-r border-slate-200">Net Variance</td>
                    <td className="py-2.5 print:py-1.5 px-4">
                      {(() => {
                        const diff = selectedBalance.amount_today - selectedBalance.amount_yesterday;
                        if (Math.abs(diff) < 0.01) {
                          return (
                            <span className="font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 px-3 py-0.5 rounded text-[10px] print:text-[9px] uppercase">
                              VERIFIED BALANCED
                            </span>
                          );
                        } else {
                          return (
                            <span className="font-bold text-rose-800 bg-rose-50 border border-rose-300 px-3 py-0.5 rounded text-[10px] print:text-[9px] uppercase">
                              VARIANCE WARNING: {diff > 0 ? 'SURPLUS' : 'SHORTAGE'} OF ${Math.abs(diff).toFixed(2)}
                            </span>
                          );
                        }
                      })()}
                    </td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="py-2.5 print:py-1.5 px-4 bg-slate-50 font-bold text-slate-600 border-r border-slate-200">Variance Explanation / Notes</td>
                    <td className="py-2.5 print:py-1.5 px-4 text-slate-700 italic bg-amber-50/10 leading-relaxed">
                      {selectedBalance.explanation ? selectedBalance.explanation : "No variance. The recount amount matches closing amount exactly, indicating zero missing cash."}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 print:py-1.5 px-4 bg-slate-50 font-bold text-slate-600 border-r border-slate-200 font-mono text-[10px]">SYSTEM SEAL TIMESTAMP</td>
                    {/* Exact user timezone stamp dynamically formatted */}
                    <td className="py-2.5 print:py-1.5 px-4 font-mono text-[11px] text-[#3498db] font-bold">
                      {formatSADateTime(selectedBalance.created_at)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Custom security stamp footer */}
            <div className="my-6 print:my-3.5 p-4 print:p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-[11px] print:text-[10px] text-slate-600 flex gap-3 items-start print:bg-slate-50">
              <FileText className="w-5 h-5 print:w-4 print:h-4 text-[#3498db] shrink-0 mt-0.5" />
              <div>
                <strong>Auditing & Compliance Declaration:</strong> This certificate represents an immutable system snapshot of the daily cash box status. Digitally signed and certified under consecutive-day protocol. Any post-submission changes will breach corporate security regulations.
              </div>
            </div>

            {/* Two Signature Blocks as explicitly requested */}
            <h2 className="text-sm print:text-xs font-bold text-[#1a252f] mb-3 print:mb-2 uppercase tracking-wider pt-1 border-b border-slate-300 pb-1">
              II. Authorized Dual-Signature Endorsements
            </h2>

            <div className="grid grid-cols-2 gap-8 pt-4 print:pt-2">
              {/* Signature Block 1: BDO */}
              <div className="text-center border-t-2 border-slate-400 pt-2">
                <div className="font-mono italic text-sm print:text-xs font-extrabold text-[#1a252f] h-8 flex items-center justify-center">
                  {selectedBalance.signature_bdo}
                </div>
                <div className="border-t border-dashed border-slate-300 pt-1 mt-1">
                  <p className="font-black text-[#1a252f] text-xs print:text-[10px] uppercase tracking-wide">Business Development Officer (BDO)</p>
                  <p className="text-[10px] print:text-[9px] text-slate-500 font-semibold">Name: {selectedBalance.checked_by}</p>
                  <p className="text-[9px] print:text-[8px] text-slate-400 mt-0.5">Certified Date: {selectedBalance.date_checked}</p>
                </div>
              </div>

              {/* Signature Block 2: Loan Officer */}
              <div className="text-center border-t-2 border-slate-400 pt-2">
                <div className="font-mono italic text-sm print:text-xs font-extrabold text-[#1a252f] h-8 flex items-center justify-center">
                  {selectedBalance.signature_lo}
                </div>
                <div className="border-t border-dashed border-slate-300 pt-1 mt-1">
                  <p className="font-black text-[#1a252f] text-xs print:text-[10px] uppercase tracking-wide">Loan Officer (LO)</p>
                  <p className="text-[10px] print:text-[9px] text-slate-500 font-semibold">Name: {selectedBalance.verified_by || 'N/A'}</p>
                  <p className="text-[9px] print:text-[8px] text-slate-400 mt-0.5">Certified Date: {selectedBalance.date_checked}</p>
                </div>
              </div>
            </div>

            {/* Footnote stamp */}
            <div className="mt-8 print:mt-4 text-center text-[10px] print:text-[9px] text-slate-400 font-mono tracking-wider">
              --- END OF AUDIT VERIFICATION CERTIFICATE CB-{selectedBalance.id} ---
            </div>

          </div>
        </div>
      )}

      {/* 4. EDIT CASH BALANCE MODAL */}
      {showEditModal && editTarget && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-2xl w-full p-6 space-y-4 my-8 animate-scaleIn">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <ShieldAlert className="w-6 h-6 text-blue-600" />
              <div>
                <h3 className="text-lg font-bold text-slate-900">Authorize Daily Cash Count Modification</h3>
                <p className="text-xs text-slate-500">Edit stored dual-verified record for {editTarget.date_checked}</p>
              </div>
            </div>

            <form onSubmit={handleConfirmEdit} className="space-y-4">
              {/* Compliance banner */}
              <div className="bg-blue-50 border border-blue-100 p-3.5 rounded-lg text-xs text-blue-800 space-y-1">
                <p className="font-bold text-blue-900">⚠️ Compliance Protocol: All records are kept.</p>
                <p className="leading-relaxed text-blue-700">
                  Modifying a daily cash count generates an immutable audit log entry. The previous values and signatures are permanently retained alongside your custom justification for security compliance.
                </p>
              </div>

              {/* Grid of form fields for Editing */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Checked By (BDO Name)</label>
                  <input
                    type="text"
                    value={editCheckedBy}
                    onChange={(e) => setEditCheckedBy(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:bg-white focus:ring-1 focus:ring-blue-500 outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Verified By (LO Name)</label>
                  <input
                    type="text"
                    value={editVerifiedBy}
                    onChange={(e) => setEditVerifiedBy(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:bg-white focus:ring-1 focus:ring-blue-500 outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Yesterday closing Cash ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editAmountYesterday}
                    onChange={(e) => setEditAmountYesterday(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:bg-white focus:ring-1 focus:ring-blue-500 outline-none font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Today recount Cash ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editAmountToday}
                    onChange={(e) => setEditAmountToday(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:bg-white focus:ring-1 focus:ring-blue-500 outline-none font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">BDO Signature Code</label>
                  <input
                    type="text"
                    value={editSignatureBdo}
                    onChange={(e) => setEditSignatureBdo(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:bg-white focus:ring-1 focus:ring-blue-500 outline-none font-mono italic"
                    placeholder="Must match BDO Name exactly"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">LO Signature Code</label>
                  <input
                    type="text"
                    value={editSignatureLo}
                    onChange={(e) => setEditSignatureLo(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:bg-white focus:ring-1 focus:ring-blue-500 outline-none font-mono italic"
                    placeholder="Must match LO Name exactly"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Variance Explanation / Audit Notes</label>
                <textarea
                  value={editExplanation}
                  onChange={(e) => setEditExplanation(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:bg-white focus:ring-1 focus:ring-blue-500 outline-none h-16"
                  placeholder="State the reason for any surplus, shortage or audit notes..."
                />
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-3">
                <div>
                  <label className="block text-xs font-bold text-rose-700 uppercase mb-1">
                    Superadmin password (Required to authorize)
                  </label>
                  <input
                    type="password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="w-full border border-rose-200 rounded-lg px-3 py-2 text-xs bg-rose-50/20 focus:bg-white focus:ring-1 focus:ring-rose-500 outline-none"
                    placeholder="Enter superadmin password"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Reason for Editing (Will be permanently stored)
                  </label>
                  <textarea
                    value={authReason}
                    onChange={(e) => setAuthReason(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:bg-white focus:ring-1 focus:ring-blue-500 outline-none h-16"
                    placeholder="Please explain the business justification for modifying this daily cash count..."
                    required
                  />
                </div>

                {authError && <p className="text-xs text-rose-600 font-bold">{authError}</p>}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setEditTarget(null);
                  }}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-xs font-bold shadow cursor-pointer flex items-center gap-1.5"
                >
                  {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. DELETE CASH BALANCE MODAL */}
      {showDeleteModal && deleteTarget && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4 animate-scaleIn">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <ShieldAlert className="w-6 h-6 text-rose-600" />
              <div>
                <h3 className="text-lg font-bold text-slate-900">Authorize Daily Cash Count Deletion</h3>
                <p className="text-xs text-slate-500">Soft-delete dual-verified record for {deleteTarget.date_checked}</p>
              </div>
            </div>

            <form onSubmit={handleConfirmDelete} className="space-y-4">
              {/* Compliance banner */}
              <div className="bg-rose-50 border border-rose-100 p-3.5 rounded-lg text-xs text-rose-800 space-y-1">
                <p className="font-bold text-rose-900">⚠️ Compliance Protocol: All records are kept.</p>
                <p className="leading-relaxed text-rose-700">
                  Deleting a record soft-deletes it from the active screen but preserves it securely in the system audit database for regulatory accountability. It cannot be permanently expunged.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-rose-700 uppercase mb-1">
                    Superadmin password (Required to authorize)
                  </label>
                  <input
                    type="password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="w-full border border-rose-200 rounded-lg px-3 py-2 text-xs bg-rose-50/20 focus:bg-white focus:ring-1 focus:ring-rose-500 outline-none"
                    placeholder="Enter superadmin password"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Reason for Deletion (Will be permanently stored)
                  </label>
                  <textarea
                    value={authReason}
                    onChange={(e) => setAuthReason(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:bg-white focus:ring-1 focus:ring-blue-500 outline-none h-20"
                    placeholder="Please explain the business justification for deleting this daily cash count..."
                    required
                  />
                </div>

                {authError && <p className="text-xs text-rose-600 font-bold">{authError}</p>}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteModal(false);
                    setDeleteTarget(null);
                  }}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-lg text-xs font-bold shadow cursor-pointer flex items-center gap-1.5"
                >
                  {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Confirm Deletion</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
