import React from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, Shield } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';

export const DemoBanner: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { db, resetDemo } = useData();
  const { showToast } = useToast();

  if (!db.settings.demoBannerVisible) return null;

  return (
    <div className="border-b border-[#1E3A8A] bg-[#172554] text-white">
      <div
        className={`mx-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 text-xs ${
          compact ? 'max-w-full py-1.5' : 'max-w-7xl py-2'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded bg-[#F59E0B] px-1.5 py-0.5 text-[10px] font-bold text-[#0F172A]">
            <Shield className="h-3 w-3" />
            DEMO MODE
          </span>
          <span className="text-white/90">
            Interactive sales demo by <strong className="font-semibold text-white">iWAAT</strong> — seeded data persists locally in your browser (not connected to a live backend).
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="font-semibold text-[#93C5FD] underline-offset-2 hover:text-white hover:underline">
            Switch demo role
          </Link>
          <button
            type="button"
            onClick={() => {
              resetDemo();
              showToast('Demo data reset', 'info', 'All batches, classes, attempts, and settings restored to initial seed.');
            }}
            className="inline-flex items-center gap-1 font-medium text-white/80 hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            Reset demo
          </button>
        </div>
      </div>
    </div>
  );
};
