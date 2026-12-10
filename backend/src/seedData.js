export const BOARD_SUBJECT_PRESETS = {
    State: ['Mathematics', 'Science', 'Social Science', 'English', 'Kannada / Second Language'],
    CBSE: ['Mathematics', 'Science', 'Social Studies', 'English', 'Hindi / Sanskrit'],
    ICSE: ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'History & Civics'],
};
export const INITIAL_BATCHES = [
    {
        id: 'batch-cbse-10',
        name: 'CBSE Class 10 — Morning',
        board: 'CBSE',
        grade: 'Class 10',
        defaultFee: 3500,
        subjects: ['Mathematics', 'Science', 'Social Studies', 'English'],
    },
    {
        id: 'batch-icse-7',
        name: 'ICSE Class 7 — Evening',
        board: 'ICSE',
        grade: 'Class 7',
        defaultFee: 3000,
        subjects: ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English'],
    },
    {
        id: 'batch-state-9',
        name: 'State Board Class 9 — Evening',
        board: 'State',
        grade: 'Class 9',
        defaultFee: 2500,
        subjects: ['Mathematics', 'Science', 'Social Science', 'English', 'Kannada'],
    },
];
export const TODAY_ISO = '2026-12-04';
export const INITIAL_STUDENTS = [];
export const INITIAL_ATTENDANCE = [];
export const INITIAL_WEEKLY_REPORTS = [];
export const INITIAL_PLANNERS = [];
export const INITIAL_TIMETABLE = [];
export const INITIAL_FEES = [];
export const INITIAL_AUDIT_LOGS = [];
export const INITIAL_NOTICES = [
    {
        id: 'not-1',
        title: 'Parent-Teacher Meeting (PTM)',
        message: 'Monthly PTM will be held this Saturday from 10:00 AM to 1:00 PM at Samskruthi Academy Main Hall.',
        type: 'PTM',
        targetBatchId: 'ALL',
        date: '2026-12-06',
        pinned: true,
        createdAt: '2026-12-02',
    },
    {
        id: 'not-2',
        title: 'CBSE Class 10 Full Syllabus Mock Test',
        message: 'All CBSE Class 10 students must carry geometry boxes and reach 15 minutes early.',
        type: 'Exam',
        targetBatchId: 'batch-cbse-10',
        date: '2026-12-08',
        pinned: false,
        createdAt: '2026-12-03',
    },
    {
        id: 'not-3',
        title: 'Winter Break Holiday Notice',
        message: 'Academy will remain closed on Dec 25 for Christmas Holiday. Regular classes resume Dec 26.',
        type: 'Holiday',
        targetBatchId: 'ALL',
        date: '2026-12-25',
        pinned: false,
        createdAt: '2026-12-04',
    },
];
