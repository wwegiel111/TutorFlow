import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { X, ChevronLeft, ChevronRight, Clock, User, Calendar as CalendarIcon } from 'lucide-react';

export default function CalendarModal({ onClose }) {
    const { students } = useApp();
    const [currentWeekStart, setCurrentWeekStart] = useState(new Date());

    // Normalize date to start of week (Monday)
    // Ensure we are viewing "current" 2 weeks logic or just 2 weeks from now?
    // User asked "widok 2 tygodni". Let's show 14 days starting from today or from start of this week.
    // Let's settle on: Show 14 days starting from `currentWeekStart`.

    // Calculate all lessons in the range
    const days = useMemo(() => {
        const daysArr = [];
        const startDate = new Date(currentWeekStart);
        // Align to Monday if desired, or just start from today?
        // Let's align to Monday for cleaner calendar look.
        const dayOfWeek = startDate.getDay(); // 0 is Sunday
        const diff = startDate.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); // adjust when day is sunday
        startDate.setDate(diff);

        for (let i = 0; i < 14; i++) {
            const d = new Date(startDate);
            d.setDate(startDate.getDate() + i);

            // Use local date string to match AppContext generation
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const dayNum = String(d.getDate()).padStart(2, '0');
            const dateStr = `${year}-${month}-${dayNum}`;

            // Find lessons for this day
            const dayLessons = [];
            students.forEach(student => {
                student.lessons?.forEach(lesson => {
                    if (lesson.date === dateStr) {
                        dayLessons.push({
                            ...lesson,
                            studentName: student.name,
                            studentId: student.id
                        });
                    }
                });
            });

            dayLessons.sort((a, b) => (a.time || '00:00').localeCompare(b.time || '00:00'));

            daysArr.push({
                date: d,
                dateStr,
                dayName: d.toLocaleDateString('pl-PL', { weekday: 'short' }),
                dayNumber: d.getDate(),
                lessons: dayLessons
            });
        }
        return daysArr;
    }, [students, currentWeekStart]);

    return (
        <div className="modal-overlay" onClick={onClose} style={{ backdropFilter: 'blur(5px)', padding: '1rem' }}>
            <div className="modal-content glass-card" onClick={e => e.stopPropagation()} style={{ border: 'none', boxShadow: 'var(--shadow-xl)', maxWidth: '1200px', width: '100%', height: '90vh', display: 'flex', flexDirection: 'column' }}>

                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <CalendarIcon className="text-brand-400" />
                        Kalendarz Zajęć
                    </h2>

                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'rgb(56 189 248)' }}></div>
                            <span>Cykliczne</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'rgb(168 85 247)' }}></div>
                            <span>Ręczne</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'rgb(239 68 68)' }}></div>
                            <span>Nieopłacone</span>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        {/* <button className="btn btn-secondary"><ChevronLeft size={20} /></button>
                     <button className="btn btn-secondary"><ChevronRight size={20} /></button> */}
                        {/* Simplified navigation for now - user wants "2 week view" */}
                        <button onClick={onClose} className="btn-icon">
                            <X size={24} />
                        </button>
                    </div>
                </div>

                {/* Calendar Grid */}
                <div style={{ display: 'flex', gap: '1rem', overflowX: 'auto', paddingBottom: '1rem', height: '100%' }}>
                    {days.map((day, i) => {
                        // Calc isToday based on local date
                        const now = new Date();
                        const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
                        const isToday = day.dateStr === todayStr;
                        return (
                            <div key={day.dateStr} style={{
                                minWidth: '160px',
                                flex: 1,
                                background: isToday ? 'rgba(14, 165, 233, 0.05)' : 'rgba(255,255,255,0.02)',
                                border: isToday ? '1px solid var(--color-brand-500)' : '1px solid rgba(255,255,255,0.05)',
                                borderRadius: 'var(--radius-md)',
                                display: 'flex',
                                flexDirection: 'column'
                            }}>
                                {/* Day Header */}
                                <div style={{ padding: '0.75rem', borderBottom: '1px solid rgba(255,255,255,0.05)', textAlign: 'center', background: isToday ? 'var(--color-brand-600)' : 'transparent', color: isToday ? 'white' : 'inherit' }}>
                                    <div style={{ fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', opacity: 0.8 }}>{day.dayName}</div>
                                    <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{day.dayNumber}</div>
                                </div>

                                {/* Lessons List */}
                                <div style={{ padding: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', overflowY: 'auto', flex: 1 }}>
                                    {day.lessons.map((lesson, li) => {
                                        // Determine color based on type and status
                                        let borderColor = 'transparent';
                                        let bgColor = 'rgba(255,255,255,0.05)';

                                        if (!lesson.isPaid && new Date(lesson.date + 'T' + (lesson.time || '00:00')) < new Date()) {
                                            borderColor = 'rgb(239 68 68)'; // Red for unpaid past
                                            bgColor = 'rgba(239, 68, 68, 0.1)';
                                        } else if (lesson.type === 'cyclic') {
                                            borderColor = 'rgb(56 189 248)'; // Blue for Cyclic
                                            bgColor = 'rgba(56, 189, 248, 0.1)';
                                        } else {
                                            borderColor = 'rgb(168 85 247)'; // Purple for Manual
                                            bgColor = 'rgba(168, 85, 247, 0.1)';
                                        }

                                        return (
                                            <div key={li} style={{
                                                padding: '0.5rem',
                                                borderRadius: 'var(--radius-sm)',
                                                background: bgColor,
                                                borderLeft: `3px solid ${borderColor}`,
                                                fontSize: '0.85rem'
                                            }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                                                    <span style={{ fontWeight: 700 }}>{lesson.time}</span>
                                                    <span style={{ opacity: 0.7 }}>{lesson.duration}h</span>
                                                </div>
                                                <div style={{ fontWeight: 500, marginBottom: '0.25rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                    {lesson.studentName}
                                                </div>
                                                <div style={{ fontSize: '0.75rem', opacity: 0.6 }}>
                                                    {lesson.price} PLN
                                                </div>
                                            </div>
                                        );
                                    })}
                                    {day.lessons.length === 0 && (
                                        <div style={{ textAlign: 'center', padding: '1rem', opacity: 0.3, fontSize: '0.8rem' }}>Brak</div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
