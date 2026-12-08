import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAcademy } from '../context/AcademyContext';
import { COLORS } from '../theme';

export function LoginScreen() {
  const { loginAsParent, loginAsAdmin, biometricPhones } = useAcademy();
  const [roleTab, setRoleTab] = useState('parent');
  const [phone, setPhone] = useState('9876543210');
  const [pin, setPin] = useState('1234');
  const [adminUser, setAdminUser] = useState('admin');
  const [adminPass, setAdminPass] = useState('admin123');
  const [error, setError] = useState('');

  const handleParentLogin = () => {
    setError('');
    const res = loginAsParent(phone, pin, false);
    if (!res.ok) setError(res.error);
  };

  const handleBiometricUnlock = () => {
    setError('');
    const clean = phone.replace(/\D/g, '');
    if (!biometricPhones.includes(clean)) {
      setError('Biometric not yet enabled for this number. Sign in with PIN first.');
      return;
    }
    const res = loginAsParent(clean, pin, true);
    if (!res.ok) setError(res.error);
  };

  const handleAdminLogin = () => {
    setError('');
    if (adminUser.trim().toLowerCase() === 'admin' && adminPass === 'admin123') {
      loginAsAdmin();
    } else {
      setError('Invalid admin credentials (Demo: admin / admin123).');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <View style={styles.logoWrap}>
              <Image
                source={require('../../assets/logo.png')}
                style={styles.logo}
                resizeMode="contain"
              />
              <Text style={styles.subtitle}>Student &amp; Parent Mobile App</Text>
            </View>

            <View style={styles.switcher}>
              <TouchableOpacity
                onPress={() => {
                  setRoleTab('parent');
                  setError('');
                }}
                style={[styles.switchBtn, roleTab === 'parent' && styles.switchBtnActive]}
              >
                <Ionicons
                  name="people"
                  size={16}
                  color={roleTab === 'parent' ? COLORS.skyDark : COLORS.textMuted}
                />
                <Text style={[styles.switchText, roleTab === 'parent' && styles.switchTextActive]}>
                  Student / Parent
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setRoleTab('admin');
                  setError('');
                }}
                style={[styles.switchBtn, roleTab === 'admin' && styles.switchBtnActive]}
              >
                <Ionicons
                  name="shield-checkmark"
                  size={16}
                  color={roleTab === 'admin' ? COLORS.skyDark : COLORS.textMuted}
                />
                <Text style={[styles.switchText, roleTab === 'admin' && styles.switchTextActive]}>
                  Admin Panel
                </Text>
              </TouchableOpacity>
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {roleTab === 'parent' ? (
              <View style={styles.form}>
                <Text style={styles.heading}>Parent &amp; Student Login</Text>
                <Text style={styles.helper}>
                  Enter the registered 10-digit mobile number to view siblings, attendance, fees &amp; weekly reports.
                </Text>

                <Text style={styles.label}>REGISTERED MOBILE NUMBER</Text>
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  maxLength={10}
                  placeholder="Enter 10-digit mobile number"
                  style={styles.input}
                />

                <Text style={styles.label}>PORTAL PIN</Text>
                <TextInput
                  value={pin}
                  onChangeText={setPin}
                  keyboardType="number-pad"
                  secureTextEntry
                  maxLength={4}
                  placeholder="Enter 4-digit PIN"
                  style={styles.input}
                />

                <View style={styles.btnRow}>
                  <TouchableOpacity onPress={handleParentLogin} style={styles.primaryBtn}>
                    <Text style={styles.primaryBtnText}>Sign In</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={handleBiometricUnlock} style={styles.bioBtn}>
                    <Ionicons name="finger-print" size={18} color={COLORS.skyDark} />
                    <Text style={styles.bioBtnText}>Biometric</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.demoBox}>
                  <Text style={styles.demoTitle}>Demo Accounts</Text>
                  <TouchableOpacity
                    onPress={() => {
                      setPhone('9876543210');
                      setPin('1234');
                      setError('');
                    }}
                  >
                    <Text style={styles.demoLink}>
                      Siblings Family: 9876543210 · PIN 1234 (Aarav &amp; Diya)
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      setPhone('9123456780');
                      setPin('1234');
                      setError('');
                    }}
                  >
                    <Text style={styles.demoLink}>
                      Single Student: 9123456780 · PIN 1234 (Rohan)
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.form}>
                <Text style={styles.heading}>Academy Admin Login</Text>
                <Text style={styles.helper}>
                  Manage admissions, biometric check-ins, manual fees, receipts, and notices.
                </Text>

                <Text style={styles.label}>ADMIN USERNAME</Text>
                <TextInput
                  value={adminUser}
                  onChangeText={setAdminUser}
                  autoCapitalize="none"
                  placeholder="admin"
                  style={styles.input}
                />

                <Text style={styles.label}>PASSWORD</Text>
                <TextInput
                  value={adminPass}
                  onChangeText={setAdminPass}
                  secureTextEntry
                  placeholder="admin123"
                  style={styles.input}
                />

                <TouchableOpacity onPress={handleAdminLogin} style={styles.orangeBtn}>
                  <Text style={styles.primaryBtnText}>Open Admin Panel</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.skySoft,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 18,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: '#bae6fd',
    shadowColor: '#0f172a',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  logoWrap: {
    alignItems: 'center',
    marginBottom: 16,
  },
  logo: {
    width: 190,
    height: 62,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.orange,
    marginTop: 4,
  },
  switcher: {
    flexDirection: 'row',
    backgroundColor: COLORS.skySoft,
    padding: 4,
    borderRadius: 14,
    marginBottom: 16,
    gap: 4,
  },
  switchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  switchBtnActive: {
    backgroundColor: COLORS.white,
    elevation: 1,
  },
  switchText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  switchTextActive: {
    color: COLORS.skyDark,
    fontWeight: '700',
  },
  errorBox: {
    backgroundColor: COLORS.roseSoft,
    borderColor: '#fecdd3',
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
  },
  errorText: {
    color: COLORS.rose,
    fontSize: 12,
    fontWeight: '600',
  },
  form: {
    gap: 8,
  },
  heading: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  helper: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 6,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 4,
  },
  input: {
    height: 46,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 14,
    backgroundColor: COLORS.white,
    color: COLORS.text,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  primaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.sky,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orangeBtn: {
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
  bioBtn: {
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#bae6fd',
    backgroundColor: COLORS.skySoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  bioBtnText: {
    color: COLORS.skyDark,
    fontSize: 13,
    fontWeight: '700',
  },
  demoBox: {
    marginTop: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  demoTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
  },
  demoLink: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.skyDark,
    paddingVertical: 2,
  },
});
