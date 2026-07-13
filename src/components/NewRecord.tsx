import React, { useState, useRef } from 'react';
import { User, ViewState } from '../types';
import { StorageService } from '../services/storage';
import { PlusCircle, UploadCloud, X, Check, ArrowLeft, Image as ImageIcon, AlertCircle } from 'lucide-react';

interface NewRecordProps {
  currentUser: User;
  onNavigate: (view: ViewState) => void;
  onShowFlash: (message: string, type: 'success' | 'danger' | 'warning' | 'info') => void;
}

export const NewRecord: React.FC<NewRecordProps> = ({
  currentUser,
  onNavigate,
  onShowFlash,
}) => {
  const [serialNumber, setSerialNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onShowFlash('Please upload a valid image file (PNG, JPG, JPEG, WEBP).', 'warning');
      return;
    }

    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      setImageUrl(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    handleFileChange(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serialNumber.trim() || !amount) {
      onShowFlash('Please provide both a Serial Number and an Amount.', 'warning');
      return;
    }

    const res = await StorageService.insertRecordAsync(serialNumber.trim(), parseFloat(amount), imageFile, currentUser);
    if (res.success) {
      onShowFlash(`Record '${serialNumber.trim()}' added successfully.`, 'success');
      onNavigate('records');
    } else {
      onShowFlash(res.error || 'Serial number already exists!', 'danger');
    }
  };

  return (
    <div className="max-w-xl mx-auto my-6 px-4 animate-fadeIn pb-12">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-lg p-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-6">
          <div>
            <h2 className="text-2xl font-extrabold text-[#2c3e50] flex items-center gap-2">
              <PlusCircle className="w-7 h-7 text-[#27ae60]" />
              <span>Insert New Record</span>
            </h2>
            <p className="text-slate-500 text-xs mt-1">
              Add new verified banknote serial numbers and photo evidence
            </p>
          </div>
          <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-xs font-bold border border-slate-200">
            {currentUser.username}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Serial Number */}
          <div>
            <label htmlFor="serial_number" className="block text-sm font-bold text-slate-700 mb-1.5 flex items-center justify-between">
              <span>Serial Number <span className="text-[#e74c3c]">*</span></span>
              <span className="text-xs font-normal text-slate-400">Must be unique</span>
            </label>
            <input
              type="text"
              id="serial_number"
              name="serial_number"
              value={serialNumber}
              onChange={(e) => setSerialNumber(e.target.value)}
              placeholder="e.g. SN-ZIM-2024-88392A"
              required
              autoFocus
              className="w-full px-4 py-2.5 border-2 border-slate-300 rounded-xl text-slate-900 font-mono placeholder-slate-400 focus:outline-none focus:border-[#3498db] transition-all font-bold tracking-wider"
            />
            <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>Serial numbers are checked across all user records to prevent duplicates.</span>
            </p>
          </div>

          {/* Amount */}
          <div>
            <label htmlFor="amount" className="block text-sm font-bold text-slate-700 mb-1.5">
              Amount ($) <span className="text-[#e74c3c]">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-4 top-2.5 font-bold text-slate-400">$</span>
              <input
                type="number"
                id="amount"
                name="amount"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                required
                className="w-full pl-8 pr-4 py-2.5 border-2 border-slate-300 rounded-xl text-slate-900 font-mono placeholder-slate-400 focus:outline-none focus:border-[#3498db] transition-all font-bold text-lg"
              />
            </div>
          </div>

          {/* Upload Photo (Drag & Drop + Click) */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5 flex items-center justify-between">
              <span>Upload Photo Evidence (Optional)</span>
              <span className="text-xs font-normal text-slate-400">PNG, JPG, WEBP</span>
            </label>

            {imageUrl ? (
              <div className="relative border-2 border-emerald-300 bg-emerald-50/50 rounded-xl p-4 text-center">
                <button
                  type="button"
                  onClick={() => setImageUrl(null)}
                  className="absolute top-2 right-2 bg-rose-600 hover:bg-rose-700 text-white p-1 rounded-full shadow-md transition-colors"
                  title="Remove Image"
                >
                  <X className="w-4 h-4" />
                </button>
                <img
                  src={imageUrl}
                  alt="Uploaded proof"
                  className="max-h-48 mx-auto rounded-lg shadow-sm border border-emerald-200 object-contain mb-2"
                />
                <span className="text-xs font-bold text-emerald-800 flex items-center justify-center gap-1">
                  <Check className="w-4 h-4" />
                  <span>Photo Proof Attached Successfully</span>
                </span>
              </div>
            ) : (
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center ${
                  isDragging
                    ? 'border-[#3498db] bg-sky-50 scale-[1.01]'
                    : 'border-slate-300 bg-slate-50 hover:bg-slate-100 hover:border-slate-400'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e.target.files?.[0])}
                  className="hidden"
                />
                <div className="w-12 h-12 bg-white rounded-full shadow-sm flex items-center justify-center text-[#3498db] mb-3 border border-slate-200">
                  <UploadCloud className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-slate-700">
                  Click to choose file or drag and drop here
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Supports instant local image verification without server upload lag
                </p>
              </div>
            )}
          </div>

          {/* Action Buttons matching new_record.html btn-success and btn-danger */}
          <div className="pt-4 flex flex-col sm:flex-row gap-3">
            <button
              type="submit"
              className="flex-1 bg-[#27ae60] hover:bg-[#219150] active:bg-[#1e8449] text-white py-3 rounded-xl font-bold text-base shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Check className="w-5 h-5" />
              <span>Save Record</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('records')}
              className="flex-1 bg-[#e74c3c] hover:bg-[#c0392b] active:bg-[#a93226] text-white py-3 rounded-xl font-bold text-base shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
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
