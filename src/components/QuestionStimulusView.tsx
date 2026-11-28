import React from "react";
import { UCATQuestion } from "../types/ucat";

interface QuestionStimulusViewProps {
  question: UCATQuestion;
  compact?: boolean;
}

export const QuestionStimulusView: React.FC<QuestionStimulusViewProps> = ({
  question,
  compact = false,
}) => {
  return (
    <div className="space-y-4">
      {question.passageTitle && (
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {question.passageTitle}
          </h3>
          <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-400">
            {question.subtest}
          </span>
        </div>
      )}

      <p
        className={`${
          compact ? "text-xs leading-relaxed" : "text-sm leading-relaxed"
        } text-slate-700 dark:text-slate-300 whitespace-pre-line`}
      >
        {question.stimulus}
      </p>

      {question.table && (
        <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden bg-white dark:bg-slate-950">
          <div className="px-3 py-2 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200">
            {question.table.title}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
                  {question.table.headers.map((h, idx) => (
                    <th
                      key={idx}
                      className="px-3 py-2 font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {question.table.rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className="border-b last:border-b-0 border-slate-100 dark:border-slate-800/70 odd:bg-white even:bg-slate-50/50 dark:odd:bg-slate-950 dark:even:bg-slate-900/40"
                  >
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="px-3 py-2 text-slate-800 dark:text-slate-200 whitespace-nowrap tabular-nums"
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {question.table.footnote && (
            <div className="px-3 py-1.5 text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-200 dark:border-slate-800">
              {question.table.footnote}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
