import { Ionicons } from '@expo/vector-icons';
import { Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAcademy } from '../context/AcademyContext';
import { COLORS } from '../theme';
import { formatCurrency, numberToIndianWords } from '../utils';

export function ReceiptModal({ fee, student, batch, onClose }) {
  const { fees } = useAcademy();
  if (!fee || !student) return null;

  const studentFees = fees.filter((f) => f.studentId === student.id);
  const totalPaid = studentFees
    .filter((f) => f.status === 'Paid')
    .reduce((sum, f) => sum + f.netAmount, 0);
  const totalBalance = studentFees
    .filter((f) => f.status === 'Pending')
    .reduce((sum, f) => sum + f.netAmount, 0);

  return (
    <Modal visible={Boolean(fee)} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.toolbar}>
            <View style={styles.toolbarTitleRow}>
              <Ionicons name="checkmark-circle" size={18} color={COLORS.emerald} />
              <Text style={styles.toolbarTitle}>Official Fee Receipt</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.sheet}>
            <Image
              source={require('../../assets/logo.png')}
              style={styles.watermark}
              resizeMode="contain"
            />

            <View style={styles.letterhead}>
              <Image
                source={require('../../assets/logo.png')}
                style={styles.logo}
                resizeMode="contain"
              />
              <View style={styles.receiptPill}>
                <Text style={styles.receiptPillText}>FEE RECEIPT</Text>
                <Text style={styles.receiptSubText}>A5 Copy</Text>
              </View>
            </View>

            <View style={styles.infoBox}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Receipt No</Text>
                <Text style={[styles.infoValue, { color: COLORS.skyDark }]}>
                  {fee.receiptNo || '—'}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Date</Text>
                <Text style={styles.infoValue}>{fee.paidDate || '—'}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Student Name</Text>
                <Text style={styles.infoValue}>{student.fullName}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Register No</Text>
                <Text style={styles.infoValue}>{student.admissionNo}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Father / Guardian</Text>
                <Text style={styles.infoValue}>{student.fatherName}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Board / Class</Text>
                <Text style={styles.infoValue}>
                  {student.board} · {student.grade}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Batch</Text>
                <Text style={styles.infoValue}>{batch?.name || student.grade}</Text>
              </View>
            </View>

            <View style={styles.tableBox}>
              <View style={styles.tableHeader}>
                <Text style={styles.tableHeaderText}>Particulars</Text>
                <Text style={styles.tableHeaderText}>Amount</Text>
              </View>
              <View style={styles.tableRow}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={styles.particularTitle}>{fee.title}</Text>
                  <Text style={styles.particularSub}>Due Date: {fee.dueDate}</Text>
                  {fee.concessionAmount > 0 && (
                    <Text style={[styles.particularSub, { color: COLORS.emerald }]}>
                      Concession Applied: -{formatCurrency(fee.concessionAmount)}
                    </Text>
                  )}
                </View>
                <Text style={styles.amountValue}>{formatCurrency(fee.netAmount)}</Text>
              </View>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total Paid</Text>
                <Text style={styles.totalAmount}>{formatCurrency(fee.netAmount)}</Text>
              </View>
            </View>

            <View style={styles.wordsBox}>
              <Text style={styles.wordsLabel}>Amount in Words: </Text>
              <Text style={styles.wordsText}>{numberToIndianWords(fee.netAmount)}</Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryText}>
                Paid to Date: <Text style={styles.bold}>{formatCurrency(totalPaid)}</Text>
              </Text>
              <Text style={styles.summaryText}>
                Balance Fee:{' '}
                <Text
                  style={[
                    styles.bold,
                    { color: totalBalance > 0 ? COLORS.orange : COLORS.emerald },
                  ]}
                >
                  {formatCurrency(totalBalance)}
                </Text>
              </Text>
            </View>

            <View style={styles.footer}>
              <View style={{ flex: 1 }}>
                <Text style={styles.footerMeta}>
                  Mode: <Text style={styles.bold}>{fee.paymentMode || 'Cash'}</Text>
                </Text>
                <Text style={styles.footerMeta}>
                  Ref No: <Text style={styles.bold}>{fee.transactionRef || 'COUNTER'}</Text>
                </Text>
                <Text style={styles.footerMeta}>
                  Confirmed By: <Text style={styles.bold}>{fee.confirmedBy || 'Admin'}</Text>
                </Text>
              </View>
              <View style={styles.signBox}>
                <View style={styles.signLine} />
                <Text style={styles.signTitle}>Authorised Signatory</Text>
                <Text style={styles.signSub}>Samskruthi Academy</Text>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    padding: 14,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    maxHeight: '90%',
    overflow: 'hidden',
  },
  toolbar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.bg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toolbarTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toolbarTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  closeBtn: {
    padding: 4,
  },
  sheet: {
    padding: 16,
    position: 'relative',
  },
  watermark: {
    position: 'absolute',
    width: 220,
    height: 110,
    alignSelf: 'center',
    top: '36%',
    opacity: 0.08,
  },
  letterhead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.sky,
    marginBottom: 12,
  },
  logo: {
    width: 140,
    height: 46,
  },
  receiptPill: {
    backgroundColor: COLORS.skySoft,
    borderWidth: 1,
    borderColor: '#bae6fd',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    alignItems: 'flex-end',
  },
  receiptPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.skyDark,
  },
  receiptSubText: {
    fontSize: 10,
    color: COLORS.textMuted,
  },
  infoBox: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 10,
    backgroundColor: 'rgba(255,255,255,0.88)',
    marginBottom: 12,
    gap: 6,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  infoLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  infoValue: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'right',
    flexShrink: 1,
  },
  tableBox: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 10,
  },
  tableHeader: {
    backgroundColor: COLORS.skySoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  tableHeaderText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.skyDark,
    textTransform: 'uppercase',
  },
  tableRow: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  particularTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  particularSub: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  amountValue: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  totalRow: {
    backgroundColor: COLORS.bg,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  totalLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  totalAmount: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.emerald,
  },
  wordsBox: {
    backgroundColor: COLORS.bg,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  wordsLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  wordsText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.text,
  },
  summaryRow: {
    backgroundColor: COLORS.orangeSoft,
    borderWidth: 1,
    borderColor: '#fed7aa',
    borderRadius: 8,
    padding: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  summaryText: {
    fontSize: 11,
    color: COLORS.text,
  },
  bold: {
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: 6,
  },
  footerMeta: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginBottom: 2,
  },
  signBox: {
    alignItems: 'center',
    width: 120,
  },
  signLine: {
    width: '100%',
    height: 1,
    backgroundColor: COLORS.textSubtle,
    marginBottom: 4,
    marginTop: 20,
  },
  signTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.text,
  },
  signSub: {
    fontSize: 10,
    color: COLORS.skyDark,
  },
});
