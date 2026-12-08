import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BoardBadge } from '../components/BoardBadge';
import { ReceiptModal } from '../components/ReceiptModal';
import { useAcademy } from '../context/AcademyContext';
import { COLORS } from '../theme';
import {
  formatCurrency,
  getDaysDiffLabel,
  getFeeDueStatus,
  getSchoolLevelForGrade,
  getTodayDayName,
  getTodayISO,
} from '../utils';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const TABS = [
  { id: 'overview', label: 'Overview', icon: 'grid-outline' },
  { id: 'attendance', label: 'Attendance', icon: 'finger-print-outline' },
  { id: 'reports', label: 'Reports', icon: 'document-text-outline' },
  { id: 'timetable', label: 'Timetable', icon: 'calendar-outline' },
  { id: 'fees', label: 'Fees', icon: 'receipt-outline' },
  { id: 'notices', label: 'Notices', icon: 'megaphone-outline' },
];

export function StudentPortalScreen() {
  const {
    session,
    batches,
    attendance,
    reports,
    fees,
    notices,
    getStudentsByPhone,
    getEffectiveTimetableForStudent,
    selectChild,
    logout,
  } = useAcademy();

  const [tab, setTab] = useState('overview');
  const [receiptFee, setReceiptFee] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);

  const familyStudents = session?.phone ? getStudentsByPhone(session.phone) : [];
  const activeStudent =
    familyStudents.find((s) => s.id === session?.selectedStudentId) ||
    (familyStudents.length === 1 ? familyStudents[0] : undefined);

  if (!activeStudent) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Image source={require('../../assets/logo.png')} style={styles.headerLogo} resizeMode="contain" />
          <TouchableOpacity onPress={logout} style={styles.iconBtn}>
            <Ionicons name="log-out-outline" size={20} color={COLORS.rose} />
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={styles.scrollBody}>
          <Text style={styles.pageTitle}>Select Student Card</Text>
          <Text style={styles.pageSub}>
            Multiple students are linked to {session?.phone}. Tap a student to view their portal.
          </Text>
          {familyStudents.map((stu) => {
            const batch = batches.find((b) => b.id === stu.batchId);
            const pendingCount = fees.filter(
              (f) => f.studentId === stu.id && f.status === 'Pending'
            ).length;
            return (
              <TouchableOpacity
                key={stu.id}
                onPress={() => selectChild(stu.id)}
                style={styles.card}
              >
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{stu.fullName}</Text>
                    <Text style={styles.mutedSmall}>
                      {stu.admissionNo} · {stu.grade}
                    </Text>
                    <Text style={styles.mutedSmall}>{batch?.name}</Text>
                  </View>
                  <BoardBadge board={stu.board} />
                </View>
                <View style={[styles.rowBetween, { marginTop: 10 }]}>
                  <Text style={styles.linkText}>Open Portal →</Text>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: pendingCount > 0 ? COLORS.orange : COLORS.emerald,
                    }}
                  >
                    {pendingCount > 0 ? `${pendingCount} Pending Fee(s)` : 'All Paid'}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    );
  }

  const batch = batches.find((b) => b.id === activeStudent.batchId);
  const todayISO = getTodayISO();
  const todayDay = getTodayDayName();
  const studentAttendance = attendance
    .filter((a) => a.studentId === activeStudent.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const todayAtt = studentAttendance.find((a) => a.date === todayISO);

  const studentReports = reports.filter(
    (r) => r.studentId === activeStudent.id && r.status === 'Published'
  );
  const { isCustom: isCustomTimetable, slots: studentSlots } = getEffectiveTimetableForStudent(
    activeStudent.id
  );
  const todaySlots = studentSlots
    .filter((t) => t.day === todayDay)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const studentFees = fees
    .filter((f) => f.studentId === activeStudent.id)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const paidFees = studentFees.filter((f) => f.status === 'Paid');
  const pendingFees = studentFees.filter((f) => f.status === 'Pending');
  const totalPaid = paidFees.reduce((s, f) => s + f.netAmount, 0);
  const balanceFee = pendingFees.reduce((s, f) => s + f.netAmount, 0);
  const lastPayment = [...paidFees].sort((a, b) =>
    (b.paidDate || '').localeCompare(a.paidDate || '')
  )[0];
  const nextDue = pendingFees[0];

  const relevantNotices = notices.filter(
    (n) => n.targetBatchId === 'ALL' || n.targetBatchId === activeStudent.batchId
  );

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Image source={require('../../assets/logo.png')} style={styles.headerLogo} resizeMode="contain" />
          <View style={{ marginLeft: 8, flexShrink: 1 }}>
            <Text style={styles.headerName} numberOfLines={1}>
              {activeStudent.fullName}
            </Text>
            <Text style={styles.headerMeta} numberOfLines={1}>
              {activeStudent.admissionNo} · {activeStudent.board} {activeStudent.grade}
            </Text>
          </View>
        </View>
        <View style={styles.headerActions}>
          {familyStudents.length > 1 && (
            <TouchableOpacity
              onPress={() => selectChild('')}
              style={styles.pillBtn}
            >
              <Ionicons name="swap-horizontal" size={14} color={COLORS.skyDark} />
              <Text style={styles.pillBtnText}>Switch</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={() => setProfileOpen(true)} style={styles.iconBtn}>
            <Ionicons name="person-circle-outline" size={24} color={COLORS.skyDark} />
          </TouchableOpacity>
          <TouchableOpacity onPress={logout} style={styles.iconBtn}>
            <Ionicons name="log-out-outline" size={22} color={COLORS.rose} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content */}
      <ScrollView contentContainerStyle={styles.scrollBody}>
        {tab === 'overview' && (
          <View style={{ gap: 12 }}>
            <View style={styles.heroCard}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.heroTitle}>Welcome, {activeStudent.fullName}</Text>
                  <Text style={styles.heroSub}>{batch?.name || activeStudent.grade}</Text>
                </View>
                <BoardBadge board={activeStudent.board} />
              </View>
              <View style={styles.bioStrip}>
                <Ionicons
                  name="finger-print"
                  size={16}
                  color={todayAtt ? COLORS.emerald : COLORS.orange}
                />
                <Text style={styles.bioStripText}>
                  Today ({todayISO}):{' '}
                  {todayAtt
                    ? `${todayAtt.status} · In ${todayAtt.checkInTime || '—'} · Out ${
                        todayAtt.checkOutTime || '—'
                      }`
                    : 'Not checked in yet'}
                </Text>
              </View>
            </View>

            {/* 4-Card Fee Summary Grid */}
            <View style={styles.grid2}>
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>Total Paid</Text>
                <Text style={[styles.statVal, { color: COLORS.emerald }]}>
                  {formatCurrency(totalPaid)}
                </Text>
                <Text style={styles.mutedSmall}>{paidFees.length} installment(s)</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>Balance Fee</Text>
                <Text
                  style={[
                    styles.statVal,
                    { color: balanceFee > 0 ? COLORS.orange : COLORS.emerald },
                  ]}
                >
                  {formatCurrency(balanceFee)}
                </Text>
                <Text style={styles.mutedSmall}>{pendingFees.length} remaining</Text>
              </View>
            </View>

            <View style={styles.grid2}>
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>Last Payment</Text>
                {lastPayment ? (
                  <>
                    <Text style={styles.statVal}>{formatCurrency(lastPayment.netAmount)}</Text>
                    <Text style={styles.mutedSmall} numberOfLines={1}>
                      {lastPayment.paidDate} · {lastPayment.paymentMode}
                    </Text>
                    <TouchableOpacity onPress={() => setReceiptFee(lastPayment)}>
                      <Text style={[styles.linkText, { marginTop: 4 }]}>
                        Receipt {lastPayment.receiptNo} →
                      </Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <Text style={styles.mutedSmall}>No payments yet</Text>
                )}
              </View>

              <View style={styles.statCard}>
                <Text style={[styles.statLabel, { color: COLORS.skyDark }]}>Next Installment</Text>
                {nextDue ? (
                  <>
                    <Text style={styles.statVal}>{formatCurrency(nextDue.netAmount)}</Text>
                    <Text style={styles.mutedSmall} numberOfLines={1}>
                      {nextDue.title}
                    </Text>
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        marginTop: 2,
                        color:
                          getFeeDueStatus(nextDue) === 'Overdue' ? COLORS.rose : COLORS.orange,
                      }}
                    >
                      Due {nextDue.dueDate} ({getDaysDiffLabel(nextDue.dueDate)})
                    </Text>
                  </>
                ) : (
                  <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.emerald }}>
                    All dues cleared
                  </Text>
                )}
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Today&apos;s Classes ({todayDay})</Text>
              {todaySlots.length === 0 ? (
                <Text style={styles.mutedSmall}>No scheduled classes today.</Text>
              ) : (
                todaySlots.map((slot) => (
                  <View key={slot.id} style={styles.slotRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.slotSubject}>{slot.subject}</Text>
                      <Text style={styles.mutedSmall}>
                        {slot.faculty} · {slot.room || 'Classroom'}
                      </Text>
                    </View>
                    <View style={styles.timeBadge}>
                      <Text style={styles.timeBadgeText}>
                        {slot.startTime} - {slot.endTime}
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </View>
          </View>
        )}

        {tab === 'attendance' && (
          <View style={{ gap: 10 }}>
            <Text style={styles.pageTitle}>Biometric Attendance History</Text>
            {studentAttendance.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.mutedSmall}>No biometric check-in logs yet.</Text>
              </View>
            ) : (
              studentAttendance.map((a) => (
                <View key={a.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>{a.date}</Text>
                    <View style={[styles.statusPill, { backgroundColor: COLORS.emeraldSoft }]}>
                      <Text style={[styles.statusPillText, { color: COLORS.emerald }]}>
                        {a.status}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.rowBetween, { marginTop: 8 }]}>
                    <Text style={styles.mutedSmall}>Check-In: {a.checkInTime || '—'}</Text>
                    <Text style={styles.mutedSmall}>Check-Out: {a.checkOutTime || '—'}</Text>
                  </View>
                  <Text style={[styles.mutedSmall, { marginTop: 4 }]}>Method: {a.method}</Text>
                </View>
              ))
            )}
          </View>
        )}

        {tab === 'reports' && (
          <View style={{ gap: 10 }}>
            <Text style={styles.pageTitle}>Weekly Academic Reports</Text>
            {studentReports.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.mutedSmall}>No published weekly reports yet.</Text>
              </View>
            ) : (
              studentReports.map((rep) => (
                <View key={rep.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>{rep.weekLabel}</Text>
                    <Text style={styles.mutedSmall}>{rep.updatedAt}</Text>
                  </View>
                  {rep.overallFeedback ? (
                    <View style={styles.feedbackBox}>
                      <Text style={styles.feedbackLabel}>Overall Weekly Feedback</Text>
                      <Text style={styles.feedbackText}>{rep.overallFeedback}</Text>
                    </View>
                  ) : null}
                  {rep.entries.map((entry) => (
                    <View key={entry.subject} style={styles.reportSubjectRow}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.slotSubject}>{entry.subject}</Text>
                        <Text style={[styles.cardTitle, { color: COLORS.skyDark }]}>
                          {entry.marks}/{entry.maxMarks}
                        </Text>
                      </View>
                      <Text style={styles.mutedSmall}>
                        Classes: {entry.classesAttended}/{entry.totalClasses} · Homework:{' '}
                        {entry.homeworkStatus}
                      </Text>
                      {entry.remarks ? (
                        <Text style={[styles.mutedSmall, { fontStyle: 'italic' }]}>
                          &ldquo;{entry.remarks}&rdquo;
                        </Text>
                      ) : null}
                    </View>
                  ))}
                </View>
              ))
            )}
          </View>
        )}

        {tab === 'timetable' && (
          <View style={{ gap: 10 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.pageTitle}>Class Timetable</Text>
              <View style={styles.statusPill}>
                <Text style={styles.statusPillText}>
                  {isCustomTimetable ? 'Custom Schedule' : 'Batch Schedule'}
                </Text>
              </View>
            </View>
            {DAYS.map((day) => {
              const daySlots = studentSlots
                .filter((s) => s.day === day)
                .sort((a, b) => a.startTime.localeCompare(b.startTime));
              if (daySlots.length === 0) return null;
              return (
                <View key={day} style={styles.card}>
                  <Text style={styles.sectionTitle}>{day}</Text>
                  {daySlots.map((slot) => (
                    <View key={slot.id} style={styles.slotRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.slotSubject}>{slot.subject}</Text>
                        <Text style={styles.mutedSmall}>
                          {slot.faculty} · {slot.room || 'Room'} · {slot.status}
                        </Text>
                      </View>
                      <View style={styles.timeBadge}>
                        <Text style={styles.timeBadgeText}>
                          {slot.startTime} - {slot.endTime}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              );
            })}
          </View>
        )}

        {tab === 'fees' && (
          <View style={{ gap: 10 }}>
            <Text style={styles.pageTitle}>Fees &amp; Official Receipts</Text>
            {studentFees.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.mutedSmall}>No fee installments assigned yet.</Text>
              </View>
            ) : (
              studentFees.map((f) => {
                const dueState = getFeeDueStatus(f);
                return (
                  <View key={f.id} style={styles.card}>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.cardTitle, { flex: 1 }]}>{f.title}</Text>
                      <View
                        style={[
                          styles.statusPill,
                          {
                            backgroundColor:
                              dueState === 'Paid'
                                ? COLORS.emeraldSoft
                                : dueState === 'Overdue'
                                ? COLORS.roseSoft
                                : COLORS.orangeSoft,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusPillText,
                            {
                              color:
                                dueState === 'Paid'
                                  ? COLORS.emerald
                                  : dueState === 'Overdue'
                                  ? COLORS.rose
                                  : COLORS.orange,
                            },
                          ]}
                        >
                          {dueState}
                        </Text>
                      </View>
                    </View>
                    <View style={[styles.rowBetween, { marginTop: 8 }]}>
                      <Text style={styles.mutedSmall}>Due: {f.dueDate}</Text>
                      <Text style={styles.statVal}>{formatCurrency(f.netAmount)}</Text>
                    </View>
                    {f.status === 'Paid' ? (
                      <TouchableOpacity
                        onPress={() => setReceiptFee(f)}
                        style={styles.receiptBtn}
                      >
                        <Ionicons name="receipt-outline" size={16} color={COLORS.white} />
                        <Text style={styles.receiptBtnText}>
                          View Receipt ({f.receiptNo})
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <Text style={[styles.mutedSmall, { marginTop: 6, color: COLORS.orange }]}>
                        {getDaysDiffLabel(f.dueDate)} · Manual Counter Payment
                      </Text>
                    )}
                  </View>
                );
              })
            )}
          </View>
        )}

        {tab === 'notices' && (
          <View style={{ gap: 10 }}>
            <Text style={styles.pageTitle}>Notices &amp; Holidays</Text>
            {relevantNotices.map((n) => (
              <View key={n.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>{n.title}</Text>
                  <View style={styles.statusPill}>
                    <Text style={styles.statusPillText}>{n.type}</Text>
                  </View>
                </View>
                <Text style={[styles.mutedSmall, { marginTop: 4 }]}>Date: {n.date}</Text>
                <Text style={styles.noticeBody}>{n.message}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Bottom Tabs */}
      <View style={styles.bottomBar}>
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <TouchableOpacity
              key={t.id}
              onPress={() => setTab(t.id)}
              style={styles.bottomTab}
            >
              <Ionicons
                name={t.icon}
                size={20}
                color={active ? COLORS.sky : COLORS.textMuted}
              />
              <Text style={[styles.bottomTabText, active && styles.bottomTabTextActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ReceiptModal
        fee={receiptFee}
        student={activeStudent}
        batch={batch}
        onClose={() => setReceiptFee(null)}
      />

      {/* Profile Modal */}
      <Modal
        visible={profileOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setProfileOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.pageTitle}>Student Profile</Text>
              <TouchableOpacity onPress={() => setProfileOpen(false)}>
                <Ionicons name="close" size={22} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ marginTop: 10 }}>
              {[
                ['Full Name', activeStudent.fullName],
                ['Register No', activeStudent.admissionNo],
                ['Father / Guardian', activeStudent.fatherName],
                ['Board', activeStudent.board],
                [
                  'Class / Level',
                  `${activeStudent.grade}${
                    getSchoolLevelForGrade(activeStudent.grade)
                      ? ` (${getSchoolLevelForGrade(activeStudent.grade)})`
                      : ''
                  }`,
                ],
                ['Batch', batch?.name || '—'],
                ['School', activeStudent.schoolName],
                ['Joining Date', activeStudent.joiningDate],
                ['Login Mobile', activeStudent.primaryPhone],
                ['Monthly Concession', formatCurrency(activeStudent.concessionAmount)],
                ['Enrolled Subjects', (activeStudent.subjects || []).join(', ')],
              ].map(([k, v]) => (
                <View key={k} style={styles.profileRow}>
                  <Text style={styles.profileKey}>{k}</Text>
                  <Text style={styles.profileVal}>{v}</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 },
  headerLogo: { width: 92, height: 32 },
  headerName: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  headerMeta: { fontSize: 11, color: COLORS.textMuted },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconBtn: { padding: 4 },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.skySoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pillBtnText: { fontSize: 11, fontWeight: '700', color: COLORS.skyDark },
  scrollBody: { padding: 14, paddingBottom: 24, gap: 10 },
  pageTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  pageSub: { fontSize: 12, color: COLORS.textMuted, marginBottom: 4 },
  heroCard: {
    backgroundColor: COLORS.skyDark,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  heroTitle: { fontSize: 16, fontWeight: '800', color: COLORS.white },
  heroSub: { fontSize: 12, color: COLORS.skyLight },
  bioStrip: {
    backgroundColor: COLORS.white,
    borderRadius: 10,
    padding: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bioStripText: { fontSize: 12, fontWeight: '600', color: COLORS.text, flex: 1 },
  grid2: { flexDirection: 'row', gap: 10 },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statLabel: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted },
  statVal: { fontSize: 18, fontWeight: '800', color: COLORS.text, marginTop: 2 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  cardTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: COLORS.skyDark, marginBottom: 8 },
  mutedSmall: { fontSize: 12, color: COLORS.textMuted },
  linkText: { fontSize: 12, fontWeight: '700', color: COLORS.skyDark },
  slotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  slotSubject: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  timeBadge: {
    backgroundColor: COLORS.skySoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  timeBadgeText: { fontSize: 11, fontWeight: '700', color: COLORS.skyDark },
  statusPill: {
    backgroundColor: COLORS.skySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusPillText: { fontSize: 11, fontWeight: '700', color: COLORS.skyDark },
  feedbackBox: {
    backgroundColor: COLORS.skySoft,
    borderRadius: 10,
    padding: 10,
    marginTop: 8,
  },
  feedbackLabel: { fontSize: 11, fontWeight: '700', color: COLORS.skyDark },
  feedbackText: { fontSize: 12, color: COLORS.text, marginTop: 2 },
  reportSubjectRow: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  receiptBtn: {
    marginTop: 10,
    backgroundColor: COLORS.sky,
    borderRadius: 10,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  receiptBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  noticeBody: { fontSize: 13, color: COLORS.text, marginTop: 6, lineHeight: 18 },
  bottomBar: {
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
    paddingVertical: 6,
  },
  bottomTab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  bottomTabText: { fontSize: 10, fontWeight: '600', color: COLORS.textMuted },
  bottomTabTextActive: { color: COLORS.sky, fontWeight: '800' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 16,
    maxHeight: '85%',
  },
  profileRow: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  profileKey: { fontSize: 11, color: COLORS.textMuted, fontWeight: '700' },
  profileVal: { fontSize: 13, color: COLORS.text, fontWeight: '600', marginTop: 2 },
});
