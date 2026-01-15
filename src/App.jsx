import { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Layout from './components/Layout';
import StudentList from './components/StudentList';
import AddStudentModal from './components/AddStudentModal';
import Login from './components/Login';

function App() {
    const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);

    return (
        <AppProvider>
            <AppContent />
        </AppProvider>
    );
}

function AppContent() {
    const { user, loading } = useApp();
    const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);

    if (loading) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-bg-app)', color: 'var(--color-text-muted)' }}>
                Ładowanie...
            </div>
        );
    }

    if (!user) {
        return <Login />;
    }

    return (
        <Layout>
            <div style={{ marginBottom: '2rem' }}>
                <button
                    className="btn btn-primary"
                    style={{ width: '100%', padding: '0.75rem', fontSize: '1rem' }}
                    onClick={() => setIsAddStudentOpen(true)}
                >
                    + Dodaj Nowego Ucznia
                </button>
            </div>

            <StudentList />

            {isAddStudentOpen && (
                <AddStudentModal onClose={() => setIsAddStudentOpen(false)} />
            )}
        </Layout>
    );
}

export default App;
