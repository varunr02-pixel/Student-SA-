import React, { useState } from 'react';
import { Megaphone, Pin, Plus, Trash2 } from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { Notice } from '../../types';
import { getTodayISO } from '../../utils';

export function NoticesTab() {
  const { notices, batches, addNotice, deleteNotice } = useAcademy();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState<Notice['type']>('Holiday');
  const [targetBatchId, setTargetBatchId] = useState('ALL');
  const [date, setDate] = useState(getTodayISO);
  const [pinned, setPinned] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    addNotice({
      title: title.trim(),
      message: message.trim(),
      type,
      targetBatchId,
      date,
      pinned,
    });
    setTitle('');
    setMessage('');
    setPinned(false);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Notice &amp; Holiday Board</h2>
        <p className="text-sm text-slate-500">
          Post academy-wide holidays, PTM dates, or batch-specific exam alerts. Updates immediately appear in the Student Portal.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4 shadow-xs">
        <div className="grid sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notice Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Republic Day Holiday / Unit Test Schedule"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as Notice['type'])}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
            >
              <option value="Holiday">Holiday</option>
              <option value="Exam">Exam</option>
              <option value="PTM">PTM</option>
              <option value="General">General</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Target Audience</label>
            <select
              value={targetBatchId}
              onChange={(e) => setTargetBatchId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
            >
              <option value="ALL">All Students</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-4 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Message *</label>
            <input
              type="text"
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write clear announcement details..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Event / Notice Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
              <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
              Pin top
            </label>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Post
            </button>
          </div>
        </div>
      </form>

      <div className="space-y-3">
        {notices.map((n) => {
          const targetLabel =
            n.targetBatchId === 'ALL'
              ? 'All Students'
              : batches.find((b) => b.id === n.targetBatchId)?.name || 'Batch';
          return (
            <div key={n.id} className="bg-white p-4 rounded-2xl border border-slate-200 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-700">
                    <Megaphone className="w-3 h-3" />
                    {n.type}
                  </span>
                  <span className="text-xs font-medium text-slate-500">Target: {targetLabel}</span>
                  <span className="text-xs text-slate-400">· {n.date}</span>
                  {n.pinned && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full">
                      <Pin className="w-3 h-3" /> Pinned
                    </span>
                  )}
                </div>
                <h4 className="font-bold text-slate-900">{n.title}</h4>
                <p className="text-sm text-slate-600">{n.message}</p>
              </div>
              <button
                onClick={() => deleteNotice(n.id)}
                className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                title="Delete notice"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
