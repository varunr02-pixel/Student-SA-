import { AcademyProvider, useAcademy } from './context/AcademyContext';
import { LoginView } from './components/LoginView';
import { StudentPortal } from './components/StudentPortal';
import { AdminPanel } from './components/admin/AdminPanel';
function AppRouter() {
    const { session } = useAcademy();
    if (!session)
        return <LoginView />;
    if (session.role === 'admin')
        return <AdminPanel />;
    return <StudentPortal />;
}
export function App() {
    return (<AcademyProvider>
      <AppRouter />
    </AcademyProvider>);
}
export default App;
