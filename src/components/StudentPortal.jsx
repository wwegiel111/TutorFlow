import { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { GraduationCap, BookOpen, Clock, AlertCircle, CheckCircle, BarChart3, Download } from 'lucide-react';
import { generateStudentReport } from '../utils/pdfGenerator';

export default function StudentPortal({ tutorId, studentId }) {
    const [student, setStudent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [tutorProfileName, setTutorProfileName] = useState('');
    const [showStats, setShowStats] = useState(true); // Default to showing stats for students

    useEffect(() => {
        async function fetchStudent() {
            console.log("Fetching student...", { tutorId, studentId });
            try {
                const docRef = doc(db, 'users', tutorId, 'students', studentId);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                    console.log("Student found:", docSnap.data());
                    setStudent({ id: docSnap.id, ...docSnap.data() });
                } else {
                    console.warn("Student not found");
                    setError("Nie znaleziono ucznia.");
                }

                // Fetch Tutor Name for PDF
                const tutorRef = doc(db, 'users', tutorId);
                const tutorSnap = await getDoc(tutorRef);
                if (tutorSnap.exists()) {
                    setTutorProfileName(tutorSnap.data().tutorName || '');
                }

            } catch (err) {
                console.error("Error fetching student:", err);
                setError("Nie udało się pobrać danych. Upewnij się, że link jest poprawny.");
            } finally {
                console.log("Finished fetching student");
                setLoading(false);
            }
        }

        if (tutorId && studentId) {
            fetchStudent();
        }
    }, [tutorId, studentId]);

    if (loading) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: 'var(--color-text-muted)' }}>
                Ładowanie panelu ucznia...
            </div>
        );
    }

    if (error) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', flexDirection: 'column', gap: '1rem', color: 'var(--color-danger)' }}>
                <AlertCircle size={48} />
                <p>{error}</p>
            </div>
        );
    }

    if (!student) return null;

    // --- Derived Stats ---
    let unpaidLessonsCount = 0;
    let unpaidAmount = 0;
    let unpaidHours = 0;

    student.lessons?.forEach(l => {
        // Filter out future lessons from "To Pay" stats
        const lessonEndDateTime = new Date(`${l.date}T${l.time || '23:59'}`);
        if (lessonEndDateTime > new Date()) return;

        if (!l.isPaid) {
            unpaidAmount += (l.price || 0);
            unpaidHours += (l.duration || 0);
            unpaidLessonsCount++;
        }
    });

    // Helper for Monthly Stats
    const getMonthlyStats = (lessons) => {
        const stats = {};
        (lessons || []).forEach(lesson => {
            const date = new Date(lesson.date);
            // Filter out future lessons
            const lessonEndDateTime = new Date(`${lesson.date}T${lesson.time || '23:59'}`);
            if (lessonEndDateTime > new Date()) return;

            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            if (!stats[monthKey]) {
                stats[monthKey] = {
                    totalEarnings: 0,
                    monthName: date.toLocaleString('pl-PL', { month: 'long', year: 'numeric' })
                };
            }
            stats[monthKey].totalEarnings += (lesson.price || 0);
        });
        return Object.entries(stats)
            .map(([key, data]) => ({ key, ...data }))
            .sort((a, b) => b.key.localeCompare(a.key));
    };

    return (
        <div className="container" style={{ maxWidth: '800px', paddingBottom: '3rem' }}>
            {/* --- Header --- */}
            <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem', textAlign: 'center' }}>
                <div style={{ display: 'inline-flex', padding: '1rem', borderRadius: '50%', background: 'linear-gradient(135deg, var(--color-brand-600), var(--color-brand-400))', marginBottom: '1rem', boxShadow: '0 0 20px var(--color-brand-glow)' }}>
                    <GraduationCap size={48} color="white" />
                </div>
                <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Dzień dobry, {student.name}! 👋</h1>
                <p style={{ color: 'var(--color-text-muted)' }}>To Twój panel ucznia.</p>
            </div>

            {/* --- Exam Countdown --- */}
            {student.examDate && (
                <div style={{ textAlign: 'center', marginBottom: '2rem', padding: '1.5rem', background: 'linear-gradient(135deg, var(--color-brand-600), var(--color-brand-800))', borderRadius: 'var(--radius-md)', color: 'white', boxShadow: '0 10px 30px -10px var(--color-brand-glow)', animation: 'slideInUp 0.5s' }}>
                    <div style={{ fontSize: '0.9rem', opacity: 0.9, marginBottom: '0.5rem' }}>Do egzaminu {student.examQualification || 'zawodowego'} pozostało:</div>
                    <div style={{ fontSize: '2.5rem', fontWeight: 800, lineHeight: 1 }}>
                        {Math.ceil((new Date(student.examDate) - new Date()) / (1000 * 60 * 60 * 24))}
                        <span style={{ fontSize: '1rem', fontWeight: 400, marginLeft: '0.5rem', opacity: 0.8 }}>dni</span>
                    </div>
                    <div style={{ fontSize: '0.8rem', marginTop: '0.5rem', opacity: 0.7 }}>
                        Data: {new Date(student.examDate).toLocaleDateString('pl-PL')}
                    </div>
                </div>
            )}

            {/* --- Homework Section --- */}
            {student.homework && (
                <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem', border: '1px solid var(--color-brand-500)', background: 'rgba(14, 165, 233, 0.05)', animation: 'slideInUp 0.5s' }}>
                    <h3 style={{ fontSize: '1.1rem', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-brand-400)' }}>
                        <BookOpen size={20} />
                        Zadanie Domowe
                    </h3>
                    <p style={{ lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>{student.homework}</p>
                </div>
            )}

            {/* --- Key Stats --- */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                <div className="stat-card">
                    <div className="stat-label">Do Zapłaty</div>
                    <div className="stat-value" style={{ color: unpaidAmount > 0 ? 'var(--color-danger)' : 'var(--color-success)' }}>
                        {unpaidAmount} PLN
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.5rem' }}>
                        {unpaidAmount > 0 ? 'Wartość nieopłaconych lekcji' : 'Wszystko uregulowane'}
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-label">Lekcje do opłacenia</div>
                    <div className="stat-value">{unpaidLessonsCount}</div>
                </div>

                <div className="stat-card">
                    <div className="stat-label">Godziny do opłacenia</div>
                    <div className="stat-value">{parseFloat(unpaidHours.toFixed(2))}h</div>
                </div>
            </div>

            {/* --- Tabs / Sections --- */}
            <div className="glass-panel" style={{ padding: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
                    <h2 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <BookOpen size={20} color="var(--color-brand-400)" />
                        Historia Lekcji
                    </h2>

                    <button
                        onClick={() => generateStudentReport(student, null, tutorProfileName)}
                        className="btn btn-secondary"
                        style={{ fontSize: '0.875rem' }}
                    >
                        <Download size={16} /> Pobierz raport
                    </button>
                </div>

                {(() => {
                    const now = new Date();
                    const filteredLessons = (student.lessons || []).filter(l => {
                        const lDate = new Date(`${l.date}T${l.time || '00:00'}`);
                        return lDate <= now;
                    });

                    if (filteredLessons.length === 0) {
                        return <p style={{ textAlign: 'center', color: 'var(--color-text-muted)', padding: '2rem' }}>Brak lekcji do wyświetlenia.</p>;
                    }

                    return (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            {filteredLessons
                                .sort((a, b) => new Date(b.date) - new Date(a.date))
                                .map(lesson => (
                                    <div key={lesson.id} className="glass-card" style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontWeight: 600, color: 'var(--color-text-main)', marginBottom: '0.25rem' }}>
                                                {lesson.title || 'Lekcja'}
                                            </div>
                                            <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                <span>{new Date(lesson.date).toLocaleDateString('pl-PL')}</span>
                                                {lesson.time && <span>• {lesson.time}</span>}
                                                <span>•</span>
                                                <Clock size={12} /> {lesson.duration}h
                                            </div>
                                        </div>

                                        <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.25rem' }}>
                                            <div style={{ fontWeight: 700, color: 'var(--color-text-main)' }}>{lesson.price} PLN</div>
                                            {lesson.isPaid ? (
                                                <span className="badge badge-success">Opłacona</span>
                                            ) : (
                                                <span className="badge badge-danger">Nieopłacona</span>
                                            )}
                                        </div>
                                    </div>
                                ))}
                        </div>
                    );
                })()}
            </div>

            <div style={{ textAlign: 'center', marginTop: '2rem', color: 'var(--color-text-dim)', fontSize: '0.8rem' }}>
                Powered by TutorFlow
            </div>
        </div>
    );
}
