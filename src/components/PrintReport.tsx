import React from 'react';
import { StorageService } from '../services/storage';
import { ViewState } from '../types';
import { Printer, ArrowLeft, ShieldCheck, BarChart3 } from 'lucide-react';

interface PrintReportProps {
  onNavigate: (view: ViewState) => void;
}

export const PrintReport: React.FC<PrintReportProps> = ({ onNavigate }) => {
  const records = StorageService.getRecords();
  const audits = StorageService.getAudits();
  const totalAmount = records.reduce((acc, r) => acc + Number(r.amount), 0);

  const handlePrint = () => {
    // For iframe printing support, focus the window explicitly before printing
    window.focus();
    window.print();
  };

  return (
    <div className="max-w-4xl mx-auto my-6 bg-white p-8 sm:p-12 rounded-xl shadow-lg border border-slate-200 animate-fadeIn print:shadow-none print:border-0 print:p-0 print:m-0">
      {/* Non-printable action header */}
      <div className="flex justify-between items-center mb-8 pb-4 border-b border-slate-200 print:hidden">
        <button
          onClick={() => onNavigate('records')}
          className="text-[#3498db] hover:text-[#2980b9] font-bold text-sm flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Records</span>
        </button>
        <button
          onClick={handlePrint}
          className="bg-[#27ae60] hover:bg-[#219150] text-white px-5 py-2.5 rounded-lg font-bold text-sm shadow-md transition-all flex items-center gap-2 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Print / Save as PDF</span>
        </button>
      </div>

      {/* Printable Report Header */}
      <div className="border-b-2 border-[#1a252f] pb-6 mb-6 flex justify-between items-start">
        <div>
          <div className="flex items-center gap-2 text-2xl font-black tracking-wider text-[#1a252f]">
            <BarChart3 className="w-8 h-8 text-[#3498db]" />
            <span>SERIAL<span className="text-[#3498db]">TRACKER</span></span>
          </div>
          <h1 className="text-xl font-bold text-slate-800 mt-2">Official Financial & Audit Verification Report</h1>
          <p className="text-xs text-slate-500 mt-0.5">Generated on: {new Date().toLocaleString()}</p>
        </div>
        <div className="text-right">
          <div className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 px-3 py-1 rounded text-xs font-bold border border-emerald-300">
            <ShieldCheck className="w-4 h-4" />
            <span>ENTERPRISE AUDIT CERTIFIED</span>
          </div>
          <p className="text-xs font-mono text-slate-500 mt-2">REF: {Math.random().toString(36).substring(2, 10).toUpperCase()}-ST</p>
        </div>
      </div>

      {/* KPI Summary Table */}
      <div className="grid grid-cols-3 gap-4 mb-8 bg-slate-50 p-4 rounded-lg border border-slate-200">
        <div>
          <span className="text-xs font-bold text-slate-500 uppercase">Total Active Notes</span>
          <div className="text-xl font-extrabold text-slate-900 font-mono mt-0.5">{records.length}</div>
        </div>
        <div>
          <span className="text-xs font-bold text-slate-500 uppercase">Total Tracked Value</span>
          <div className="text-xl font-extrabold text-emerald-700 font-mono mt-0.5">
            ${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div>
          <span className="text-xs font-bold text-slate-500 uppercase">Audit Log Count</span>
          <div className="text-xl font-extrabold text-purple-700 font-mono mt-0.5">{audits.length}</div>
        </div>
      </div>

      {/* Active Records Table */}
      <h2 className="text-lg font-bold text-[#1a252f] mb-3 border-l-4 border-[#3498db] pl-2">1. Registered Banknotes & Serials</h2>
      <table className="w-full text-left text-xs border-collapse mb-8">
        <thead>
          <tr className="bg-[#ecf0f1] text-[#2c3e50] border-b-2 border-slate-300 font-bold">
            <th className="py-2.5 px-3">#</th>
            <th className="py-2.5 px-3">Serial Number</th>
            <th className="py-2.5 px-3">Amount ($)</th>
            <th className="py-2.5 px-3">Created By</th>
            <th className="py-2.5 px-3">Timestamp (UTC)</th>
            <th className="py-2.5 px-3">Photo Proof</th>
          </tr>
        </thead>
        <tbody>
          {records.map((r, idx) => (
            <tr key={r.id} className="border-b border-slate-200 hover:bg-slate-50">
              <td className="py-2 px-3 font-mono text-slate-400">{idx + 1}</td>
              <td className="py-2 px-3 font-mono font-bold text-slate-900">{r.serial_number}</td>
              <td className="py-2 px-3 font-mono text-emerald-700 font-bold">${r.amount.toFixed(2)}</td>
              <td className="py-2 px-3">{r.created_by_username}</td>
              <td className="py-2 px-3 text-slate-600">{new Date(r.created_at).toLocaleString()}</td>
              <td className="py-2 px-3">
                {r.image_url ? (
                  <span className="text-emerald-600 font-bold">Attached</span>
                ) : (
                  <span className="text-slate-400">None</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Audit History Table */}
      <h2 className="text-lg font-bold text-[#1a252f] mb-3 border-l-4 border-[#e74c3c] pl-2">2. Security Audit Trail (Updates & Deletions)</h2>
      <table className="w-full text-left text-xs border-collapse mb-10">
        <thead>
          <tr className="bg-[#ecf0f1] text-[#2c3e50] border-b-2 border-slate-300 font-bold">
            <th className="py-2.5 px-3">Action</th>
            <th className="py-2.5 px-3">Target SN</th>
            <th className="py-2.5 px-3">New SN</th>
            <th className="py-2.5 px-3">Old Amt</th>
            <th className="py-2.5 px-3">New Amt</th>
            <th className="py-2.5 px-3">Changed By</th>
            <th className="py-2.5 px-3">Timestamp</th>
          </tr>
        </thead>
        <tbody>
          {audits.map((a) => (
            <tr key={a.audit_id} className="border-b border-slate-200 hover:bg-slate-50">
              <td className="py-2 px-3">
                <span className={`font-bold px-1.5 py-0.5 rounded text-[10px] uppercase ${a.action === 'DELETE' ? 'bg-rose-100 text-rose-800' : 'bg-sky-100 text-sky-800'}`}>
                  {a.action}
                </span>
              </td>
              <td className="py-2 px-3 font-mono text-slate-800">{a.old_serial}</td>
              <td className="py-2 px-3 font-mono text-slate-600">{a.new_serial || '—'}</td>
              <td className="py-2 px-3 font-mono text-slate-600">${a.old_amount.toFixed(2)}</td>
              <td className="py-2 px-3 font-mono text-emerald-700 font-bold">{a.new_amount ? `$${a.new_amount.toFixed(2)}` : '—'}</td>
              <td className="py-2 px-3 font-semibold">{a.changed_by_username}</td>
              <td className="py-2 px-3 text-slate-500">{new Date(a.changed_at).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Signature Footer */}
      <div className="pt-8 border-t border-slate-300 flex justify-between items-end text-xs text-slate-500">
        <div>
          <p className="font-bold text-slate-700">SerialTracker Enterprise System</p>
          <p>Confidential Financial & Serial Tracking Log</p>
        </div>
        <div className="text-center w-48 border-t border-slate-400 pt-2">
          <p className="font-semibold text-slate-800">Authorized Supervisor Signature</p>
          <p className="text-[10px] text-slate-400">Date: ____/____/________</p>
        </div>
      </div>
    </div>
  );
};
