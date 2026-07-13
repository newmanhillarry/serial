import React from 'react';
import { FlashMessage } from '../types';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

interface FlashBannerProps {
  messages: FlashMessage[];
  onDismiss: (id: string) => void;
}

export const FlashBanner: React.FC<FlashBannerProps> = ({ messages, onDismiss }) => {
  if (messages.length === 0) return null;

  return (
    <div className="max-w-4xl mx-auto my-4 px-4 space-y-2 z-50 print:hidden">
      {messages.map((msg) => {
        let bgClass = 'bg-[#ffecb3] border-[#ffe082] text-[#856404]'; // Default yellow warning like style.css
        let Icon = AlertTriangle;

        if (msg.type === 'success') {
          bgClass = 'bg-emerald-100 border-emerald-300 text-emerald-900';
          Icon = CheckCircle2;
        } else if (msg.type === 'danger') {
          bgClass = 'bg-rose-100 border-rose-300 text-rose-900';
          Icon = XCircle;
        } else if (msg.type === 'info') {
          bgClass = 'bg-sky-100 border-sky-300 text-sky-900';
          Icon = Info;
        }

        return (
          <div
            key={msg.id}
            className={`flex items-center justify-between p-3.5 rounded-lg border shadow-sm transition-all duration-300 ${bgClass}`}
            role="alert"
          >
            <div className="flex items-center gap-3 font-medium text-sm">
              <Icon className="w-5 h-5 shrink-0" />
              <span>{msg.message}</span>
            </div>
            <button
              onClick={() => onDismiss(msg.id)}
              className="p-1 rounded hover:bg-black/10 transition-colors shrink-0 focus:outline-none"
              aria-label="Close message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
