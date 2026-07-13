import React from 'react';
import { X, ExternalLink, Image as ImageIcon } from 'lucide-react';

interface PhotoModalProps {
  imageUrl: string | null;
  serialNumber: string;
  onClose: () => void;
}

export const PhotoModal: React.FC<PhotoModalProps> = ({ imageUrl, serialNumber, onClose }) => {
  if (!imageUrl) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/85 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-[#1a252f] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-lg">
            <ImageIcon className="w-5 h-5 text-[#3498db]" />
            <span>Banknote Verification Photo: <code className="text-[#f1c40f] font-mono">{serialNumber}</code></span>
          </div>
          <button
            onClick={onClose}
            className="text-slate-300 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors focus:outline-none"
            aria-label="Close modal"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Image Display */}
        <div className="p-6 overflow-auto flex-1 flex items-center justify-center bg-slate-100 min-h-[300px]">
          <img
            src={imageUrl}
            alt={`Verification for ${serialNumber}`}
            className="max-w-full max-h-[65vh] object-contain rounded-lg shadow-lg border border-slate-300"
          />
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs text-slate-500">
          <span>High-Resolution Digital Vault Proof</span>
          <div className="flex gap-3">
            <a
              href={imageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#3498db] font-bold hover:underline flex items-center gap-1"
            >
              <span>Open Raw in New Tab</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              onClick={onClose}
              className="bg-slate-200 hover:bg-slate-300 text-slate-800 px-4 py-1.5 rounded font-bold transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
