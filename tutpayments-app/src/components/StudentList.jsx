import { useState } from 'react';
import { useApp } from '../context/AppContext';
import AddLessonModal from './AddLessonModal';
import { Plus, ChevronDown, Trash2, Calendar, CheckCircle2, XCircle } from 'lucide-react';

export default function StudentList() {
    const { students, togglePaymentStatus, deleteStudent } = useApp();
    const [selectedStudentForLesson, setSelectedStudentForLesson] = useState(null);
    const [expandedStudent, setExpandedStudent] = useState(null);

    const toggleExpand = (id) => {
        setExpandedStudent(expandedStudent === id ? null : id);
    };

    const getInitials = (name) => {
        return name
            .split(' ')
            .map(part => part[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);
    };

    if (students.length === 0) {
        return (
            <div className="glass-panel" style={{ textAlign: 'center', padding: '4rem 2rem', borderRadius: 'var(--radius-xl)' }}>
                <div style={{ background: 'var(--color-slate-100)', width: '4rem', height: '4rem', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem', color: 'var(--color-slate-400)' }}>
                    <Users size={32} />
                    {/* Note: Users icon import needs to be added if used here, or use generic SVG */}
                </div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '0.5rem' }}>Brak uczniów</h3>
                <p style={{ color: 'var(--color-slate-600)' }}>Dodaj pierwszego ucznia, aby rozpocząć śledzenie płatności.</p>
            </div>
        );
    }

    return (
        <>
            <div style={{ display: 'grid', gap: '1.5rem' }}>
                {students.map(student => {
                    const unpaidCount = student.lessons.filter(l => !l.isPaid).length;
                    const isExpanded = expandedStudent === student.id;

                    return (
                        <div key={student.id} className="glass-card" style={{ borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
                            <div
                                style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', cursor: 'pointer' }}
                                onClick={() => toggleExpand(student.id)}
                            >
                                <div className="student-avatar">
                                    {getInitials(student.name)}
                                </div>

                                <div style={{ flex: 1 }}>
                                    <h3 style={{ fontSize: '1.125rem', fontWeight: 600 }}>{student.name}</h3>
                                    <div style={{ marginTop: '0.25rem' }}>
                                        {unpaidCount > 0 ? (
                                            <span className="badge badge-danger">
                                                <XCircle size={12} />
                                                {unpaidCount} zaległych płatności
                                            </span>
                                        ) : (
                                            <span className="badge badge-success">
                                                <CheckCircle2 size={12} />
                                                Wszystko opłacone
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                    <button
                                        className="btn btn-secondary btn-icon"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedStudentForLesson(student.id);
                                        }}
                                        title="Dodaj lekcję"
                                    >
                                        <Plus size={20} />
                                    </button>
                                    <div style={{
                                        transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                        transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                                        color: 'var(--color-slate-400)'
                                    }}>
                                        <ChevronDown size={20} />
                                    </div>
                                </div>
                            </div>

                            {isExpanded && (
                                <div style={{ backgroundColor: 'rgba(248, 250, 252, 0.5)', borderTop: '1px solid var(--color-slate-200)', padding: '1.5rem' }}>
                                    <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <h4 style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--color-slate-500)', letterSpacing: '0.05em', fontWeight: 600 }}>Historia Płatności</h4>
                                        <button
                                            style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--color-danger)', fontSize: '0.875rem', fontWeight: 500 }}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (confirm(`Usunąć ucznia ${student.name}?`)) {
                                                    deleteStudent(student.id);
                                                }
                                            }}
                                        >
                                            <Trash2 size={14} />
                                            Usuń ucznia
                                        </button>
                                    </div>

                                    {student.lessons.length === 0 ? (
                                        <div style={{ textAlign: 'center', padding: '2rem', border: '2px dashed var(--color-slate-200)', borderRadius: 'var(--radius-lg)', color: 'var(--color-slate-400)' }}>
                                            <p style={{ fontSize: '0.875rem' }}>Brak historii lekcji.</p>
                                        </div>
                                    ) : (
                                        <div style={{ position: 'relative', paddingLeft: '1rem' }}>
                                            {/* Timeline Line */}
                                            <div style={{ position: 'absolute', left: '0', top: '0.5rem', bottom: '0.5rem', width: '2px', background: 'var(--color-slate-200)' }}></div>

                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                                {student.lessons.map(lesson => (
                                                    <div key={lesson.id} style={{ display: 'flex', alignItems: 'center', gap: '1rem', position: 'relative' }}>
                                                        {/* Detailed Card */}
                                                        <div style={{
                                                            flex: 1,
                                                            display: 'flex',
                                                            justifyContent: 'space-between',
                                                            alignItems: 'center',
                                                            padding: '1rem',
                                                            background: 'white',
                                                            border: '1px solid var(--color-slate-100)',
                                                            borderRadius: 'var(--radius-md)',
                                                            boxShadow: 'var(--shadow-sm)'
                                                        }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                                <div style={{ color: 'var(--color-slate-400)' }}>
                                                                    <Calendar size={18} />
                                                                </div>
                                                                <span style={{ fontWeight: 500, color: 'var(--color-slate-700)' }}>{lesson.date}</span>
                                                            </div>

                                                            <button
                                                                onClick={() => togglePaymentStatus(student.id, lesson.id)}
                                                                className={`badge ${lesson.isPaid ? 'badge-success' : 'badge-danger'}`}
                                                                style={{ cursor: 'pointer', transition: 'all 0.2s', padding: '0.375rem 0.75rem' }}
                                                            >
                                                                {lesson.isPaid ? (
                                                                    <>
                                                                        <CheckCircle2 size={14} /> Opłacone
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <XCircle size={14} /> Nieopłacone
                                                                    </>
                                                                )}
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {selectedStudentForLesson && (
                <AddLessonModal
                    studentId={selectedStudentForLesson}
                    onClose={() => setSelectedStudentForLesson(null)}
                />
            )}
        </>
    );
}
