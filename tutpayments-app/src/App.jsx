import { useState } from 'react';
import { AppProvider } from './context/AppContext';
import Layout from './components/Layout';
import StudentList from './components/StudentList';
import AddStudentModal from './components/AddStudentModal';
import { Plus } from 'lucide-react';

function App() {
    const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);

    return (
        <AppProvider>
            <Layout>
                <div style={{ marginBottom: '2rem' }}>
                    <button
                        className="btn btn-primary"
                        style={{ width: '100%', padding: '1rem', fontSize: '1rem', gap: '0.75rem', borderRadius: 'var(--radius-lg)' }}
                        onClick={() => setIsAddStudentOpen(true)}
                    >
                        <Plus size={24} />
                        Dodaj Nowego Ucznia
                    </button>
                </div>

                <StudentList />

                {isAddStudentOpen && (
                    <AddStudentModal onClose={() => setIsAddStudentOpen(false)} />
                )}
            </Layout>
        </AppProvider>
    );
}

export default App;
