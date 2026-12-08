import { CheckCircle2, Printer, X } from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { Batch, FeeInstallment, Student } from '../types';
import { formatCurrency, numberToIndianWords } from '../utils';

interface ReceiptModalProps {
  fee: FeeInstallment;
  student: Student;
  batch?: Batch;
  onClose: () => void;
}

export function ReceiptModal({ fee, student, batch, onClose }: ReceiptModalProps) {
  const { fees } = useAcademy();
  const studentFees = fees.filter((f) => f.studentId === student.id);
  const totalPaidSoFar = studentFees.filter((f) => f.status === 'Paid').reduce((s, f) => s + f.netAmount, 0);
  const balanceRemaining = studentFees.filter((f) => f.status === 'Pending').reduce((s, f) => s + f.netAmount, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[560px] overflow-hidden border border-slate-200 my-auto">
        {/* Top Modal Action Bar (hidden when printing) */}
        <div className="no-print flex items-center justify-between px-5 py-3 border-b border-slate-200 bg-sky-50">
          <div className="flex items-center gap-2 text-sky-800 font-semibold text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            A5 Fee Receipt Format (148mm × 210mm)
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 cursor-pointer shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save A5 PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
              aria-label="Close receipt"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable A5 Receipt Sheet */}
        <div className="a5-receipt-print p-3 sm:p-5 print:p-5 bg-white">
          <div className="border-2 border-sky-600 rounded-lg overflow-hidden relative bg-white">
            {/* Academy Letterhead with Official Logo */}
            <div className="px-3 sm:px-4 py-2.5 sm:py-3 border-b-2 border-sky-600 flex items-center justify-between gap-2 sm:gap-3 relative z-10">
              <div className="flex items-center gap-3">
                <img
                  src="/logo.png"
                  alt="Samskruthi Academy — Education builds character"
                  className="h-14 w-auto object-contain"
                />
              </div>
              <div className="text-right shrink-0">
                <div className="inline-block px-2.5 py-0.5 rounded bg-orange-500 text-[10px] font-bold uppercase tracking-wider text-white">
                  Fee Receipt
                </div>
                <div className="text-[10px] text-sky-700 font-semibold mt-1">State · CBSE · ICSE</div>
                <div className="text-[10px] text-slate-400">A5 Official Copy</div>
              </div>
            </div>

            {/* Receipt Meta Strip */}
            <div className="bg-sky-600 text-white px-4 py-1.5 flex items-center justify-between text-xs relative z-10">
              <div>
                <span className="text-sky-100 font-medium">Receipt No: </span>
                <strong className="font-mono text-white font-bold">{fee.receiptNo}</strong>
              </div>
              <div>
                <span className="text-sky-100 font-medium">Payment Date: </span>
                <strong className="text-white">{fee.paidDate}</strong>
              </div>
            </div>

            {/* Body with Subtle Logo Watermark Background */}
            <div className="p-4 space-y-3.5 text-xs relative overflow-hidden">
              <img
                src="/logo.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 m-auto w-72 opacity-[0.11] z-0"
              />

              {/* Student & Payment Information Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 border border-slate-300 rounded-md overflow-hidden bg-white/75 relative z-10">
                <div className="p-2 border-b border-r border-slate-200">
                  <div className="text-[10px] uppercase text-slate-400 font-semibold">Student Name</div>
                  <div className="font-bold text-slate-900 text-sm">{student.fullName}</div>
                </div>
                <div className="p-2 border-b border-slate-200">
                  <div className="text-[10px] uppercase text-slate-400 font-semibold">Admission No</div>
                  <div className="font-mono font-bold text-slate-900 text-sm">{student.admissionNo}</div>
                </div>
                <div className="p-2 border-b border-r border-slate-200">
                  <div className="text-[10px] uppercase text-slate-400 font-semibold">Father / Guardian</div>
                  <div className="font-semibold text-slate-800">{student.fatherName}</div>
                </div>
                <div className="p-2 border-b border-slate-200">
                  <div className="text-[10px] uppercase text-slate-400 font-semibold">Parent Mobile</div>
                  <div className="font-mono font-semibold text-slate-800">{student.primaryPhone}</div>
                </div>
                <div className="p-2 border-r border-slate-200">
                  <div className="text-[10px] uppercase text-slate-400 font-semibold">Board &amp; Batch</div>
                  <div className="font-semibold text-slate-800">
                    {student.board} · {batch?.name || student.grade}
                  </div>
                </div>
                <div className="p-2">
                  <div className="text-[10px] uppercase text-slate-400 font-semibold">Payment Mode &amp; Ref</div>
                  <div className="font-semibold text-slate-800">
                    {fee.paymentMode} <span className="text-slate-500 font-mono">({fee.transactionRef})</span>
                  </div>
                </div>
              </div>

              {/* Particulars Table */}
              <table className="w-full border border-slate-300 border-collapse text-xs bg-white/75 relative z-10">
                <thead>
                  <tr className="bg-sky-50/90 text-sky-900 border-b border-slate-300">
                    <th className="py-2 px-2.5 text-left w-10 border-r border-slate-200">Sl.</th>
                    <th className="py-2 px-2.5 text-left border-r border-slate-200">Fee Particulars</th>
                    <th className="py-2 px-2.5 text-right w-28">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-slate-200">
                    <td className="py-2.5 px-2.5 border-r border-slate-200 text-slate-600">1</td>
                    <td className="py-2.5 px-2.5 border-r border-slate-200 font-semibold text-slate-900">
                      {fee.title}
                      <div className="text-[10px] font-normal text-slate-500">Due Date: {fee.dueDate}</div>
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-semibold text-slate-900">
                      {formatCurrency(fee.grossAmount)}
                    </td>
                  </tr>
                  {fee.concessionAmount > 0 && (
                    <tr className="border-b border-slate-200 text-emerald-700">
                      <td className="py-2 px-2.5 border-r border-slate-200">2</td>
                      <td className="py-2 px-2.5 border-r border-slate-200">Less: Concession / Discount</td>
                      <td className="py-2 px-2.5 text-right">- {formatCurrency(fee.concessionAmount)}</td>
                    </tr>
                  )}
                  <tr className="bg-sky-50/90 font-bold text-slate-900">
                    <td colSpan={2} className="py-2.5 px-2.5 border-r border-slate-200 text-right uppercase text-[11px]">
                      Total Paid (This Receipt)
                    </td>
                    <td className="py-2.5 px-2.5 text-right text-sm text-emerald-700">
                      {formatCurrency(fee.netAmount)}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Amount in Words */}
              <div className="px-3 py-2 rounded bg-white/80 border border-slate-200 text-[11px] flex flex-wrap items-center justify-between gap-2 relative z-10">
                <span>
                  <span className="text-slate-500">Amount in Words: </span>
                  <strong className="text-slate-900">{numberToIndianWords(fee.netAmount)}</strong>
                </span>
                <span className="px-2 py-0.5 rounded border border-emerald-600 text-emerald-700 font-bold text-[10px] uppercase tracking-wider">
                  PAID
                </span>
              </div>

              {/* Overall Student Fee Balance Strip */}
              <div className="grid grid-cols-2 gap-2 text-[11px] relative z-10">
                <div className="px-3 py-1.5 rounded border border-slate-200 bg-white/80 flex justify-between">
                  <span className="text-slate-500">Total Paid So Far:</span>
                  <strong className="text-emerald-700">{formatCurrency(totalPaidSoFar)}</strong>
                </div>
                <div className="px-3 py-1.5 rounded border border-slate-200 bg-white/80 flex justify-between">
                  <span className="text-slate-500">Balance Fee Due:</span>
                  <strong className={balanceRemaining > 0 ? 'text-orange-600' : 'text-emerald-700'}>
                    {formatCurrency(balanceRemaining)}
                  </strong>
                </div>
              </div>

              {/* Signature & Footer */}
              <div className="pt-4 mt-2 border-t border-dashed border-slate-300 flex items-end justify-between gap-4 relative z-10">
                <div className="text-[10px] text-slate-600 space-y-0.5 max-w-[60%]">
                  <div>
                    Confirmed by: <strong className="text-slate-800">{fee.confirmedBy}</strong>
                  </div>
                  <div>This is an official fee receipt from Samskruthi Academy.</div>
                </div>
                <div className="text-center pt-5 border-t border-slate-400 w-28 sm:w-40 print:w-40 shrink-0">
                  <div className="text-[10px] font-bold text-slate-800 uppercase">Authorised Signatory</div>
                  <div className="text-[9px] text-slate-500">Samskruthi Academy</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
