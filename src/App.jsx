import { useState } from 'react';
import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Layout from './components/Layout';
import StudentList from './components/StudentList';
import AddStudentModal from './components/AddStudentModal';
import TodoListModal from './components/TodoListModal';
import Login from './components/Login';
import CalendarModal from './components/CalendarModal';
import StudentPortal from './components/StudentPortal';
import { UserPlus, ListChecks, Calendar as CalendarIcon } from 'lucide-react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error("ErrorBoundary caught error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div style={{ padding: '2rem', color: 'red', background: '#fff' }}>
                    <h2>Wystąpił błąd aplikacji:</h2>
                    <pre style={{ whiteSpace: 'pre-wrap', marginTop: '1rem' }}>{this.state.error?.toString()}</pre>
                </div>
            );
        }
        return this.props.children;
    }
}

function App() {
    // Check for Student Portal params immediately
    const urlParams = new URLSearchParams(window.location.search);
    let studentId = urlParams.get('studentId');
    const tutorId = urlParams.get('tutorId');

    // Advanced Routing: Check for /Name-Surname/ID pattern
    if (!studentId) {
        const pathSegments = window.location.pathname.split('/').filter(p => p && p !== 'index.html');
        // pattern: /Name-Surname/ID (length >= 2)
        if (pathSegments.length >= 2) {
            studentId = pathSegments[pathSegments.length - 1]; // Assume ID is the last segment
        } else if (pathSegments.length === 1) {
            // potential edge case: /ID only?
            studentId = pathSegments[0];
        }
    }

    if (studentId && tutorId) {
        return (
            <ErrorBoundary>
                <StudentPortal tutorId={tutorId} studentId={studentId} />
            </ErrorBoundary>
        );
    }


    return (
        <AppProvider>
            <ErrorBoundary>
                <AppContent />
            </ErrorBoundary>
        </AppProvider>
    );
}

function AppContent() {
    const { user, loading: authLoading } = useApp(); // Rename loading to authLoading
    const [isAddStudentModalOpen, setIsAddStudentModalOpen] = useState(false);
    const [isTodoModalOpen, setIsTodoModalOpen] = useState(false);
    const [isCalendarOpen, setIsCalendarOpen] = useState(false);

    if (authLoading) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: 'gray' }}>Ładowanie...</div>;

    if (!user) return <Login />;

    return (
        <Layout>
            <div style={{ position: 'relative' }}>
                <StudentList />

                <button
                    className="btn btn-secondary"
                    onClick={() => setIsCalendarOpen(true)}
                    style={{
                        position: 'fixed',
                        bottom: '10rem',
                        right: '2rem',
                        padding: '1rem',
                        borderRadius: '50%',
                        boxShadow: '0 4px 14px 0 rgba(0,0,0,0.2)',
                        zIndex: 50
                    }}
                    title="Kalendarz"
                >
                    <CalendarIcon size={24} />
                </button>

                <button
                    className="btn btn-secondary"
                    onClick={() => setIsTodoModalOpen(true)}
                    style={{
                        position: 'fixed',
                        bottom: '6rem',
                        right: '2rem',
                        padding: '1rem',
                        borderRadius: '50%',
                        boxShadow: '0 4px 14px 0 rgba(0,0,0,0.2)',
                        zIndex: 50
                    }}
                    title="Lista zadań"
                >
                    <ListChecks size={24} />
                </button>

                <button
                    className="btn btn-primary"
                    onClick={() => setIsAddStudentModalOpen(true)}
                    style={{
                        position: 'fixed',
                        bottom: '2rem',
                        right: '2rem',
                        padding: '1rem',
                        borderRadius: '50%',
                        boxShadow: '0 4px 14px 0 var(--color-brand-glow)',
                        zIndex: 50
                    }}
                    title="Dodaj ucznia"
                >
                    <UserPlus size={24} />
                </button>

                {isAddStudentModalOpen && (
                    <AddStudentModal
                        onClose={() => setIsAddStudentModalOpen(false)}
                    />
                )}

                {isTodoModalOpen && (
                    <TodoListModal
                        onClose={() => setIsTodoModalOpen(false)}
                    />
                )}

                {isCalendarOpen && (
                    <CalendarModal
                        onClose={() => setIsCalendarOpen(false)}
                    />
                )}
            </div>
        </Layout>
    );
}

export default App;
