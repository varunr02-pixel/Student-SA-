import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BoardBadge } from '../components/BoardBadge';
import { ReceiptModal } from '../components/ReceiptModal';
import { useAcademy } from '../context/AcademyContext';
import { BOARD_SUBJECT_PRESETS } from '../data/seedData';
import { COLORS } from '../theme';
import {
  ALL_GRADES,
  SCHOOL_LEVEL_CLASSES,
  formatCurrency,
  getFeeDueStatus,
  getTodayISO,
} from '../utils';

const ADMIN_TABS = [
  { id: 'overview', label: 'Overview', icon: 'grid-outline' },
  { id: 'students', label: 'Students', icon: 'people-outline' },
  { id: 'attendance', label: 'Biometric', icon: 'finger-print-outline' },
  { id: 'fees', label: 'Fees', icon: 'receipt-outline' },
  { id: 'notices', label: 'Notices', icon: 'megaphone-outline' },
];

export function AdminPanelScreen() {
  const {
    students,
    batches,
    attendance,
    fees,
    auditLogs,
    notices,
    addStudent,
    deleteStudent,
    toggleAttendanceCheck,
    createStudentFeePlan,
    confirmPayment,
    addNotice,
    deleteNotice,
    resetDemoData,
    logout,
  } = useAcademy();

  const [tab, setTab] = useState('overview');
  const [search, setSearch] = useState('');
  const [boardFilter, setBoardFilter] = useState('ALL');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [selectedStudentId, setSelectedStudentId] = useState(null);

  // Register No Kiosk
  const [regInput, setRegInput] = useState('');
  const [method, setMethod] = useState('Biometric Scan');
  const [bioMsg, setBioMsg] = useState('');

  // Receipt & Payment Confirmation
  const [receiptFee, setReceiptFee] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [payMode, setPayMode] = useState('UPI / GPay / PhonePe');
  const [payRef, setPayRef] = useState('');

  // Add Student Modal
  const [addStudentOpen, setAddStudentOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newFather, setNewFather] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newBoard, setNewBoard] = useState('CBSE');
  const [newGrade, setNewGrade] = useState('Class 10');
  const [newSchool, setNewSchool] = useState('');

  // Add Fee Plan inside Student Modal
  const [addFeeOpen, setAddFeeOpen] = useState(false);
  const [feeTitle, setFeeTitle] = useState('Academic Tuition Fee');
  const [totalFee, setTotalFee] = useState('30000');
  const [initialPaid, setInitialPaid] = useState('5000');
  const [installmentCount, setInstallmentCount] = useState('10');

  // Notices form
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');

  const todayISO = getTodayISO();
  const activeStudents = students.filter((s) => s.active);
  const pendingFees = fees.filter((f) => f.status === 'Pending');
  const paidFees = fees.filter((f) => f.status === 'Paid');
  const todayAttCount = attendance.filter((a) => a.date === todayISO).length;

  const filteredStudents = useMemo(() => {
    return activeStudents.filter((s) => {
      if (boardFilter !== 'ALL' && s.board !== boardFilter) return false;
      if (levelFilter !== 'ALL' && !SCHOOL_LEVEL_CLASSES[levelFilter].includes(s.grade)) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          s.fullName.toLowerCase().includes(q) ||
          s.admissionNo.toLowerCase().includes(q) ||
          s.primaryPhone.includes(q)
        );
      }
      return true;
    });
  }, [activeStudents, boardFilter, levelFilter, search]);

  const kioskStudent = useMemo(() => {
    const q = regInput.trim().toLowerCase();
    if (!q) return null;
    return (
      activeStudents.find((s) => s.admissionNo.toLowerCase() === q) ||
      activeStudents.find((s) => s.admissionNo.toLowerCase().endsWith(q)) ||
      activeStudents.find((s) => s.admissionNo.toLowerCase().includes(q)) ||
      null
    );
  }, [activeStudents, regInput]);

  const selectedStudent = activeStudents.find((s) => s.id === selectedStudentId) || null;
  const receiptStudent = receiptFee
    ? students.find((s) => s.id === receiptFee.studentId) || null
    : null;

  const handleCreateStudent = () => {
    if (!newName.trim() || !newFather.trim() || !newPhone.trim()) {
      Alert.alert('Missing Details', 'Enter Student Name, Father Name, and Phone Number.');
      return;
    }
    const matchedBatch =
      batches.find((b) => b.board === newBoard) || batches[0];
    const created = addStudent({
      admissionNo: '',
      fullName: newName.trim(),
      fatherName: newFather.trim(),
      board: newBoard,
      grade: newGrade,
      batchId: matchedBatch?.id || '',
      schoolName: newSchool.trim() || 'Samskruthi Partner School',
      joiningDate: todayISO,
      primaryPhone: newPhone.replace(/\D/g, ''),
      concessionAmount: 0,
      subjects: BOARD_SUBJECT_PRESETS[newBoard] || [],
      biometricPin: String(1000 + students.length + 1),
      biometricEnrolled: true,
      portalPin: '1234',
      notes: '',
    });
    setAddStudentOpen(false);
    setNewName('');
    setNewFather('');
    setNewPhone('');
    setNewSchool('');
    setSelectedStudentId(created.id);
  };

  const handleConfirmPaymentSubmit = () => {
    if (!confirmTarget) return;
    const entry = confirmPayment({
      installmentId: confirmTarget.id,
      paymentMode: payMode,
      transactionRef: payRef,
      paidDate: todayISO,
    });
    if (entry) {
      setConfirmTarget(null);
      setPayRef('');
      Alert.alert('Payment Confirmed', `Receipt ${entry.receiptNo} synced to Student Portal.`);
    }
  };

  const handleCreateFeePlan = () => {
    if (!selectedStudent) return;
    createStudentFeePlan({
      studentId: selectedStudent.id,
      title: feeTitle,
      totalFee: Number(totalFee) || 0,
      initialPaid: Number(initialPaid) || 0,
      initialPaymentMode: 'Cash',
      initialTransactionRef: 'INITIAL',
      installmentCount: Math.min(12, Math.max(1, Number(installmentCount) || 1)),
      startDate: todayISO,
    });
    setAddFeeOpen(false);
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Image source={require('../../assets/logo.png')} style={styles.headerLogo} resizeMode="contain" />
          <View style={{ marginLeft: 8 }}>
            <Text style={styles.headerName}>Admin Panel</Text>
            <Text style={styles.headerMeta}>Kruthi (Admin)</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity onPress={resetDemoData} style={styles.resetBtn}>
            <Text style={styles.resetBtnText}>Reset</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={logout}>
            <Ionicons name="log-out-outline" size={22} color={COLORS.rose} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollBody}>
        {tab === 'overview' && (
          <View style={{ gap: 12 }}>
            <Text style={styles.pageTitle}>Academy Dashboard</Text>
            <View style={styles.grid2}>
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>Active Students</Text>
                <Text style={[styles.statVal, { color: COLORS.skyDark }]}>
                  {activeStudents.length}
                </Text>
                <Text style={styles.mutedSmall}>{batches.length} Batches</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>Biometric Today</Text>
                <Text style={[styles.statVal, { color: COLORS.emerald }]}>
                  {todayAttCount} / {activeStudents.length}
                </Text>
                <Text style={styles.mutedSmall}>{todayISO}</Text>
              </View>
            </View>
            <View style={styles.grid2}>
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>Collected Fees</Text>
                <Text style={[styles.statVal, { color: COLORS.emerald }]}>
                  {formatCurrency(paidFees.reduce((s, f) => s + f.netAmount, 0))}
                </Text>
                <Text style={styles.mutedSmall}>{paidFees.length} receipts</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>Pending Dues</Text>
                <Text style={[styles.statVal, { color: COLORS.orange }]}>
                  {formatCurrency(pendingFees.reduce((s, f) => s + f.netAmount, 0))}
                </Text>
                <Text style={styles.mutedSmall}>{pendingFees.length} installments</Text>
              </View>
            </View>

            <TouchableOpacity onPress={() => setTab('students')} style={styles.quickActionCard}>
              <Ionicons name="people" size={22} color={COLORS.sky} />
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Manage Students &amp; Fee Plans</Text>
                <Text style={styles.mutedSmall}>
                  Add admissions, open student workspace, confirm payments
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setTab('attendance')} style={styles.quickActionCard}>
              <Ionicons name="finger-print" size={22} color={COLORS.orange} />
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Biometric Register Kiosk</Text>
                <Text style={styles.mutedSmall}>
                  Enter Register Number for instant Check-In / Check-Out
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>
        )}

        {tab === 'students' && (
          <View style={{ gap: 10 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.pageTitle}>Students ({filteredStudents.length})</Text>
              <TouchableOpacity
                onPress={() => setAddStudentOpen(true)}
                style={styles.addBtn}
              >
                <Ionicons name="add" size={16} color={COLORS.white} />
                <Text style={styles.addBtnText}>Add Student</Text>
              </TouchableOpacity>
            </View>

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search name, register no, or phone..."
              style={styles.searchInput}
            />

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {['ALL', 'State', 'CBSE', 'ICSE'].map((b) => (
                <TouchableOpacity
                  key={b}
                  onPress={() => setBoardFilter(b)}
                  style={[styles.chip, boardFilter === b && styles.chipActive]}
                >
                  <Text style={[styles.chipText, boardFilter === b && styles.chipTextActive]}>
                    {b === 'ALL' ? 'All Boards' : b}
                  </Text>
                </TouchableOpacity>
              ))}
              {['ALL', 'Lower Primary', 'Upper Primary', 'High School'].map((lvl) => (
                <TouchableOpacity
                  key={lvl}
                  onPress={() => setLevelFilter(lvl)}
                  style={[styles.chip, levelFilter === lvl && styles.chipOrangeActive]}
                >
                  <Text style={[styles.chipText, levelFilter === lvl && styles.chipTextActive]}>
                    {lvl === 'ALL' ? 'All Levels' : lvl}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {filteredStudents.map((s) => {
              const dueCount = fees.filter(
                (f) => f.studentId === s.id && f.status === 'Pending'
              ).length;
              return (
                <TouchableOpacity
                  key={s.id}
                  onPress={() => setSelectedStudentId(s.id)}
                  style={styles.card}
                >
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{s.fullName}</Text>
                      <Text style={styles.mutedSmall}>
                        {s.admissionNo} · {s.grade} · {s.primaryPhone}
                      </Text>
                    </View>
                    <BoardBadge board={s.board} />
                  </View>
                  <View style={[styles.rowBetween, { marginTop: 8 }]}>
                    <Text style={styles.mutedSmall}>Father: {s.fatherName}</Text>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: dueCount > 0 ? COLORS.orange : COLORS.emerald,
                      }}
                    >
                      {dueCount > 0 ? `${dueCount} Due` : 'All Paid'}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {tab === 'attendance' && (
          <View style={{ gap: 12 }}>
            <Text style={styles.pageTitle}>Biometric Attendance Kiosk</Text>
            <View style={styles.card}>
              <Text style={styles.inputLabel}>Student Register Number</Text>
              <TextInput
                value={regInput}
                onChangeText={setRegInput}
                placeholder="e.g. SA-2026-001 or 001"
                style={styles.searchInput}
              />

              <Text style={[styles.inputLabel, { marginTop: 10 }]}>Verification Method</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                {['Biometric Scan', 'Admin Manual'].map((m) => (
                  <TouchableOpacity
                    key={m}
                    onPress={() => setMethod(m)}
                    style={[
                      styles.methodBtn,
                      method === m && { backgroundColor: COLORS.sky, borderColor: COLORS.sky },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: method === m ? COLORS.white : COLORS.text,
                      }}
                    >
                      {m}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {kioskStudent ? (
                <View style={styles.kioskMatched}>
                  <Text style={styles.cardTitle}>{kioskStudent.fullName}</Text>
                  <Text style={styles.mutedSmall}>
                    {kioskStudent.admissionNo} · {kioskStudent.board} {kioskStudent.grade}
                  </Text>
                </View>
              ) : regInput.trim() ? (
                <Text style={{ color: COLORS.rose, fontSize: 12, marginTop: 8 }}>
                  No active student matched that register number.
                </Text>
              ) : null}

              <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                <TouchableOpacity
                  disabled={!kioskStudent}
                  onPress={() => {
                    if (!kioskStudent) return;
                    toggleAttendanceCheck(kioskStudent.id, 'check-in', method);
                    setBioMsg(`${kioskStudent.fullName} checked in via ${method}`);
                  }}
                  style={[
                    styles.actionBtn,
                    { backgroundColor: kioskStudent ? COLORS.emerald : COLORS.textSubtle },
                  ]}
                >
                  <Text style={styles.addBtnText}>Check In</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  disabled={!kioskStudent}
                  onPress={() => {
                    if (!kioskStudent) return;
                    toggleAttendanceCheck(kioskStudent.id, 'check-out', method);
                    setBioMsg(`${kioskStudent.fullName} checked out via ${method}`);
                  }}
                  style={[
                    styles.actionBtn,
                    { backgroundColor: kioskStudent ? COLORS.orange : COLORS.textSubtle },
                  ]}
                >
                  <Text style={styles.addBtnText}>Check Out</Text>
                </TouchableOpacity>
              </View>

              {bioMsg ? (
                <Text style={{ color: COLORS.emerald, fontSize: 12, fontWeight: '700', marginTop: 8 }}>
                  {bioMsg}
                </Text>
              ) : null}
            </View>

            <Text style={styles.cardTitle}>Today&apos;s Student Log ({todayISO})</Text>
            {activeStudents.map((s) => {
              const rec = attendance.find((a) => a.studentId === s.id && a.date === todayISO);
              return (
                <View key={s.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View>
                      <Text style={styles.cardTitle}>{s.fullName}</Text>
                      <Text style={styles.mutedSmall}>
                        {s.admissionNo} · In: {rec?.checkInTime || '—'} · Out: {rec?.checkOutTime || '—'}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      <TouchableOpacity
                        onPress={() => toggleAttendanceCheck(s.id, 'check-in', 'Admin Manual')}
                        style={[styles.miniBtn, { backgroundColor: COLORS.emeraldSoft }]}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '700', color: COLORS.emerald }}>In</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => toggleAttendanceCheck(s.id, 'check-out', 'Admin Manual')}
                        style={[styles.miniBtn, { backgroundColor: COLORS.orangeSoft }]}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '700', color: COLORS.orange }}>Out</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {tab === 'fees' && (
          <View style={{ gap: 10 }}>
            <Text style={styles.pageTitle}>Fees &amp; Manual Receipts</Text>
            {fees.map((f) => {
              const stu = students.find((s) => s.id === f.studentId);
              const dueState = getFeeDueStatus(f);
              return (
                <View key={f.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{stu?.fullName || 'Student'}</Text>
                      <Text style={styles.mutedSmall}>{f.title}</Text>
                      <Text style={styles.mutedSmall}>Due: {f.dueDate}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.statVal}>{formatCurrency(f.netAmount)}</Text>
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '700',
                          color:
                            dueState === 'Paid'
                              ? COLORS.emerald
                              : dueState === 'Overdue'
                              ? COLORS.rose
                              : COLORS.orange,
                        }}
                      >
                        {dueState}
                      </Text>
                    </View>
                  </View>
                  {f.status === 'Pending' ? (
                    <TouchableOpacity
                      onPress={() => setConfirmTarget(f)}
                      style={[styles.receiptBtn, { backgroundColor: COLORS.emerald }]}
                    >
                      <Text style={styles.addBtnText}>Done Payment &amp; Issue Receipt</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      onPress={() => setReceiptFee(f)}
                      style={styles.receiptBtn}
                    >
                      <Text style={styles.addBtnText}>View Receipt ({f.receiptNo})</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}

            <Text style={[styles.cardTitle, { marginTop: 8 }]}>
              Audit Ledger ({auditLogs.length})
            </Text>
            {auditLogs.map((log) => (
              <View key={log.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>{log.studentName}</Text>
                  <Text style={{ fontWeight: '800', color: COLORS.emerald }}>
                    {formatCurrency(log.netAmount)}
                  </Text>
                </View>
                <Text style={styles.mutedSmall}>
                  {log.receiptNo} · {log.paymentMode} · {log.timestamp}
                </Text>
              </View>
            ))}
          </View>
        )}

        {tab === 'notices' && (
          <View style={{ gap: 10 }}>
            <Text style={styles.pageTitle}>Notices &amp; Holidays</Text>
            <View style={styles.card}>
              <Text style={styles.inputLabel}>Publish Notice</Text>
              <TextInput
                value={noticeTitle}
                onChangeText={setNoticeTitle}
                placeholder="Notice title"
                style={[styles.searchInput, { marginTop: 6 }]}
              />
              <TextInput
                value={noticeBody}
                onChangeText={setNoticeBody}
                placeholder="Notice details..."
                multiline
                style={[styles.searchInput, { height: 76, marginTop: 8, textAlignVertical: 'top', paddingTop: 10 }]}
              />
              <TouchableOpacity
                onPress={() => {
                  if (!noticeTitle.trim() || !noticeBody.trim()) return;
                  addNotice({
                    title: noticeTitle.trim(),
                    message: noticeBody.trim(),
                    type: 'General',
                    targetBatchId: 'ALL',
                    date: todayISO,
                    pinned: false,
                  });
                  setNoticeTitle('');
                  setNoticeBody('');
                }}
                style={[styles.addBtn, { marginTop: 10, justifyContent: 'center' }]}
              >
                <Text style={styles.addBtnText}>Publish Notice</Text>
              </TouchableOpacity>
            </View>

            {notices.map((n) => (
              <View key={n.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.cardTitle, { flex: 1 }]}>{n.title}</Text>
                  <TouchableOpacity onPress={() => deleteNotice(n.id)}>
                    <Ionicons name="trash-outline" size={18} color={COLORS.rose} />
                  </TouchableOpacity>
                </View>
                <Text style={styles.mutedSmall}>{n.date}</Text>
                <Text style={{ fontSize: 13, color: COLORS.text, marginTop: 4 }}>{n.message}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Bottom Tabs */}
      <View style={styles.bottomBar}>
        {ADMIN_TABS.map((t) => {
          const active = tab === t.id;
          return (
            <TouchableOpacity key={t.id} onPress={() => setTab(t.id)} style={styles.bottomTab}>
              <Ionicons name={t.icon} size={20} color={active ? COLORS.sky : COLORS.textMuted} />
              <Text style={[styles.bottomTabText, active && styles.bottomTabTextActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Student Management Modal */}
      <Modal
        visible={Boolean(selectedStudent)}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedStudentId(null)}
      >
        {selectedStudent && (
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pageTitle}>{selectedStudent.fullName}</Text>
                  <Text style={styles.mutedSmall}>
                    {selectedStudent.admissionNo} · {selectedStudent.board} {selectedStudent.grade}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setSelectedStudentId(null)}>
                  <Ionicons name="close" size={22} color={COLORS.textMuted} />
                </TouchableOpacity>
              </View>

              <ScrollView style={{ marginTop: 12 }} contentContainerStyle={{ gap: 10 }}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TouchableOpacity
                    onPress={() => toggleAttendanceCheck(selectedStudent.id, 'check-in', 'Admin Manual')}
                    style={[styles.actionBtn, { backgroundColor: COLORS.emerald }]}
                  >
                    <Text style={styles.addBtnText}>Check In</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => toggleAttendanceCheck(selectedStudent.id, 'check-out', 'Admin Manual')}
                    style={[styles.actionBtn, { backgroundColor: COLORS.orange }]}
                  >
                    <Text style={styles.addBtnText}>Check Out</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  onPress={() => setAddFeeOpen(true)}
                  style={[styles.addBtn, { justifyContent: 'center' }]}
                >
                  <Ionicons name="add" size={16} color={COLORS.white} />
                  <Text style={styles.addBtnText}>Add Fee Plan</Text>
                </TouchableOpacity>

                {fees
                  .filter((f) => f.studentId === selectedStudent.id)
                  .map((f) => (
                    <View key={f.id} style={styles.card}>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.cardTitle, { flex: 1 }]}>{f.title}</Text>
                        <Text style={styles.cardTitle}>{formatCurrency(f.netAmount)}</Text>
                      </View>
                      <Text style={styles.mutedSmall}>
                        Due {f.dueDate} · {f.status}
                      </Text>
                      {f.status === 'Pending' ? (
                        <TouchableOpacity
                          onPress={() => setConfirmTarget(f)}
                          style={[styles.receiptBtn, { backgroundColor: COLORS.emerald }]}
                        >
                          <Text style={styles.addBtnText}>Done Payment</Text>
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity onPress={() => setReceiptFee(f)} style={styles.receiptBtn}>
                          <Text style={styles.addBtnText}>Receipt ({f.receiptNo})</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  ))}

                <TouchableOpacity
                  onPress={() => {
                    deleteStudent(selectedStudent.id);
                    setSelectedStudentId(null);
                  }}
                  style={[styles.receiptBtn, { backgroundColor: COLORS.rose }]}
                >
                  <Text style={styles.addBtnText}>Delete Student</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        )}
      </Modal>

      {/* Add Student Modal */}
      <Modal
        visible={addStudentOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setAddStudentOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.pageTitle}>Add New Student</Text>
              <TouchableOpacity onPress={() => setAddStudentOpen(false)}>
                <Ionicons name="close" size={22} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ marginTop: 10 }} contentContainerStyle={{ gap: 8 }}>
              <TextInput value={newName} onChangeText={setNewName} placeholder="Student Full Name *" style={styles.searchInput} />
              <TextInput value={newFather} onChangeText={setNewFather} placeholder="Father / Guardian Name *" style={styles.searchInput} />
              <TextInput value={newPhone} onChangeText={setNewPhone} keyboardType="phone-pad" placeholder="Parent Login Mobile (10-digit) *" style={styles.searchInput} />
              <TextInput value={newSchool} onChangeText={setNewSchool} placeholder="School Name" style={styles.searchInput} />
              <Text style={styles.inputLabel}>Board</Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {['State', 'CBSE', 'ICSE'].map((b) => (
                  <TouchableOpacity
                    key={b}
                    onPress={() => setNewBoard(b)}
                    style={[styles.chip, newBoard === b && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, newBoard === b && styles.chipTextActive]}>{b}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.inputLabel}>Class</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {ALL_GRADES.map((g) => (
                  <TouchableOpacity
                    key={g}
                    onPress={() => setNewGrade(g)}
                    style={[styles.chip, newGrade === g && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, newGrade === g && styles.chipTextActive]}>{g}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity onPress={handleCreateStudent} style={[styles.addBtn, { justifyContent: 'center', marginTop: 8 }]}>
                <Text style={styles.addBtnText}>Save Student</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Add Fee Plan Modal */}
      <Modal
        visible={addFeeOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setAddFeeOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.pageTitle}>Add Fee Plan</Text>
              <TouchableOpacity onPress={() => setAddFeeOpen(false)}>
                <Ionicons name="close" size={22} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>
            <View style={{ gap: 8, marginTop: 10 }}>
              <TextInput value={feeTitle} onChangeText={setFeeTitle} placeholder="Fee Title" style={styles.searchInput} />
              <TextInput value={totalFee} onChangeText={setTotalFee} keyboardType="numeric" placeholder="Total Fee (₹)" style={styles.searchInput} />
              <TextInput value={initialPaid} onChangeText={setInitialPaid} keyboardType="numeric" placeholder="Initial Paid (₹)" style={styles.searchInput} />
              <TextInput value={installmentCount} onChangeText={setInstallmentCount} keyboardType="numeric" placeholder="Installments (1-12)" style={styles.searchInput} />
              <TouchableOpacity onPress={handleCreateFeePlan} style={[styles.addBtn, { justifyContent: 'center' }]}>
                <Text style={styles.addBtnText}>Create Fee Plan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Confirm Payment Modal */}
      <Modal
        visible={Boolean(confirmTarget)}
        animationType="fade"
        transparent
        onRequestClose={() => setConfirmTarget(null)}
      >
        {confirmTarget && (
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <Text style={styles.pageTitle}>Confirm Manual Payment</Text>
              <Text style={styles.mutedSmall}>
                {confirmTarget.title} · {formatCurrency(confirmTarget.netAmount)}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                {['UPI / GPay / PhonePe', 'Cash', 'Bank Transfer', 'Card'].map((m) => (
                  <TouchableOpacity
                    key={m}
                    onPress={() => setPayMode(m)}
                    style={[styles.chip, payMode === m && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, payMode === m && styles.chipTextActive]}>{m}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput
                value={payRef}
                onChangeText={setPayRef}
                placeholder="Transaction Ref / Note"
                style={[styles.searchInput, { marginTop: 10 }]}
              />
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                <TouchableOpacity
                  onPress={() => setConfirmTarget(null)}
                  style={[styles.actionBtn, { backgroundColor: COLORS.textMuted }]}
                >
                  <Text style={styles.addBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleConfirmPaymentSubmit}
                  style={[styles.actionBtn, { backgroundColor: COLORS.emerald }]}
                >
                  <Text style={styles.addBtnText}>Confirm &amp; Receipt</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </Modal>

      <ReceiptModal
        fee={receiptFee}
        student={receiptStudent}
        batch={batches.find((b) => b.id === receiptStudent?.batchId)}
        onClose={() => setReceiptFee(null)}
      />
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
  headerLeft: { flexDirection: 'row', alignItems: 'center' },
  headerLogo: { width: 92, height: 32 },
  headerName: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  headerMeta: { fontSize: 11, color: COLORS.skyDark, fontWeight: '600' },
  resetBtn: {
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  resetBtnText: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted },
  scrollBody: { padding: 14, paddingBottom: 24, gap: 10 },
  pageTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text },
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
  quickActionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  cardTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  mutedSmall: { fontSize: 12, color: COLORS.textMuted },
  addBtn: {
    backgroundColor: COLORS.sky,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  searchInput: {
    height: 44,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: COLORS.white,
    fontSize: 13,
    color: COLORS.text,
  },
  inputLabel: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  chipActive: { backgroundColor: COLORS.sky, borderColor: COLORS.sky },
  chipOrangeActive: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  chipText: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted },
  chipTextActive: { color: COLORS.white },
  methodBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    backgroundColor: COLORS.bg,
  },
  kioskMatched: {
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: COLORS.skySoft,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  receiptBtn: {
    marginTop: 10,
    backgroundColor: COLORS.sky,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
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
    padding: 14,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 16,
    maxHeight: '88%',
  },
});
