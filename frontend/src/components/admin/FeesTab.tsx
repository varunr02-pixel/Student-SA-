import React, { useState } from 'react';
import { CheckCircle2, FileCheck2, History, Layers, Plus, Receipt, ShieldCheck, X } from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { TODAY_ISO } from '../../data/seedData';
import { FeeInstallment, PaymentMode } from '../../types';
import { formatCurrency, getDaysDiffLabel, getFeeDueStatus } from '../../utils';
import { ReceiptModal } from '../ReceiptModal';

export function FeesTab() {
  const { students, batches, fees, auditLogs, addIndividualFee, bulkGenerateBatchFees, confirmPayment } = useAcademy();
  const [subTab, setSubTab] = useState<'schedule' | 'audit'>('schedule');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Pending' | 'Paid'>('ALL');

  // Bulk generator state
  const [bulkBatchId, setBulkBatchId] = useState(batches[0]?.id || '');
  const [bulkTitle, setBulkTitle] = useState('January 2027 Tuition Fee');
  const [bulkAmount, setBulkAmount] = useState(String(batches[0]?.defaultFee || 3000));
  const [bulkDueDate, setBulkDueDate] = useState('2027-01-10');
  const [bulkMsg, setBulkMsg] = useState('');

  // Individual fee modal
  const [indOpen, setIndOpen] = useState(false);
  const [indStudentId, setIndStudentId] = useState(students[0]?.id || '');
  const [indTitle, setIndTitle] = useState('Exam / Material Fee');
  const [indAmount, setIndAmount] = useState('1200');
  const [indDueDate, setIndDueDate] = useState('2026-12-12');

  // Confirm Payment Modal
  const [confirmTarget, setConfirmTarget] = useState<FeeInstallment | null>(null);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI / GPay / PhonePe');
  const [transactionRef, setTransactionRef] = useState('');
  const [paidDate, setPaidDate] = useState(TODAY_ISO);

  // Receipt Preview Modal
  const [receiptFee, setReceiptFee] = useState<FeeInstallment | null>(null);

  const filteredFees = fees.filter((f) => statusFilter === 'ALL' || f.status === statusFilter);

  const handleBulkGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const count = bulkGenerateBatchFees({
      batchId: bulkBatchId,
      title: bulkTitle.trim(),
      grossAmount: Number(bulkAmount) || 0,
      dueDate: bulkDueDate,
    });
    setBulkMsg(`Generated ${count} installment(s) with individual concessions applied!`);
  };

  const handleIndividualCreate = (e: React.FormEvent) => {
    e.preventDefault();
    addIndividualFee({
      studentId: indStudentId,
      title: indTitle.trim(),
      grossAmount: Number(indAmount) || 0,
      dueDate: indDueDate,
    });
    setIndOpen(false);
  };

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmTarget) return;
    confirmPayment({
      installmentId: confirmTarget.id,
      paymentMode,
      transactionRef,
      paidDate,
    });
    setConfirmTarget(null);
    setTransactionRef('');
  };

  const receiptStudent = receiptFee ? students.find((s) => s.id === receiptFee.studentId) : undefined;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Payments, Manual Confirmation &amp; Audit Log</h2>
          <p className="text-sm text-slate-500">
            Generate batch fees, manually confirm received payments to issue PDF receipts, and track the locked Audit Log.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setSubTab('schedule')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              subTab === 'schedule' ? 'bg-sky-600 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            <Receipt className="w-4 h-4" />
            Fee Schedule ({fees.length})
          </button>
          <button
            onClick={() => setSubTab('audit')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              subTab === 'audit' ? 'bg-sky-700 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            <History className="w-4 h-4" />
            Audit Log ({auditLogs.length})
          </button>
        </div>
      </div>

      {subTab === 'schedule' ? (
        <>
          {/* Batch Bulk Fee Generator */}
          <form
            onSubmit={handleBulkGenerate}
            className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-700">
                <Layers className="w-4 h-4" />
                Batch Bulk Fee Generator (1-Click for Whole Batch)
              </div>
              <button
                type="button"
                onClick={() => setIndOpen(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Single Student Fee
              </button>
            </div>
            <div className="grid sm:grid-cols-5 gap-3 items-end">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Batch</label>
                <select
                  value={bulkBatchId}
                  onChange={(e) => {
                    const b = batches.find((x) => x.id === e.target.value);
                    setBulkBatchId(e.target.value);
                    if (b) setBulkAmount(String(b.defaultFee));
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium outline-none"
                >
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Installment Title</label>
                <input
                  type="text"
                  required
                  value={bulkTitle}
                  onChange={(e) => setBulkTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Gross Amount (₹)</label>
                <input
                  type="number"
                  required
                  value={bulkAmount}
                  onChange={(e) => setBulkAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Due Date</label>
                <input
                  type="date"
                  required
                  value={bulkDueDate}
                  onChange={(e) => setBulkDueDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"
                />
              </div>
              <button
                type="submit"
                className="py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
              >
                Generate Batch Fees
              </button>
            </div>
            {bulkMsg && <div className="text-xs text-emerald-700 font-semibold">{bulkMsg}</div>}
          </form>

          {/* Filter pills */}
          <div className="flex gap-2">
            {(['ALL', 'Pending', 'Paid'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                  statusFilter === st ? 'bg-sky-700 text-white' : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                {st === 'ALL' ? 'All Installments' : st}
              </button>
            ))}
          </div>

          {/* Fee Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Installment</th>
                    <th className="px-4 py-3">Due Date</th>
                    <th className="px-4 py-3">Net Payable</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredFees.map((f) => {
                    const stu = students.find((s) => s.id === f.studentId);
                    const dueState = getFeeDueStatus(f);
                    return (
                      <tr key={f.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{stu?.fullName || 'Unknown'}</div>
                          <div className="text-xs text-slate-500">{stu?.admissionNo} · {stu?.primaryPhone}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-800">{f.title}</div>
                          {f.concessionAmount > 0 && (
                            <div className="text-[11px] text-emerald-700">
                              Concession: -{formatCurrency(f.concessionAmount)}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <div className="font-semibold text-slate-800">{f.dueDate}</div>
                          {f.status === 'Pending' && (
                            <div className={dueState === 'Overdue' ? 'text-rose-600 font-semibold' : 'text-orange-600'}>
                              {getDaysDiffLabel(f.dueDate)}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-900">{formatCurrency(f.netAmount)}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                              dueState === 'Paid'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : dueState === 'Overdue'
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : dueState === 'Due Soon'
                                ? 'bg-orange-50 text-orange-700 border-orange-200'
                                : 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {dueState}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {f.status === 'Pending' ? (
                            <button
                              onClick={() => {
                                setConfirmTarget(f);
                                setPaidDate(TODAY_ISO);
                                setTransactionRef('');
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Confirm Payment
                            </button>
                          ) : (
                            <button
                              onClick={() => setReceiptFee(f)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold cursor-pointer"
                            >
                              <FileCheck2 className="w-3.5 h-3.5" />
                              {f.receiptNo}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* Audit Log Table */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-sky-700 text-white flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <ShieldCheck className="w-4 h-4 text-orange-300" />
              Fee Confirmation Audit Log (Locked / Immutable Ledger)
            </div>
            <span className="text-xs text-slate-300">Admin-only visibility</span>
          </div>
          <div className="overflow-x-auto">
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

      {/* Manual Confirm Payment Modal */}
      {confirmTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <form
            onSubmit={handleConfirmPayment}
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200"
          >
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Confirm Payment &amp; Issue Receipt</h3>
              <button type="button" onClick={() => setConfirmTarget(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm">
              <div className="p-3 rounded-xl bg-sky-50 border border-sky-200">
                <div className="text-xs text-sky-700 font-semibold">
                  {students.find((s) => s.id === confirmTarget.studentId)?.fullName}
                </div>
                <div className="font-bold text-slate-900 mt-0.5">{confirmTarget.title}</div>
                <div className="text-lg font-bold text-emerald-700 mt-1">{formatCurrency(confirmTarget.netAmount)}</div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Mode</label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"
                >
                  <option value="UPI / GPay / PhonePe">UPI / GPay / PhonePe</option>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Card">Card</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Transaction Ref / Note</label>
                <input
                  type="text"
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  placeholder="e.g. UPI Ref 43219876 or Cash"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Date</label>
                <input
                  type="date"
                  value={paidDate}
                  onChange={(e) => setPaidDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"
                />
              </div>
              <p className="text-xs text-slate-500">
                Confirming immediately displays the official Receipt in the student&apos;s portal and logs an entry in the Audit Log.
              </p>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                Confirm &amp; Generate Receipt
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Individual Fee Modal */}
      {indOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <form onSubmit={handleIndividualCreate} className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Add Individual Student Fee</h3>
              <button type="button" onClick={() => setIndOpen(false)} className="text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Student</label>
              <select
                value={indStudentId}
                onChange={(e) => setIndStudentId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.admissionNo})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Fee Title</label>
              <input
                type="text"
                required
                value={indTitle}
                onChange={(e) => setIndTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (₹)</label>
                <input
                  type="number"
                  required
                  value={indAmount}
                  onChange={(e) => setIndAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Due Date</label>
                <input
                  type="date"
                  required
                  value={indDueDate}
                  onChange={(e) => setIndDueDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setIndOpen(false)} className="px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold cursor-pointer">
                Add Fee
              </button>
            </div>
          </form>
        </div>
      )}

      {receiptFee && receiptStudent && (
        <ReceiptModal
          fee={receiptFee}
          student={receiptStudent}
          batch={batches.find((b) => b.id === receiptStudent.batchId)}
          onClose={() => setReceiptFee(null)}
        />
      )}
    </div>
  );
}
