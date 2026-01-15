import { useApp } from '../context/AppContext';
import { LayoutDashboard, Wallet, Users, GraduationCap, LogOut } from 'lucide-react';

function StatCard({ icon: Icon, label, value, trend }) {
    return (
        <div className="stat-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <div style={{ padding: '0.5rem', background: 'rgba(56, 189, 248, 0.1)', borderRadius: '0.5rem', color: 'var(--color-brand-400)' }}>
                    <Icon size={20} />
                </div>
                <span className="stat-label" style={{ marginBottom: 0 }}>{label}</span>
            </div>
            <div>
                <div className="stat-value">{value}</div>
                {trend && <div style={{ fontSize: '0.75rem', color: 'var(--color-text-dim)', marginTop: '0.25rem' }}>{trend}</div>}
            </div>
        </div>
    );
}

export default function Layout({ children }) {
    const { students, logout } = useApp();

    const totalStudents = students.length;

    // Calculate stats
    let totalUnpaidAmount = 0;
    let totalWeeklyHours = 0;

    students.forEach(s => {
        // Sum fixed weekly hours
        totalWeeklyHours += (s.weeklyHours || 0);

        s.lessons.forEach(l => {
            if (!l.isPaid) {
                // Fallback for legacy lessons without price (assume default rate or just 0)
                const lessonPrice = l.price !== undefined ? l.price : 0;
                totalUnpaidAmount += lessonPrice;
            }
        })
    });

    return (
        <div className="container">
            <div className="glass-panel" style={{ height: '100%', padding: '1.5rem', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem', paddingLeft: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ background: 'linear-gradient(135deg, var(--color-brand-600), var(--color-brand-400))', padding: '0.5rem', borderRadius: '0.5rem' }}>
                            <GraduationCap size={24} color="white" />
                        </div>
                        <h1 style={{ fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.025em' }}>TutorFlow</h1>
                    </div>
                    <button
                        onClick={logout}
                        className="btn"
                        style={{
                            background: 'var(--color-bg-secondary)',
                            border: '1px solid var(--color-border-subtle)',
                            padding: '0.5rem',
                            color: 'var(--color-text-muted)',
                            minHeight: 'auto'
                        }}
                        title="Wyloguj się"
                    >
                        <LogOut size={20} />
                    </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', width: '100%' }}>
                    <StatCard
                        icon={Users}
                        label="Aktywni Uczniowie"
                        value={totalStudents}
                        trend="Razem"
                    />
                    <StatCard
                        icon={LayoutDashboard}
                        label="Godziny / Tydzień"
                        value={`${totalWeeklyHours}h`}
                        trend="Stałe zajęcia"
                    />
                    <StatCard
                        icon={Wallet}
                        label="Do Zapłaty (Razem)"
                        value={`${totalUnpaidAmount} PLN`}
                        trend="Suma zaległości"
                    />
                </div>
            </div>

            <main style={{ animation: 'slideInUp 0.5s ease-out' }}>
                {children}
            </main>
        </div>
    );
}
