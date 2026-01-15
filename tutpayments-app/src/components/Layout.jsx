import { useApp } from '../context/AppContext';
import { LayoutDashboard, Wallet, Users } from 'lucide-react';

function StatCard({ icon: Icon, label, value, trend }) {
    return (
        <div className="stat-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <div style={{ padding: '0.5rem', background: 'var(--color-brand-50)', borderRadius: '0.5rem', color: 'var(--color-brand-600)' }}>
                    <Icon size={20} />
                </div>
                <span className="stat-label" style={{ marginBottom: 0 }}>{label}</span>
            </div>
            <div>
                <div className="stat-value">{value}</div>
                {trend && <div style={{ fontSize: '0.75rem', color: 'var(--color-slate-600)', marginTop: '0.25rem' }}>{trend}</div>}
            </div>
        </div>
    );
}

export default function Layout({ children }) {
    const { students } = useApp();

    const totalStudents = students.length;

    // Calculate stats
    let totalUnpaidLessons = 0;
    let totalRevenue = 0; // Assuming 1 lesson = 1 unit for now, purely counting paid lessons

    students.forEach(s => {
        s.lessons.forEach(l => {
            if (!l.isPaid) totalUnpaidLessons++;
            else totalRevenue++;
        })
    });

    return (
        <div className="container">
            <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                    <div style={{ background: 'linear-gradient(135deg, var(--color-brand-600), var(--color-brand-500))', padding: '0.5rem', borderRadius: '0.75rem', color: 'white' }}>
                        <LayoutDashboard size={24} />
                    </div>
                    <h1 style={{ color: 'white', fontSize: '2rem', fontWeight: 700 }}>TutPayments</h1>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', width: '100%' }}>
                    <StatCard
                        icon={Users}
                        label="Aktywni Uczniowie"
                        value={totalStudents}
                        trend="Razem"
                    />
                    <StatCard
                        icon={Wallet}
                        label="Zaległe Lekcje"
                        value={totalUnpaidLessons}
                        trend="Do opłacenia"
                    />
                    {/* Can add revenue here if we add price per lesson later */}
                </div>
            </header>

            <main style={{ animation: 'slideInUp 0.5s ease-out' }}>
                {children}
            </main>
        </div>
    );
}
