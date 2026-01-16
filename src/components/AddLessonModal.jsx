import { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Clock, BookOpen, FileCode, Banknote } from 'lucide-react';

export default function AddLessonModal({ studentId, onClose }) {
    const { addLesson, students } = useApp();
    const student = students.find(s => s.id === studentId);

    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [time, setTime] = useState(new Date().toTimeString().slice(0, 5));
    const [duration, setDuration] = useState(1);
    const [type, setType] = useState('tutoring');
    const [title, setTitle] = useState('');
    const [price, setPrice] = useState(student?.hourlyRate || 0);
    const [isPaid, setIsPaid] = useState(false);

    // Auto-calculate price when duration changes
    useEffect(() => {
        if (student?.hourlyRate) {
            setPrice(student.hourlyRate * Number(duration));
        }
    }, [duration, student?.hourlyRate]);

    const handleSubmit = (e) => {
        e.preventDefault();
        addLesson(studentId, {
            date,
            time,
            duration: Number(duration),
            type,
            title: type === 'task' ? title : 'Korepetycje',
            price: Number(price),
            isPaid
        });
        onClose();
    };

    return (
        <div className="modal-overlay" onClick={onClose} style={{ backdropFilter: 'blur(5px)' }}>
            <div className="modal-content glass-card" onClick={e => e.stopPropagation()} style={{ border: 'none', boxShadow: 'var(--shadow-lg)', maxWidth: '500px' }}>
                <h2 style={{ marginBottom: '1.5rem', fontSize: '1.5rem', fontWeight: 700 }}>Dodaj Lekcję</h2>
                <form onSubmit={handleSubmit}>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 0.7fr 0.7fr', gap: '0.75rem', marginBottom: '1rem' }}>
                        <div className="input-group" style={{ marginBottom: 0 }}>
                            <label className="input-label">Data</label>
                            <input
                                type="date"
                                className="input-field"
                                value={date}
                                onChange={e => setDate(e.target.value)}
                            />
                        </div>
                        <div className="input-group" style={{ marginBottom: 0 }}>
                            <label className="input-label">Godzina</label>
                            <input
                                type="time"
                                className="input-field"
                                value={time}
                                onChange={e => setTime(e.target.value)}
                            />
                        </div>
                        <div className="input-group" style={{ marginBottom: 0 }}>
                            <label className="input-label">Czas trwania (h)</label>
                            <div style={{ position: 'relative' }}>
                                <input
                                    type="number"
                                    step="0.5"
                                    min="0.5"
                                    className="input-field"
                                    value={duration}
                                    onChange={e => setDuration(e.target.value)}
                                    style={{ paddingLeft: '2.5rem' }}
                                />
                                <div style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }}>
                                    <Clock size={16} />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="input-group">
                        <label className="input-label">Rodzaj zajęć</label>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <label style={{ flex: 1, cursor: 'pointer' }}>
                                <input
                                    type="radio"
                                    name="type"
                                    value="tutoring"
                                    hidden
                                    checked={type === 'tutoring'}
                                    onChange={() => setType('tutoring')}
                                />
                                <div style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '0.5rem',
                                    padding: '1rem',
                                    borderRadius: 'var(--radius-md)',
                                    border: '1px solid',
                                    borderColor: type === 'tutoring' ? 'var(--color-brand-500)' : 'var(--color-text-dim)',
                                    background: type === 'tutoring' ? 'rgba(14, 165, 233, 0.1)' : 'rgba(255,255,255,0.02)',
                                    color: type === 'tutoring' ? 'var(--color-brand-400)' : 'var(--color-text-dim)',
                                    transition: 'all 0.2s'
                                }}>
                                    <BookOpen size={24} />
                                    <span style={{ fontWeight: 500, fontSize: '0.875rem' }}>Korepetycje</span>
                                </div>
                            </label>
                            <label style={{ flex: 1, cursor: 'pointer' }}>
                                <input
                                    type="radio"
                                    name="type"
                                    value="task"
                                    hidden
                                    checked={type === 'task'}
                                    onChange={() => setType('task')}
                                />
                                <div style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '0.5rem',
                                    padding: '1rem',
                                    borderRadius: 'var(--radius-md)',
                                    border: '1px solid',
                                    borderColor: type === 'task' ? 'var(--color-brand-500)' : 'var(--color-text-dim)',
                                    background: type === 'task' ? 'rgba(14, 165, 233, 0.1)' : 'rgba(255,255,255,0.02)',
                                    color: type === 'task' ? 'var(--color-brand-400)' : 'var(--color-text-dim)',
                                    transition: 'all 0.2s'
                                }}>
                                    <FileCode size={24} />
                                    <span style={{ fontWeight: 500, fontSize: '0.875rem' }}>Zadanie / Projekt</span>
                                </div>
                            </label>
                        </div>
                    </div>

                    {type === 'task' && (
                        <div className="input-group" style={{ animation: 'fadeIn 0.3s' }}>
                            <label className="input-label">Tytuł zadania</label>
                            <input
                                className="input-field"
                                value={title}
                                onChange={e => setTitle(e.target.value)}
                                placeholder="np. Projekt React"
                                autoFocus
                            />
                        </div>
                    )}

                    <div className="input-group">
                        <label className="input-label">Koszt (PLN)</label>
                        <div style={{ position: 'relative' }}>
                            <input
                                type="number"
                                className="input-field"
                                value={price}
                                onChange={e => setPrice(e.target.value)}
                                style={{ paddingLeft: '2.5rem', borderColor: 'var(--color-success)', color: 'var(--color-success)', fontWeight: 'bold' }}
                            />
                            <div style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-success)' }}>
                                <Banknote size={16} />
                            </div>
                        </div>
                    </div>

                    <div className="input-group">
                        <label className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                            <input
                                type="checkbox"
                                checked={isPaid}
                                onChange={e => setIsPaid(e.target.checked)}
                                style={{ width: '1.25rem', height: '1.25rem', accentColor: 'var(--color-success)' }}
                            />
                            <span style={{ fontWeight: 500 }}>Lekcja opłacona</span>
                        </label>
                    </div>

                    <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '2rem' }}>
                        <button type="button" className="btn btn-secondary" onClick={onClose}>
                            Anuluj
                        </button>
                        <button type="submit" className="btn btn-primary">
                            Zapisz Lekcję
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
