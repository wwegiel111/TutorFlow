import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { LayoutDashboard, Wallet, Users, GraduationCap, LogOut, Clock, BarChart3, Download } from 'lucide-react';
import { generateMonthlyReport } from '../utils/pdfGenerator';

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
    const { students, logout, tutorName, updateTutorName } = useApp();
    const [showStats, setShowStats] = useState(false);

    const totalStudents = students.length;

    // Calculate stats
    let totalUnpaidAmount = 0;
    let totalWeeklyHours = 0;

    students.forEach(s => {
        // Sum fixed weekly hours
        totalWeeklyHours += (Number(s.weeklyHours) || 0);

        s.lessons.forEach(l => {
            // Only count unpaid lessons that are in the past
            if (!l.isPaid) {
                const lessonEndDateTime = new Date(`${l.date}T${l.time || '23:59'}`);
                if (lessonEndDateTime <= new Date()) {
                    // Fallback for legacy lessons without price (assume default rate or just 0)
                    const lessonPrice = l.price !== undefined ? l.price : 0;
                    totalUnpaidAmount += lessonPrice;
                }
            }
        })
    });

    return (
        <div className="container">
            <div className="glass-panel" style={{ height: '100%', padding: '1.5rem', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', paddingLeft: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ background: 'linear-gradient(135deg, var(--color-brand-600), var(--color-brand-400))', padding: '0.5rem', borderRadius: '0.5rem' }}>
                            <GraduationCap size={24} color="white" />
                        </div>
                        <div>
                            <h1 style={{ fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.025em', lineHeight: 1 }}>{tutorName || 'TutorFlow'}</h1>
                            <span style={{ fontSize: '0.65rem', color: 'var(--color-text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Believe in progress</span>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                        <button
                            onClick={() => setShowStats(!showStats)}
                            className="btn btn-secondary"
                            style={{
                                padding: '0.5rem 1rem',
                                fontSize: '0.875rem',
                                background: showStats ? 'var(--color-brand-500)' : undefined,
                                borderColor: showStats ? 'var(--color-brand-500)' : undefined,
                                color: showStats ? 'white' : undefined
                            }}
                        >
                            <LayoutDashboard size={18} />
                            {showStats ? 'Ukryj' : 'Podsumowanie'}
                        </button>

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
                </div>

                {showStats && (
                    <div style={{ animation: 'slideInUp 0.3s ease-out' }}>
                        {/* Summary Cards */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', width: '100%', marginBottom: '2rem' }}>
                            <StatCard
                                icon={Users}
                                label="Aktywni Uczniowie"
                                value={totalStudents}
                                trend="Razem"
                            />
                            <StatCard
                                icon={Clock}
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

                        {/* Tutor Name Settings */}
                        <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255,255,255,0.05)' }}>
                            <label style={{ display: 'block', fontSize: '0.875rem', color: 'var(--color-text-muted)', marginBottom: '0.5rem' }}>Twoje Imię i Nazwisko (do raportów)</label>
                            <input
                                type="text"
                                value={tutorName}
                                onChange={(e) => updateTutorName(e.target.value)}
                                placeholder="Np. Jan Kowalski"
                                className="input-field"
                                style={{ width: '100%', maxWidth: '300px' }}
                            />
                        </div>

                        {/* Global Monthly Charts */}
                        <div className="glass-panel" style={{ padding: '1.5rem', borderRadius: 'var(--radius-lg)', background: 'rgba(15, 23, 42, 0.4)', border: '1px solid rgba(255,255,255,0.05)' }}>
                            <h3 style={{ fontSize: '1rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <BarChart3 size={18} color="var(--color-brand-400)" />
                                Przychody Miesięczne
                            </h3>

                            <div style={{ display: 'grid', gap: '1rem' }}>
                                {(() => {
                                    // Calculate global stats
                                    const stats = {};
                                    students.forEach(s => {
                                        s.lessons.forEach(l => {
                                            const d = new Date(l.date);
                                            // Filter out future lessons for statistics
                                            const lessonEndDateTime = new Date(`${l.date}T${l.time || '23:59'}`);
                                            if (lessonEndDateTime > new Date()) return;

                                            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
                                            if (!stats[key]) {
                                                stats[key] = {
                                                    totalEarnings: 0,
                                                    totalHours: 0,
                                                    monthName: d.toLocaleString('pl-PL', { month: 'long', year: 'numeric' })
                                                };
                                            }
                                            stats[key].totalEarnings += (l.price || 0);
                                            stats[key].totalHours += (l.duration || 0);
                                        });
                                    });

                                    const monthlyStats = Object.entries(stats)
                                        .map(([key, data]) => ({ key, ...data }))
                                        .sort((a, b) => b.key.localeCompare(a.key));

                                    const maxEarnings = Math.max(...monthlyStats.map(s => s.totalEarnings), 1);

                                    if (monthlyStats.length === 0) {
                                        return <p style={{ color: 'var(--color-text-dim)', textAlign: 'center', fontStyle: 'italic' }}>Brak danych o lekcjach.</p>;
                                    }

                                    return monthlyStats.map(stat => {
                                        const percentage = (stat.totalEarnings / maxEarnings) * 100;
                                        return (
                                            <div key={stat.key} style={{ padding: '1rem', background: 'var(--color-bg-surface)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255,255,255,0.05)' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                                                    <div>
                                                        <div style={{ fontWeight: 600, textTransform: 'capitalize' }}>{stat.monthName}</div>
                                                        <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{parseFloat(stat.totalHours.toFixed(2))}h godzin</div>
                                                    </div>
                                                    <div style={{ textAlign: 'right' }}>
                                                        <div style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--color-brand-400)' }}>
                                                            {stat.totalEarnings} PLN
                                                        </div>
                                                        <button
                                                            onClick={(e) => {
                                                                const [year, month] = stat.key.split('-');
                                                                generateMonthlyReport(students, year, month, tutorName);
                                                            }}
                                                            className="btn btn-secondary"
                                                            style={{
                                                                padding: '0.3rem 0.6rem',
                                                                fontSize: '0.75rem',
                                                                gap: '0.3rem',
                                                                marginLeft: 'auto',
                                                                minHeight: 'auto'
                                                            }}
                                                        >
                                                            <Download size={12} /> Raport
                                                        </button>
                                                    </div>
                                                </div>

                                                <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
                                                    <div style={{
                                                        width: `${percentage}%`,
                                                        height: '100%',
                                                        background: 'linear-gradient(90deg, var(--color-brand-600), var(--color-brand-400))',
                                                        borderRadius: '3px',
                                                        transition: 'width 1s ease-out'
                                                    }}></div>
                                                </div>
                                            </div>
                                        );
                                    });
                                })()}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <main style={{ marginTop: '2rem', animation: 'fadeIn 0.5s' }}>
                {children}
            </main>
        </div>
    );
}
