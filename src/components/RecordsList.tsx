import React, { useState, useMemo, useEffect } from 'react';
import { User, MoneyRecord, ViewState } from '../types';
import { StorageService } from '../services/storage';
import { PhotoModal } from './PhotoModal';
import { 
  FileSpreadsheet, 
  Printer, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  Image as ImageIcon, 
  PlusCircle, 
  ShieldAlert, 
  DollarSign, 
  Eye
} from 'lucide-react';

interface RecordsListProps {
  currentUser: User;
  onNavigate: (view: ViewState, recordId?: number) => void;
  onShowFlash: (message: string, type: 'success' | 'danger' | 'warning' | 'info') => void;
  onRefreshNeeded: () => void;
}

export const RecordsList: React.FC<RecordsListProps> = ({
  currentUser,
  onNavigate,
  onShowFlash,
  onRefreshNeeded,
}) => {
  const [records, setRecords] = useState<MoneyRecord[]>(StorageService.getRecords());
  const [searchTerm, setSearchTerm] = useState('');
  const [photoFilter, setPhotoFilter] = useState<'all' | 'photo' | 'no-photo'>('all');
  const [creatorFilter, setCreatorFilter] = useState<string>('all');
  
  // State for image preview modal
  const [selectedPhoto, setSelectedPhoto] = useState<{ url: string; sn: string } | null>(null);
  const [deleteConfirmModal, setDeleteConfirmModal] = useState<{ id: number; serial: string } | null>(null);

  useEffect(() => {
    if (StorageService.getBackendMode() === 'flask') {
      StorageService.syncFromFlaskBackend().then(synced => {
        if (synced) setRecords(StorageService.getRecords());
      });
    }
  }, []);

  // Get unique creators for dropdown
  const creators = useMemo(() => {
    const set = new Set<string>();
    records.forEach(r => set.add(r.created_by_username));
    return Array.from(set);
  }, [records]);

  // Filtered records
  const filteredRecords = useMemo(() => {
    return records.filter(rec => {
      const matchesSearch = rec.serial_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            rec.created_by_username.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            rec.amount.toString().includes(searchTerm);
      const matchesPhoto = photoFilter === 'all' ||
                           (photoFilter === 'photo' && rec.image_url !== null) ||
                           (photoFilter === 'no-photo' && rec.image_url === null);
      const matchesCreator = creatorFilter === 'all' || rec.created_by_username === creatorFilter;
      return matchesSearch && matchesPhoto && matchesCreator;
    });
  }, [records, searchTerm, photoFilter, creatorFilter]);

  const handleDelete = (id: number, serial: string) => {
    if (currentUser.role !== 'SUPERADMIN') {
      onShowFlash('Unauthorized: Only SuperAdmins can delete records.', 'danger');
      return;
    }
    setDeleteConfirmModal({ id, serial });
  };

  const confirmDeleteRecord = async () => {
    if (!deleteConfirmModal) return;
    const { id, serial } = deleteConfirmModal;
    const res = await StorageService.deleteRecordAsync(id, currentUser);
    if (res.success) {
      onShowFlash(`Record '${serial}' deleted and logged in audit history.`, 'success');
      setRecords(StorageService.getRecords());
      onRefreshNeeded();
    } else {
      onShowFlash(res.error || 'Failed to delete record.', 'danger');
    }
    setDeleteConfirmModal(null);
  };

  const handleExportAuditExcel = () => {
    try {
      StorageService.exportAuditToExcel();
      onShowFlash('Audit History exported to Excel (.xlsx) successfully.', 'success');
    } catch {
      onShowFlash('Failed to export audit history.', 'danger');
    }
  };

  const handleExportRecordsExcel = () => {
    try {
      StorageService.exportRecordsToExcel();
      onShowFlash('Financial Records exported to Excel (.xlsx) successfully.', 'success');
    } catch {
      onShowFlash('Failed to export financial records.', 'danger');
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fadeIn pb-12">
      {/* Header Banner */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#2c3e50] flex items-center gap-2">
            <span>Financial Records</span>
            <span className="text-xs bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full font-mono border border-slate-200">
              {filteredRecords.length} / {records.length} items
            </span>
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Browse registered banknotes, audit amounts, and inspect digital photo proofs
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => onNavigate('new_record')}
            className="bg-[#3498db] hover:bg-[#2980b9] text-white px-4 py-2 rounded-lg font-bold text-sm shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Insert Record</span>
          </button>

          <button
            onClick={handleExportAuditExcel}
            className="bg-[#27ae60] hover:bg-[#219150] text-white px-4 py-2 rounded-lg font-bold text-sm shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
            title="Download full audit log to spreadsheet"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export Excel (Audit Log)</span>
          </button>

          <button
            onClick={handleExportRecordsExcel}
            className="bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-2 rounded-lg font-bold text-xs shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
            title="Download this table to Excel"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span className="hidden sm:inline">Records Table</span>
          </button>

          <button
            onClick={() => onNavigate('print_report')}
            className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-lg font-bold text-sm shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Export PDF / Print</span>
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search serials, amounts, or creators..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3498db] transition-all"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Filter className="w-4 h-4 text-slate-400" />
            <span>Photo Proof:</span>
            <select
              value={photoFilter}
              onChange={(e) => setPhotoFilter(e.target.value as any)}
              className="bg-slate-50 border border-slate-300 rounded px-2.5 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#3498db]"
            >
              <option value="all">All Records</option>
              <option value="photo">With Photo</option>
              <option value="no-photo">No Photo</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <span>Creator:</span>
            <select
              value={creatorFilter}
              onChange={(e) => setCreatorFilter(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded px-2.5 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#3498db]"
            >
              <option value="all">All Creators</option>
              {creators.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Records Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-[#ecf0f1] text-[#2c3e50] border-b border-slate-300 font-bold">
                <th className="p-4 w-32">Photo</th>
                <th className="p-4">Serial Number</th>
                <th className="p-4">Amount ($)</th>
                <th className="p-4">Created By</th>
                <th className="p-4">Created At (UTC)</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecords.length > 0 ? (
                filteredRecords.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50/80 transition-colors group">
                    {/* Photo Proof */}
                    <td className="p-4">
                      {record.image_url ? (
                        <button
                          onClick={() => setSelectedPhoto({ url: record.image_url!, sn: record.serial_number })}
                          className="flex items-center gap-1.5 text-[#3498db] font-bold hover:text-[#2980b9] hover:underline transition-all text-xs bg-sky-50 px-2.5 py-1.5 rounded border border-sky-200 group-hover:bg-sky-100 cursor-pointer"
                        >
                          <ImageIcon className="w-4 h-4 shrink-0" />
                          <span>View Photo</span>
                        </button>
                      ) : (
                        <span className="text-slate-400 text-xs italic flex items-center gap-1">
                          <span>No photo upload</span>
                        </span>
                      )}
                    </td>

                    {/* Serial Number */}
                    <td className="p-4">
                      <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded border border-slate-200 text-xs tracking-wider">
                        {record.serial_number}
                      </span>
                    </td>

                    {/* Amount */}
                    <td className="p-4 font-mono font-extrabold text-emerald-700">
                      ${record.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>

                    {/* Created By */}
                    <td className="p-4">
                      <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                        <span className="w-2 h-2 rounded-full bg-[#3498db]" />
                        <span>{record.created_by_username}</span>
                      </div>
                    </td>

                    {/* Timestamp */}
                    <td className="p-4 text-slate-500 text-xs font-mono">
                      {new Date(record.created_at).toLocaleString([], {
                        year: 'numeric',
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>

                    {/* Actions */}
                    <td className="p-4 text-right">
                      {currentUser.role === 'SUPERADMIN' ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => onNavigate('edit_record', record.id)}
                            className="bg-[#3498db] hover:bg-[#2980b9] text-white px-3 py-1.5 rounded text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
                            title="Edit Serial Number or Amount"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          <button
                            onClick={() => handleDelete(record.id, record.serial_number)}
                            className="bg-[#e74c3c] hover:bg-[#c0392b] text-white px-3 py-1.5 rounded text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
                            title="Permanently Delete Record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-xs font-semibold bg-slate-100 px-2.5 py-1 rounded border border-slate-200">
                          View Only
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400 italic">
                    No financial records match your search criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Photo Modal Preview */}
      {selectedPhoto && (
        <PhotoModal
          imageUrl={selectedPhoto.url}
          serialNumber={selectedPhoto.sn}
          onClose={() => setSelectedPhoto(null)}
        />
      )}

      {/* Delete Record Confirmation Modal */}
      {deleteConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 text-rose-600 mb-4">
              <div className="p-3 bg-rose-100 rounded-xl">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Confirm Deletion</h3>
                <p className="text-xs text-slate-500">Permanent action logged in audit history</p>
              </div>
            </div>
            
            <p className="text-sm text-slate-700 mb-6 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              Are you absolutely sure you want to delete Serial Number <strong className="text-slate-900 font-mono font-bold">"{deleteConfirmModal.serial}"</strong>? This action will permanently remove the record and add an audit trail entry.
            </p>

            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setDeleteConfirmModal(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm rounded-xl transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteRecord}
                className="px-4 py-2 bg-[#e74c3c] hover:bg-[#c0392b] text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Yes, Delete Record</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
