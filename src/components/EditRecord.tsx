import React, { useState, useEffect } from 'react';
import { User, MoneyRecord, ViewState } from '../types';
import { StorageService } from '../services/storage';
import { Edit, AlertTriangle, ArrowLeft, Check, X, ShieldAlert } from 'lucide-react';

interface EditRecordProps {
  currentUser: User;
  recordId: number | null;
  onNavigate: (view: ViewState) => void;
  onShowFlash: (message: string, type: 'success' | 'danger' | 'warning' | 'info') => void;
}

export const EditRecord: React.FC<EditRecordProps> = ({
  currentUser,
  recordId,
  onNavigate,
  onShowFlash,
}) => {
  const [record, setRecord] = useState<MoneyRecord | null>(null);
  const [serialNumber, setSerialNumber] = useState('');
  const [amount, setAmount] = useState('');

  useEffect(() => {
    if (currentUser.role !== 'SUPERADMIN') {
      onShowFlash('Access Denied: Only SuperAdmins can edit records.', 'danger');
      onNavigate('records');
      return;
    }

    if (!recordId) {
      onNavigate('records');
      return;
    }

    const rec = StorageService.getRecords().find(r => Number(r.id) === Number(recordId) || String(r.id) === String(recordId));
    if (!rec) {
      onShowFlash('Record not found.', 'danger');
      onNavigate('records');
      return;
    }

    setRecord(rec);
    setSerialNumber(rec.serial_number);
    setAmount(rec.amount.toString());
  }, [recordId, currentUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!record) return;
    if (!serialNumber.trim() || !amount) {
      onShowFlash('Please provide both Serial Number and Amount.', 'warning');
      return;
    }

    const res = await StorageService.updateRecordAsync(record.id, serialNumber.trim(), parseFloat(amount), currentUser);
    if (res.success) {
      onShowFlash('Record successfully updated and logged in Audit History.', 'success');
      onNavigate('records');
    } else {
      onShowFlash(res.error || 'Update failed.', 'danger');
    }
  };

  if (!record) return null;

  return (
    <div className="max-w-xl mx-auto my-6 px-4 animate-fadeIn pb-12">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-lg p-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-6">
          <h2 className="text-2xl font-extrabold text-[#2c3e50] flex items-center gap-2">
            <Edit className="w-6 h-6 text-[#3498db]" />
            <span>Edit Money Record</span>
          </h2>
          <span className="bg-[#e74c3c] text-white px-3 py-1 rounded-md text-xs font-black tracking-wider uppercase shadow-2xs">
            SUPERADMIN ONLY
          </span>
        </div>

        {/* Notice Banner matching #fff3cd yellow */}
        <div className="bg-[#fff3cd] border border-[#ffeeba] text-[#856404] p-4 rounded-xl mb-6 text-xs flex items-start gap-3 shadow-2xs">
          <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <strong className="block text-sm mb-0.5">Audit Trail Notice:</strong>
            Any changes made to the Serial Number or Amount will be automatically logged in the official Security Audit Trail table with your username and timestamp.
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="serial_number" className="block text-sm font-bold text-slate-700 mb-1.5">
              Serial Number
            </label>
            <input
              type="text"
              id="serial_number"
              value={serialNumber}
              onChange={(e) => setSerialNumber(e.target.value)}
              required
              className="w-full px-4 py-2.5 border-2 border-slate-300 rounded-xl text-slate-900 font-mono focus:outline-none focus:border-[#3498db] transition-all font-bold tracking-wider"
            />
            <p className="text-xs text-slate-500 mt-1">
              Serial numbers must remain unique across the system.
            </p>
          </div>

          <div>
            <label htmlFor="amount" className="block text-sm font-bold text-slate-700 mb-1.5">
              Amount ($)
            </label>
            <div className="relative">
              <span className="absolute left-4 top-2.5 font-bold text-slate-400">$</span>
              <input
                type="number"
                id="amount"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="w-full pl-8 pr-4 py-2.5 border-2 border-slate-300 rounded-xl text-slate-900 font-mono focus:outline-none focus:border-[#3498db] transition-all font-bold text-lg"
              />
            </div>
          </div>

          {/* Buttons matching edit_record.html */}
          <div className="pt-4 flex flex-col sm:flex-row gap-3">
            <button
              type="submit"
              className="flex-1 bg-[#3498db] hover:bg-[#2980b9] text-white py-3 rounded-xl font-bold text-base shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Check className="w-5 h-5" />
              <span>Update and Log Change</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('records')}
              className="flex-1 bg-[#95a5a6] hover:bg-[#7f8c8d] text-white py-3 rounded-xl font-bold text-base shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <X className="w-5 h-5" />
              <span>Cancel</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
