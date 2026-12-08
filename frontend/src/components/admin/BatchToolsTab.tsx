import React, { useState } from 'react';
import { Calendar, History, Layers, ShieldCheck } from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { formatCurrency } from '../../utils';
import { TimetableTab } from './TimetableTab';

export function BatchToolsTab() {
  const { batches, auditLogs, bulkGenerateBatchFees } = useAcademy();
  const [subTab, setSubTab] = useState<'timetable' | 'bulk-fees' | 'audit'>('timetable');

  // Bulk Fee Generator
  const [bulkBatchId, setBulkBatchId] = useState(batches[0]?.id || '');
  const [bulkTitle, setBulkTitle] = useState('January 2027 Tuition Fee');
  const [bulkAmount, setBulkAmount] = useState(String(batches[0]?.defaultFee || 3000));
  const [bulkDueDate, setBulkDueDate] = useState('2027-01-10');
  const [bulkMsg, setBulkMsg] = useState('');

  const handleBulkGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const count = bulkGenerateBatchFees({
      batchId: bulkBatchId,
      title: bulkTitle.trim(),
      grossAmount: Number(bulkAmount) || 0,
      dueDate: bulkDueDate,
    });
    setBulkMsg(`Generated ${count} installment(s) with each student's concession applied.`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Batch Tools &amp; Global Audit Log</h2>
          <p className="text-sm text-slate-500">
            Manage batch-wide timetables, generate monthly fees for an entire batch, or inspect the payment audit ledger.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSubTab('timetable')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              subTab === 'timetable' ? 'bg-sky-600 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            <Calendar className="w-4 h-4" />
            Batch Timetables
          </button>
          <button
            onClick={() => setSubTab('bulk-fees')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              subTab === 'bulk-fees' ? 'bg-sky-600 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            <Layers className="w-4 h-4" />
            Batch Bulk Fees
          </button>
          <button
            onClick={() => setSubTab('audit')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              subTab === 'audit' ? 'bg-sky-700 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            <History className="w-4 h-4" />
            Fee Audit Log ({auditLogs.length})
          </button>
        </div>
      </div>

      {subTab === 'timetable' && <TimetableTab />}

      {subTab === 'bulk-fees' && (
        <form
          onSubmit={handleBulkGenerate}
          className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4 shadow-xs"
        >
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-700">
            <Layers className="w-4 h-4" />
            1-Click Batch Monthly Fee Generator
          </div>
          <p className="text-xs text-slate-500">
            Creates the fee installment inside every student&apos;s profile in the selected batch, automatically subtracting each student&apos;s concession.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Batch</label>
              <select
                value={bulkBatchId}
                onChange={(e) => {
                  const b = batches.find((x) => x.id === e.target.value);
                  setBulkBatchId(e.target.value);
                  if (b) setBulkAmount(String(b.defaultFee));
                }}
                className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs font-medium outline-none bg-white"
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Installment Title</label>
              <input
                type="text"
                required
                value={bulkTitle}
                onChange={(e) => setBulkTitle(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Gross Amount (₹)</label>
              <input
                type="number"
                required
                value={bulkAmount}
                onChange={(e) => setBulkAmount(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Due Date</label>
              <input
                type="date"
                required
                value={bulkDueDate}
                onChange={(e) => setBulkDueDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs outline-none"
              />
            </div>
          </div>
          {bulkMsg && <div className="text-xs text-emerald-700 font-semibold">{bulkMsg}</div>}
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
            >
              Generate Fees for Batch
            </button>
          </div>
        </form>
      )}

      {subTab === 'audit' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 bg-sky-700 text-white flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <ShieldCheck className="w-4 h-4 text-orange-300 shrink-0" />
              <span>Fee Confirmation Audit Log (Locked / Immutable Ledger)</span>
            </div>
            <span className="text-xs text-sky-100">Admin-only visibility</span>
          </div>

          {/* Mobile Audit Log Cards */}
          <div className="md:hidden divide-y divide-slate-100">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-slate-900 truncate">{log.studentName}</div>
                    <div className="text-xs text-slate-500">{log.admissionNo} · {log.installmentTitle}</div>
                  </div>
                  <div className="font-bold text-sm text-emerald-700 shrink-0">{formatCurrency(log.netAmount)}</div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span className="font-mono font-bold text-sky-700">{log.receiptNo}</span>
                  <span>{log.paymentMode} ({log.transactionRef})</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span>By <strong className="text-sky-700">{log.adminName}</strong></span>
                  <span className="font-mono">{log.timestamp}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Audit Log Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Confirmed At</th>
                  <th className="px-4 py-3">Admin</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Installment</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Mode &amp; Ref</th>
                  <th className="px-4 py-3">Receipt No</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{log.timestamp}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-sky-700">{log.adminName}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{log.studentName}</div>
                      <div className="text-xs text-slate-500">{log.admissionNo}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{log.installmentTitle}</td>
                    <td className="px-4 py-3 font-bold text-emerald-700">{formatCurrency(log.netAmount)}</td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-medium text-slate-800">{log.paymentMode}</div>
                      <div className="font-mono text-slate-500">{log.transactionRef}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-sky-700">{log.receiptNo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
