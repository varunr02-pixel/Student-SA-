export function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}
export function formatCurrency(amount) {
    return `₹${amount.toLocaleString('en-IN')}`;
}
export function getFeeDueStatus(fee) {
    if (fee.status === 'Paid')
        return 'Paid';
    const today = new Date(getTodayISO() + 'T00:00:00');
    const due = new Date(fee.dueDate + 'T00:00:00');
    const diffDays = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0)
        return 'Overdue';
    if (diffDays <= 5)
        return 'Due Soon';
    return 'Upcoming';
}
export function getDaysDiffLabel(dueDate) {
    const today = new Date(getTodayISO() + 'T00:00:00');
    const due = new Date(dueDate + 'T00:00:00');
    const diffDays = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0)
        return `${Math.abs(diffDays)} day(s) overdue`;
    if (diffDays === 0)
        return 'Due today';
    if (diffDays === 1)
        return 'Due tomorrow';
    return `Due in ${diffDays} days`;
}
export function formatTimeNow() {
    const now = new Date();
    return now.toTimeString().slice(0, 5);
}
export function addMonthsISO(isoDate, monthsToAdd) {
    const [y, m, d] = isoDate.split('-').map(Number);
    if (!y || !m || !d)
        return isoDate;
    const targetMonthIndex = m - 1 + monthsToAdd;
    const targetYear = y + Math.floor(targetMonthIndex / 12);
    const targetMonth = ((targetMonthIndex % 12) + 12) % 12;
    const maxDayInMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
    const clampedDay = Math.min(d, maxDayInMonth);
    return `${targetYear}-${String(targetMonth + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}
export function getTodayDayName() {
    // For TODAY_ISO (2026-12-04) it is Friday ('Fri'), matching sample timetable!
    const map = {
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
export const SCHOOL_LEVEL_CLASSES = {
    'Lower Primary': ['Class 1', 'Class 2', 'Class 3', 'Class 4'],
    'Upper Primary': ['Class 5', 'Class 6', 'Class 7'],
    'High School': ['Class 8', 'Class 9', 'Class 10'],
};
export const ALL_GRADES = [
    ...SCHOOL_LEVEL_CLASSES['Lower Primary'],
    ...SCHOOL_LEVEL_CLASSES['Upper Primary'],
    ...SCHOOL_LEVEL_CLASSES['High School'],
];
export function getSchoolLevelForGrade(grade) {
    if (SCHOOL_LEVEL_CLASSES['Lower Primary'].includes(grade))
        return 'Lower Primary';
    if (SCHOOL_LEVEL_CLASSES['Upper Primary'].includes(grade))
        return 'Upper Primary';
    if (SCHOOL_LEVEL_CLASSES['High School'].includes(grade))
        return 'High School';
    return null;
}
export function numberToIndianWords(num) {
    const n = Math.floor(Math.max(0, num));
    if (n === 0)
        return 'Rupees Zero Only';
    const ones = [
        '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
        'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
    ];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    const twoDigits = (x) => x < 20 ? ones[x] : `${tens[Math.floor(x / 10)]}${x % 10 ? ' ' + ones[x % 10] : ''}`.trim();
    const threeDigits = (x) => {
        const h = Math.floor(x / 100);
        const r = x % 100;
        return `${h ? ones[h] + ' Hundred' : ''}${h && r ? ' ' : ''}${r ? twoDigits(r) : ''}`.trim();
    };
    const crore = Math.floor(n / 10000000);
    const lakh = Math.floor((n % 10000000) / 100000);
    const thousand = Math.floor((n % 100000) / 1000);
    const rest = n % 1000;
    const parts = [];
    if (crore)
        parts.push(`${twoDigits(crore)} Crore`);
    if (lakh)
        parts.push(`${twoDigits(lakh)} Lakh`);
    if (thousand)
        parts.push(`${twoDigits(thousand)} Thousand`);
    if (rest)
        parts.push(threeDigits(rest));
    return `Rupees ${parts.join(' ')} Only`;
}

function parseLocalISO(isoDate) {
    const [y, m, d] = String(isoDate || '').split('-').map(Number);
    if (!y || !m || !d)
        return new Date();
    return new Date(y, m - 1, d);
}

function formatLocalISO(dt) {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function getMondayOfWeek(isoDate = getTodayISO()) {
    const dt = parseLocalISO(isoDate);
    const day = dt.getDay(); // 0=Sun, 1=Mon..6=Sat
    const diff = day === 0 ? -6 : 1 - day;
    dt.setDate(dt.getDate() + diff);
    return formatLocalISO(dt);
}

export function getSaturdayOfWeek(mondayISO) {
    const dt = parseLocalISO(mondayISO);
    dt.setDate(dt.getDate() + 5);
    return formatLocalISO(dt);
}

export function shiftWeekISO(mondayISO, deltaWeeks) {
    const dt = parseLocalISO(getMondayOfWeek(mondayISO));
    dt.setDate(dt.getDate() + deltaWeeks * 7);
    return formatLocalISO(dt);
}

export function getWeekRangeFromDate(isoDate = getTodayISO()) {
    const start = getMondayOfWeek(isoDate);
    const end = getSaturdayOfWeek(start);
    const sDt = parseLocalISO(start);
    const eDt = parseLocalISO(end);
    const sFmt = sDt.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
    const eFmt = eDt.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
    return {
        start,
        end,
        label: `Mon, ${sFmt} – Sat, ${eFmt}`,
    };
}

export function getWeekRelationTag(mondayISO) {
    const thisMon = getMondayOfWeek(getTodayISO());
    const lastMon = shiftWeekISO(thisMon, -1);
    const nextMon = shiftWeekISO(thisMon, 1);
    if (mondayISO === thisMon)
        return 'This Week';
    if (mondayISO === lastMon)
        return 'Last Week';
    if (mondayISO === nextMon)
        return 'Next Week';
    return null;
}
