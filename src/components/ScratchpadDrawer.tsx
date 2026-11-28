import React from "react";
import { X, Eraser } from "lucide-react";

interface ScratchpadDrawerProps {
  open: boolean;
  onClose: () => void;
  notes: string;
  onChange: (val: string) => void;
}

export const ScratchpadDrawer: React.FC<ScratchpadDrawerProps> = ({
  open,
  onClose,
  notes,
  onChange,
}) => {
  if (!open) return null;

  return (
    <div className="fixed right-6 bottom-20 z-50 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden">
      <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
          Exam Scratchpad (Alt+V)
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChange("")}
            title="Clear scratchpad"
            className="p-1 rounded text-slate-500 hover:text-rose-600 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            <Eraser className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close scratchpad"
            className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      <div className="p-3">
        <textarea
          value={notes}
          onChange={(e) => onChange(e.target.value)}
          rows={7}
          placeholder="Jot down syllogism arrows (A -> B), intermediate tax totals, or M T W Th F slots..."
          className="w-full text-xs font-mono bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
        />
      </div>
    </div>
  );
};
