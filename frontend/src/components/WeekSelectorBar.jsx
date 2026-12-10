import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  getMondayOfWeek,
  getWeekRangeFromDate,
  getWeekRelationTag,
  shiftWeekISO,
} from '../utils';

export function WeekSelectorBar({ mondayISO, onChangeMonday }) {
  const week = getWeekRangeFromDate(mondayISO);
  const tag = getWeekRelationTag(week.start);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Prev Week Arrow */}
      <button
        type="button"
        onClick={() => onChangeMonday(shiftWeekISO(week.start, -1))}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-sky-50 hover:border-sky-300 text-xs font-semibold text-slate-700 cursor-pointer"
        title="Previous Week (Mon–Sat)"
      >
        <ChevronLeft className="w-4 h-4" />
        <span className="hidden sm:inline">Prev</span>
      </button>

      {/* Calendar Picker (Any date snaps strictly to Monday–Saturday) */}
      <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-sky-300 bg-white text-xs font-semibold text-slate-800 cursor-pointer">
        <Calendar className="w-3.5 h-3.5 text-sky-600 shrink-0" />
        <input
          type="date"
          value={week.start}
          onChange={(e) => {
            if (e.target.value) onChangeMonday(getMondayOfWeek(e.target.value));
          }}
          className="bg-transparent outline-none text-xs font-semibold text-slate-800 cursor-pointer"
          aria-label="Pick week starting Monday"
        />
      </label>

      {/* Next Week Arrow */}
      <button
        type="button"
        onClick={() => onChangeMonday(shiftWeekISO(week.start, 1))}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-sky-50 hover:border-sky-300 text-xs font-semibold text-slate-700 cursor-pointer"
        title="Next Week (Mon–Sat)"
      >
        <span className="hidden sm:inline">Next</span>
        <ChevronRight className="w-4 h-4" />
      </button>

      {/* Locked Mon-Sat Range Pill */}
      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs font-bold">
        {week.label}
        {tag && (
          <span className="px-2 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-bold">
            {tag}
          </span>
        )}
      </span>
    </div>
  );
}
