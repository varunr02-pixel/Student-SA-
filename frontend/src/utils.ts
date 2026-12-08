import { FeeInstallment } from './types';

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function getFeeDueStatus(fee: FeeInstallment): 'Paid' | 'Overdue' | 'Due Soon' | 'Upcoming' {
  if (fee.status === 'Paid') return 'Paid';
  const today = new Date(getTodayISO() + 'T00:00:00');
  const due = new Date(fee.dueDate + 'T00:00:00');
  const diffDays = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'Overdue';
  if (diffDays <= 5) return 'Due Soon';
  return 'Upcoming';
}

export function getDaysDiffLabel(dueDate: string): string {
  const today = new Date(getTodayISO() + 'T00:00:00');
  const due = new Date(dueDate + 'T00:00:00');
  const diffDays = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return `${Math.abs(diffDays)} day(s) overdue`;
  if (diffDays === 0) return 'Due today';
  if (diffDays === 1) return 'Due tomorrow';
  return `Due in ${diffDays} days`;
}

export function formatTimeNow(): string {
  const now = new Date();
  return now.toTimeString().slice(0, 5);
}

export function addMonthsISO(isoDate: string, monthsToAdd: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const targetMonthIndex = m - 1 + monthsToAdd;
  const targetYear = y + Math.floor(targetMonthIndex / 12);
  const targetMonth = ((targetMonthIndex % 12) + 12) % 12;
  const maxDayInMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  const clampedDay = Math.min(d, maxDayInMonth);
  return `${targetYear}-${String(targetMonth + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

export function getTodayDayName(): 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' {
  // For TODAY_ISO (2026-12-04) it is Friday ('Fri'), matching sample timetable!
  const map: Record<number, 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat'> = {
    1: 'Mon',
    2: 'Tue',
    3: 'Wed',
    4: 'Thu',
    5: 'Fri',
    6: 'Sat',
  };
  const d = new Date(getTodayISO() + 'T00:00:00').getDay();
  return map[d] || 'Mon';
}

export type SchoolLevel = 'Lower Primary' | 'Upper Primary' | 'High School';

export const SCHOOL_LEVEL_CLASSES: Record<SchoolLevel, string[]> = {
  'Lower Primary': ['Class 1', 'Class 2', 'Class 3', 'Class 4'],
  'Upper Primary': ['Class 5', 'Class 6', 'Class 7'],
  'High School': ['Class 8', 'Class 9', 'Class 10'],
};

export const ALL_GRADES: string[] = [
  ...SCHOOL_LEVEL_CLASSES['Lower Primary'],
  ...SCHOOL_LEVEL_CLASSES['Upper Primary'],
  ...SCHOOL_LEVEL_CLASSES['High School'],
];

export function getSchoolLevelForGrade(grade: string): SchoolLevel | null {
  if (SCHOOL_LEVEL_CLASSES['Lower Primary'].includes(grade)) return 'Lower Primary';
  if (SCHOOL_LEVEL_CLASSES['Upper Primary'].includes(grade)) return 'Upper Primary';
  if (SCHOOL_LEVEL_CLASSES['High School'].includes(grade)) return 'High School';
  return null;
}

export function numberToIndianWords(num: number): string {
  const n = Math.floor(Math.max(0, num));
  if (n === 0) return 'Rupees Zero Only';
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (x: number) =>
    x < 20 ? ones[x] : `${tens[Math.floor(x / 10)]}${x % 10 ? ' ' + ones[x % 10] : ''}`.trim();

  const threeDigits = (x: number) => {
    const h = Math.floor(x / 100);
    const r = x % 100;
    return `${h ? ones[h] + ' Hundred' : ''}${h && r ? ' ' : ''}${r ? twoDigits(r) : ''}`.trim();
  };

  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;

  const parts: string[] = [];
  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (rest) parts.push(threeDigits(rest));

  return `Rupees ${parts.join(' ')} Only`;
}
