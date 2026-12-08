import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AcademyProvider, useAcademy } from './src/context/AcademyContext';
import { AdminPanelScreen } from './src/screens/AdminPanelScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { StudentPortalScreen } from './src/screens/StudentPortalScreen';
import { COLORS } from './src/theme';

function RootNavigator() {
  const { session, hydrated } = useAcademy();
  if (!hydrated) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.skySoft }}>
        <ActivityIndicator size="large" color={COLORS.sky} />
      </View>
    );
  }
  if (!session) return <LoginScreen />;
  if (session.role === 'admin') return <AdminPanelScreen />;
  return <StudentPortalScreen />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AcademyProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </AcademyProvider>
    </SafeAreaProvider>
  );
}
