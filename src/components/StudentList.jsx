import { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import AddLessonModal from './AddLessonModal';
import { Plus, ChevronDown, Trash2, Calendar, CheckCircle2, XCircle, Users, Clock, BookOpen, FileCode, BarChart3, Banknote, Phone, FileText, Save, Info, Download, CheckSquare, Square, Share2, Edit2, Filter } from 'lucide-react';
import { generateStudentReport } from '../utils/pdfGenerator';

export default function StudentList() {
    const { students, togglePaymentStatus, deleteStudent, updateStudent, deleteLesson, tutorName, user } = useApp();
    const [selectedStudentForLesson, setSelectedStudentForLesson] = useState(null);
    const [expandedStudent, setExpandedStudent] = useState(null);
    const [activeTab, setActiveTab] = useState('history'); // 'history', 'stats', 'info'

    // Edit State
    const [editForm, setEditForm] = useState({ phone: '', notes: '', hourlyRate: '', weeklyHours: '', recurringSchedule: [], scheduleDescription: '', homework: '', examDate: '', examQualification: '' });
    const [isDirty, setIsDirty] = useState(false);
    const [isEditing, setIsEditing] = useState(false);

    // PDF Selection State
    const [selectionMode, setSelectionMode] = useState(false);
    const [selectedLessonIds, setSelectedLessonIds] = useState([]);
    const [showStats, setShowStats] = useState(false);
    const [showUnpaidOnly, setShowUnpaidOnly] = useState(false); // Filter state
    const [newScheduleSlot, setNewScheduleSlot] = useState({ dayOfWeek: '1', time: '17:00', duration: '1' });

    // Initialize edit form when tab changes or student expands
    useEffect(() => {
        if (expandedStudent) {
            setSelectionMode(false);
            setSelectedLessonIds([]);
            setShowStats(false);
        }

        if (expandedStudent && activeTab === 'info') {
            const student = students.find(s => s.id === expandedStudent);
            if (student) {
                setEditForm({
                    phone: student.phone || '',
                    notes: student.notes || '',
                    hourlyRate: student.hourlyRate || '',
                    weeklyHours: student.weeklyHours || '',
                    scheduleDescription: student.scheduleDescription || '',
                    recurringSchedule: student.recurringSchedule || [], // Load recurring schedule
                    homework: student.homework || '',
                    examDate: student.examDate || '',
                    examQualification: student.examQualification || ''
                });
                setIsDirty(false);
                setIsEditing(false);
            }
        }
    }, [expandedStudent, activeTab, students]);

    const copyStudentLink = (e, studentId) => {
        e.stopPropagation();
        const student = students.find(s => s.id === studentId);
        const nameSlug = student?.name
            ? student.name.trim().replace(/\s+/g, '-').replace(/[^a-zA-Z0-9\-\u00C0-\u017F]/g, '')
            : 'student';

        // Construct URL: /Name-Surname/ID?tutorId=...
        const link = `${window.location.origin}/${nameSlug}/${studentId}?tutorId=${user.uid}`;

        navigator.clipboard.writeText(link).then(() => {
            alert("Link do panelu ucznia skopiowany! 🔗\nNowy format: " + link);
        });
    };

    const handleEditClick = (e, student) => {
        e.stopPropagation();
        setExpandedStudent(student.id);
        setActiveTab('info');
        // Use timeout to ensure edit mode is enabled after tab switch effect runs
        setTimeout(() => setIsEditing(true), 10);
    };

    const toggleExpand = (id) => {
        if (expandedStudent === id) {
            setExpandedStudent(null);
        } else {
            setExpandedStudent(id);
            setActiveTab('history'); // Reset tab on open
        }
    };

    const handleSaveInfo = (studentId) => {
        updateStudent(studentId, {
            phone: editForm.phone,
            notes: editForm.notes,
            hourlyRate: Number(editForm.hourlyRate),
            weeklyHours: Number(editForm.weeklyHours),
            scheduleDescription: editForm.scheduleDescription,
            recurringSchedule: editForm.recurringSchedule, // Persist recurring schedule
            homework: editForm.homework,
            examDate: editForm.examDate,
            examQualification: editForm.examQualification
        });
        setIsDirty(false);
        setIsEditing(false);
        // Optional toast here
    };

    const calculateWeeklyHours = (schedule) => {
        return schedule.reduce((sum, slot) => {
            const duration = typeof slot.duration === 'string' ? parseFloat(slot.duration.replace(',', '.')) : parseFloat(slot.duration);
            return sum + (duration || 0);
        }, 0);
    };

    const addScheduleSlot = () => {
        if (!newScheduleSlot.time) return;
        const durationStr = String(newScheduleSlot.duration).replace(',', '.');
        const updatedSchedule = [...(editForm.recurringSchedule || []), {
            dayOfWeek: Number(newScheduleSlot.dayOfWeek),
            time: newScheduleSlot.time,
            duration: parseFloat(durationStr) || 1
        }];
        const newWeeklyHours = calculateWeeklyHours(updatedSchedule);
        setEditForm({
            ...editForm,
            recurringSchedule: updatedSchedule,
            weeklyHours: newWeeklyHours
        });
        setIsDirty(true);
    };

    const removeScheduleSlot = (index) => {
        const updatedSchedule = [...(editForm.recurringSchedule || [])];
        updatedSchedule.splice(index, 1);
        const newWeeklyHours = calculateWeeklyHours(updatedSchedule);
        setEditForm({
            ...editForm,
            recurringSchedule: updatedSchedule,
            weeklyHours: newWeeklyHours
        });
        setIsDirty(true);
    };

    const daysOfWeek = [
        { value: 1, label: 'Poniedziałek' },
        { value: 2, label: 'Wtorek' },
        { value: 3, label: 'Środa' },
        { value: 4, label: 'Czwartek' },
        { value: 5, label: 'Piątek' },
        { value: 6, label: 'Sobota' },
        { value: 0, label: 'Niedziela' }
    ];

    const getInitials = (name) => {
        return name
            .split(' ')
            .map(part => part[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);
    };

    // Group lessons by month for statistics
    const getMonthlyStats = (lessons) => {
        const stats = {};

        lessons.forEach(lesson => {
            const date = new Date(lesson.date);
            // Filter out future lessons
            const lessonEndDateTime = new Date(`${lesson.date}T${lesson.time || '23:59'}`);
            if (lessonEndDateTime > new Date()) return;

            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`; // YYYY-MM

            if (!stats[monthKey]) {
                stats[monthKey] = {
                    totalHours: 0,
                    totalLessons: 0,
                    totalEarnings: 0,
                    monthName: date.toLocaleString('pl-PL', { month: 'long', year: 'numeric' })
                };
            }

            stats[monthKey].totalHours += (lesson.duration || 1);
            stats[monthKey].totalLessons += 1;
            stats[monthKey].totalEarnings += (lesson.price || 0);
        });

        return Object.entries(stats)
            .map(([key, data]) => ({ key, ...data }))
            .sort((a, b) => b.key.localeCompare(a.key));
    };


    const filteredStudents = students.filter(student => {
        if (!showUnpaidOnly) return true;
        return student.lessons?.some(l => {
            if (l.isPaid) return false;
            const lessonEndDateTime = new Date(`${l.date}T${l.time || '23:59'}`);
            return lessonEndDateTime <= new Date();
        });
    });

    if (students.length === 0) {
        return (
            <div className="glass-panel" style={{ textAlign: 'center', padding: '4rem 2rem', borderRadius: 'var(--radius-xl)' }}>
                <div style={{ background: 'var(--color-bg-surface)', width: '4rem', height: '4rem', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem', color: 'var(--color-text-dim)' }}>
                    <Users size={32} />
                </div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '0.5rem' }}>Brak uczniów</h3>
                <p style={{ color: 'var(--color-text-muted)' }}>Dodaj pierwszego ucznia, aby rozpocząć śledzenie płatności.</p>
            </div>
        );
    }

    return (
        <>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem', gap: '0.5rem' }}>
                <button
                    className="btn btn-secondary"
                    onClick={() => setShowUnpaidOnly(!showUnpaidOnly)}
                    style={{
                        padding: '0.5rem 1rem',
                        background: showUnpaidOnly ? 'rgba(239, 68, 68, 0.1)' : 'rgba(255,255,255,0.05)',
                        color: showUnpaidOnly ? 'var(--color-danger)' : 'var(--color-text-muted)',
                        borderColor: showUnpaidOnly ? 'var(--color-danger)' : 'rgba(255,255,255,0.05)'
                    }}
                >
                    <Filter size={16} />
                    {showUnpaidOnly ? 'Pokaż wszystkich' : 'Tylko nieopłacone'}
                </button>
            </div>

            {filteredStudents.length === 0 && showUnpaidOnly && (
                <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)', fontStyle: 'italic' }}>
                    Wszyscy uczniowie są na bieżąco z płatnościami! 🎉
                </div>
            )}

            <div style={{ display: 'grid', gap: '1.5rem' }}>
                {filteredStudents.map(student => {
                    const unpaidLessons = student.lessons.filter(l => {
                        if (l.isPaid) return false;
                        // Filter out future lessons from debt calculation
                        const lessonEndDateTime = new Date(`${l.date}T${l.time || '23:59'}`);
                        return lessonEndDateTime <= new Date();
                    });
                    const unpaidCount = unpaidLessons.length;
                    const unpaidValue = unpaidLessons.reduce((sum, l) => sum + (l.price || 0), 0);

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
                                                {unpaidValue} PLN zaległości ({unpaidCount} lekcji)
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
                                        onClick={(e) => copyStudentLink(e, student.id)}
                                        className="btn btn-secondary"
                                        style={{ padding: '0.4rem 0.6rem', fontSize: '0.75rem', gap: '0.4rem' }}
                                        title="Udostępnij panel ucznia"
                                    >
                                        <Share2 size={16} /> Link
                                    </button>
                                    <button
                                        onClick={(e) => handleEditClick(e, student)}
                                        className="btn-icon"
                                        title="Edytuj ucznia"
                                    >
                                        <Edit2 size={20} />
                                    </button>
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
                                    {/* New Minimal Delete Button - only visible on hover or mobile? Let's keep it clean, maybe inside expand? User asked to fix it.
                        Let's put it inside the expanded view primarily, or here but very subtle.
                        Wait, User said "change delete button to nice simple icon". 
                        I will put it inside the expanded view header as before but styled better.
                    */}
                                    <div style={{
                                        transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                        transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                                        color: 'var(--color-text-dim)'
                                    }}>
                                        <ChevronDown size={20} />
                                    </div>
                                </div>
                            </div>

                            {isExpanded && (
                                <div style={{ backgroundColor: 'rgba(2, 6, 23, 0.3)', borderTop: '1px solid rgba(255,255,255,0.05)' }}>

                                    {/* Tabs */}
                                    <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                        <button
                                            onClick={() => setActiveTab('history')}
                                            style={{
                                                flex: 1,
                                                padding: '1rem',
                                                borderBottom: activeTab === 'history' ? '2px solid var(--color-brand-500)' : 'none',
                                                color: activeTab === 'history' ? 'var(--color-brand-400)' : 'var(--color-text-muted)',
                                                fontWeight: 600,
                                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                                                background: activeTab === 'history' ? 'rgba(14, 165, 233, 0.05)' : 'transparent'
                                            }}
                                        >
                                            <Calendar size={16} /> Historia
                                        </button>
                                        <button
                                            onClick={() => setActiveTab('stats')}
                                            style={{
                                                flex: 1,
                                                padding: '1rem',
                                                borderBottom: activeTab === 'stats' ? '2px solid var(--color-brand-500)' : 'none',
                                                color: activeTab === 'stats' ? 'var(--color-brand-400)' : 'var(--color-text-muted)',
                                                fontWeight: 600,
                                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                                                background: activeTab === 'stats' ? 'rgba(14, 165, 233, 0.05)' : 'transparent'
                                            }}
                                        >
                                            <BarChart3 size={16} /> Podsumowanie
                                        </button>
                                        <button
                                            onClick={() => setActiveTab('info')}
                                            style={{
                                                flex: 1,
                                                padding: '1rem',
                                                borderBottom: activeTab === 'info' ? '2px solid var(--color-brand-500)' : 'none',
                                                color: activeTab === 'info' ? 'var(--color-brand-400)' : 'var(--color-text-muted)',
                                                fontWeight: 600,
                                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                                                background: activeTab === 'info' ? 'rgba(14, 165, 233, 0.05)' : 'transparent'
                                            }}
                                        >
                                            <Info size={16} /> Informacje
                                        </button>
                                    </div>

                                    <div style={{ padding: '1.5rem' }}>
                                        {/* Header for content area with Delete Button */}
                                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
                                            <button
                                                className="btn-icon"
                                                style={{ color: 'var(--color-danger)', opacity: 0.6, transition: 'opacity 0.2s', padding: '0.5rem' }}
                                                onClick={(e) => {
                                                    // Stop propagation to prevent expanding/collapsing parent
                                                    e.stopPropagation();
                                                    e.preventDefault();
                                                    // Small timeout to ensure event clears before alert
                                                    setTimeout(() => {
                                                        if (window.confirm(`Czy na pewno usunąć ucznia ${student.name}? Tej operacji nie można cofnąć.`)) {
                                                            deleteStudent(student.id);
                                                        }
                                                    }, 10);
                                                }}
                                                title="Usuń ucznia"
                                                onMouseEnter={e => e.currentTarget.style.opacity = 1}
                                                onMouseLeave={e => e.currentTarget.style.opacity = 0.6}
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </div>

                                        {activeTab === 'history' && (
                                            <>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                                                    {/* Selection Toggle */}
                                                    <div>
                                                        <button
                                                            onClick={() => {
                                                                setSelectionMode(!selectionMode);
                                                                setSelectedLessonIds([]);
                                                            }}
                                                            className="btn btn-secondary"
                                                            style={{ fontSize: '0.875rem', padding: '0.4rem 0.8rem', gap: '0.5rem' }}
                                                        >
                                                            {selectionMode ? <XCircle size={16} /> : <CheckSquare size={16} />}
                                                            {selectionMode ? 'Anuluj wybór' : 'Wybierz lekcje'}
                                                        </button>
                                                    </div>

                                                    {/* Export Button */}
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            let lessonsToExport = null;
                                                            if (selectionMode && selectedLessonIds.length > 0) {
                                                                lessonsToExport = student.lessons.filter(l => selectedLessonIds.includes(l.id));
                                                            }
                                                            generateStudentReport(student, lessonsToExport, tutorName);
                                                        }}
                                                        className="btn btn-secondary"
                                                        style={{
                                                            fontSize: '0.875rem',
                                                            padding: '0.4rem 0.8rem',
                                                            gap: '0.5rem',
                                                            background: (selectionMode && selectedLessonIds.length > 0) ? 'var(--color-brand-600)' : undefined,
                                                            color: (selectionMode && selectedLessonIds.length > 0) ? 'white' : undefined,
                                                            border: (selectionMode && selectedLessonIds.length > 0) ? 'none' : undefined
                                                        }}
                                                        title="Pobierz raport PDF"
                                                    >
                                                        <FileText size={16} />
                                                        {selectionMode && selectedLessonIds.length > 0
                                                            ? `Generuj Raport (${selectedLessonIds.length})`
                                                            : 'Raport PDF (Wszystkie)'}
                                                    </button>
                                                </div>

                                                {selectionMode && (
                                                    <div style={{ marginBottom: '1rem', display: 'flex', gap: '0.5rem' }}>
                                                        <button
                                                            className="btn-text"
                                                            style={{ fontSize: '0.8rem', color: 'var(--color-brand-400)' }}
                                                            onClick={() => setSelectedLessonIds(student.lessons.map(l => l.id))}
                                                        >
                                                            Zaznacz wszystkie
                                                        </button>
                                                        <button
                                                            className="btn-text"
                                                            style={{ fontSize: '0.8rem', color: 'var(--color-text-dim)' }}
                                                            onClick={() => setSelectedLessonIds([])}
                                                        >
                                                            Odznacz
                                                        </button>
                                                    </div>
                                                )}

                                                {(() => {
                                                    const now = new Date();
                                                    const historyLessons = student.lessons.filter(l => {
                                                        const lDate = new Date(`${l.date}T${l.time || '00:00'}`);
                                                        return lDate <= now;
                                                    });

                                                    if (historyLessons.length === 0) {
                                                        return (
                                                            <div style={{ textAlign: 'center', padding: '2rem', border: '2px dashed var(--color-text-dim)', borderRadius: 'var(--radius-lg)', color: 'var(--color-text-dim)' }}>
                                                                <p style={{ fontSize: '0.875rem' }}>Brak historii lekcji.</p>
                                                            </div>
                                                        );
                                                    }

                                                    return (
                                                        <div style={{ position: 'relative', paddingLeft: '1rem' }}>
                                                            <div style={{ position: 'absolute', left: '0', top: '0.5rem', bottom: '0.5rem', width: '2px', background: 'var(--color-bg-surface)' }}></div>
                                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                                                {historyLessons.map(lesson => {
                                                                    const isSelected = selectedLessonIds.includes(lesson.id);
                                                                    return (
                                                                        <div
                                                                            key={lesson.id}
                                                                            style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', position: 'relative', cursor: selectionMode ? 'pointer' : 'default' }}
                                                                            onClick={() => {
                                                                                if (selectionMode) {
                                                                                    if (isSelected) {
                                                                                        setSelectedLessonIds(prev => prev.filter(id => id !== lesson.id));
                                                                                    } else {
                                                                                        setSelectedLessonIds(prev => [...prev, lesson.id]);
                                                                                    }
                                                                                }
                                                                            }}
                                                                        >
                                                                            {selectionMode && (
                                                                                <div style={{ paddingTop: '1rem', color: isSelected ? 'var(--color-brand-400)' : 'var(--color-text-dim)' }}>
                                                                                    {isSelected ? <CheckSquare size={20} /> : <Square size={20} />}
                                                                                </div>
                                                                            )}

                                                                            <div style={{
                                                                                flex: 1,
                                                                                padding: '1rem',
                                                                                background: isSelected ? 'rgba(14, 165, 233, 0.05)' : 'var(--color-bg-surface)',
                                                                                border: isSelected ? '1px solid var(--color-brand-500)' : '1px solid rgba(255,255,255,0.05)',
                                                                                borderRadius: 'var(--radius-md)',
                                                                                boxShadow: 'var(--shadow-sm)',
                                                                                transition: 'all 0.2s'
                                                                            }}>
                                                                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                                                        {lesson.type === 'task' ? <FileCode size={16} color="var(--color-brand-400)" /> : <BookOpen size={16} color="var(--color-brand-400)" />}
                                                                                        <span style={{ fontWeight: 600, color: 'var(--color-text-main)' }}>{lesson.title || 'Korepetycje'}</span>
                                                                                    </div>
                                                                                    <span style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                                                                        {lesson.date} {lesson.time && <span>• {lesson.time}</span>}
                                                                                    </span>
                                                                                </div>

                                                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
                                                                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', fontSize: '0.875rem', fontWeight: 500, background: 'rgba(255,255,255,0.05)', padding: '0.25rem 0.5rem', borderRadius: '0.25rem' }}>
                                                                                            <Clock size={14} />
                                                                                            {lesson.duration || 1}h
                                                                                        </div>
                                                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-main)', fontSize: '0.875rem', fontWeight: 500, background: 'rgba(56, 189, 248, 0.1)', padding: '0.25rem 0.5rem', borderRadius: '0.25rem', border: '1px solid rgba(56, 189, 248, 0.2)' }}>
                                                                                            <Banknote size={14} />
                                                                                            {lesson.price || 0} PLN
                                                                                        </div>
                                                                                    </div>

                                                                                    <button
                                                                                        onClick={(e) => {
                                                                                            // Toggle payment only if NOT in selection mode (prevent conflict)
                                                                                            if (!selectionMode) {
                                                                                                e.stopPropagation(); // Only stop if handled
                                                                                                togglePaymentStatus(student.id, lesson.id);
                                                                                            }
                                                                                        }}
                                                                                        className={`badge ${lesson.isPaid ? 'badge-success' : 'badge-danger'}`}
                                                                                        style={{ cursor: selectionMode ? 'pointer' : 'pointer', transition: 'all 0.2s', padding: '0.375rem 0.75rem', opacity: selectionMode ? 0.7 : 1 }}
                                                                                        title={selectionMode ? "W trybie wyboru kliknięcie zaznacza lekcję" : "Zmień status płatności"}
                                                                                    >
                                                                                        {lesson.isPaid ? 'Opłacone' : 'Nieopłacone'}
                                                                                    </button>

                                                                                    {!selectionMode && (
                                                                                        <button
                                                                                            onClick={(e) => {
                                                                                                e.stopPropagation();
                                                                                                if (window.confirm('Czy na pewno usunąć tę lekcję z historii?')) {
                                                                                                    deleteLesson(student.id, lesson.id);
                                                                                                }
                                                                                            }}
                                                                                            className="btn-icon"
                                                                                            style={{ color: 'var(--color-text-muted)', padding: '0.4rem', marginLeft: '0.25rem' }}
                                                                                            title="Usuń lekcję z historii"
                                                                                        >
                                                                                            <Trash2 size={16} />
                                                                                        </button>
                                                                                    )}


                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    )
                                                                })}
                                                            </div>
                                                        </div>
                                                    );
                                                })()}
                                            </>
                                        )}

                                        {activeTab === 'stats' && (
                                            <div>
                                                <h4 style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--color-text-dim)', letterSpacing: '0.05em', fontWeight: 600, marginBottom: '1.5rem' }}>Miesięczne Podsumowanie</h4>
                                                <div style={{ display: 'grid', gap: '1rem' }}>
                                                    {getMonthlyStats(student.lessons).map(stat => (
                                                        <div key={stat.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', background: 'var(--color-bg-surface)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255,255,255,0.05)' }}>
                                                            <div>
                                                                <div style={{ fontWeight: 600, textTransform: 'capitalize', color: 'var(--color-text-main)' }}>{stat.monthName}</div>
                                                                <div style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>{stat.totalLessons} lekcji • {stat.totalHours}h</div>
                                                            </div>
                                                            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-brand-400)' }}>
                                                                {stat.totalEarnings} PLN
                                                            </div>
                                                        </div>
                                                    ))}
                                                    {getMonthlyStats(student.lessons).length === 0 && (
                                                        <p style={{ color: 'var(--color-text-muted)', fontStyle: 'italic' }}>Brak danych do podsumowania.</p>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {activeTab === 'info' && (
                                            <div style={{ maxWidth: '100%', animation: 'fadeIn 0.3s' }}>
                                                {!isEditing ? (
                                                    // READ MODE
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                                                            <div className="glass-panel" style={{ padding: '1.25rem', borderRadius: 'var(--radius-md)', background: 'var(--color-bg-surface)' }}>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
                                                                    <Phone size={16} /> Telefon
                                                                </div>
                                                                <div style={{ fontSize: '1.125rem', fontWeight: 500 }}>
                                                                    {student.phone || <span style={{ color: 'var(--color-text-dim)', fontStyle: 'italic' }}>Brak numeru</span>}
                                                                </div>
                                                            </div>
                                                            <div className="glass-panel" style={{ padding: '1.25rem', borderRadius: 'var(--radius-md)', background: 'var(--color-bg-surface)' }}>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
                                                                    <Banknote size={16} /> Stawka
                                                                </div>
                                                                <div style={{ fontSize: '1.125rem', fontWeight: 500 }}>
                                                                    {student.hourlyRate ? `${student.hourlyRate} PLN/h` : <span style={{ color: 'var(--color-text-dim)', fontStyle: 'italic' }}>Nie ustalono</span>}
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div className="glass-panel" style={{ padding: '1.25rem', borderRadius: 'var(--radius-md)', background: 'var(--color-bg-surface)' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
                                                                <Calendar size={16} /> Harmonogram
                                                            </div>
                                                            <div style={{ fontSize: '1rem', lineHeight: '1.5' }}>
                                                                {student.weeklyHours ? (
                                                                    <div style={{ marginBottom: '0.5rem' }}>
                                                                        <span style={{ fontWeight: 600, color: 'var(--color-brand-400)' }}>{student.weeklyHours}h</span> tygodniowo
                                                                    </div>
                                                                ) : null}

                                                                {(student.recurringSchedule && student.recurringSchedule.length > 0) ? (
                                                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                                                                        {student.recurringSchedule.map((slot, idx) => (
                                                                            <div key={idx} style={{ fontSize: '0.9rem', padding: '0.25rem 0.5rem', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                                                                <span style={{ color: 'var(--color-text-main)', fontWeight: 500 }}>
                                                                                    {daysOfWeek.find(d => d.value === slot.dayOfWeek)?.label}
                                                                                </span>
                                                                                <span style={{ color: 'var(--color-brand-400)' }}>
                                                                                    {slot.time}
                                                                                </span>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                ) : (
                                                                    <span style={{ color: 'var(--color-text-dim)', fontStyle: 'italic' }}>Brak stałego harmonogramu</span>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* Exam Info Read Mode */}
                                                        {student.examDate && (
                                                            <div className="glass-panel" style={{ padding: '1.25rem', borderRadius: 'var(--radius-md)', background: 'var(--color-bg-surface)', border: '1px solid rgba(255,255,255,0.05)' }}>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
                                                                    <BookOpen size={16} /> Egzamin Zawodowy
                                                                </div>
                                                                <div>
                                                                    <div style={{ fontWeight: 600, fontSize: '1.125rem' }}>{student.examQualification || 'Nieznana kwalifikacja'}</div>
                                                                    <div style={{ color: 'var(--color-brand-400)', marginTop: '0.25rem' }}>
                                                                        {new Date(student.examDate).toLocaleDateString()}
                                                                        <span style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', marginLeft: '0.5rem' }}>
                                                                            ({Math.ceil((new Date(student.examDate) - new Date()) / (1000 * 60 * 60 * 24))} dni)
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        )}

                                                        <div className="glass-panel" style={{ padding: '1.25rem', borderRadius: 'var(--radius-md)', background: 'var(--color-bg-surface)' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
                                                                <FileCode size={16} /> Zadanie Domowe
                                                            </div>
                                                            <div style={{ fontSize: '1rem', lineHeight: '1.5', whiteSpace: 'pre-wrap', color: student.homework ? 'var(--color-brand-400)' : 'var(--color-text-dim)' }}>
                                                                {student.homework || <span style={{ fontStyle: 'italic', color: 'var(--color-text-dim)' }}>Brak zadań domowych</span>}
                                                            </div>
                                                        </div>

                                                        <div className="glass-panel" style={{ padding: '1.25rem', borderRadius: 'var(--radius-md)', background: 'var(--color-bg-surface)' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
                                                                <FileText size={16} /> Notatki
                                                            </div>
                                                            <div style={{ fontSize: '1rem', lineHeight: '1.5', whiteSpace: 'pre-wrap' }}>
                                                                {student.notes || <span style={{ color: 'var(--color-text-dim)', fontStyle: 'italic' }}>Brak notatek</span>}
                                                            </div>
                                                        </div>

                                                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
                                                            <button
                                                                className="btn btn-secondary"
                                                                onClick={() => setIsEditing(true)}
                                                            >
                                                                Edytuj Dane
                                                            </button>
                                                        </div>

                                                        {/* STATS & CHARTS SECTION */}
                                                        <div style={{ marginTop: '2rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1.5rem' }}>
                                                            <button
                                                                onClick={() => setShowStats(!showStats)}
                                                                className="btn btn-secondary"
                                                                style={{ width: '100%', justifyContent: 'center', marginBottom: '1rem' }}
                                                            >
                                                                <BarChart3 size={18} />
                                                                {showStats ? 'Ukryj Statystyki i Wykresy' : 'Pokaż Statystyki i Wykresy'}
                                                            </button>

                                                            {showStats && (
                                                                <div style={{ animation: 'fadeIn 0.5s' }}>
                                                                    <div style={{ display: 'grid', gap: '1rem' }}>
                                                                        {(() => {
                                                                            const monthlyStats = getMonthlyStats(student.lessons);
                                                                            const maxEarnings = Math.max(...monthlyStats.map(s => s.totalEarnings), 1); // Prevent division by zero

                                                                            return monthlyStats.map(stat => {
                                                                                const percentage = (stat.totalEarnings / maxEarnings) * 100;

                                                                                return (
                                                                                    <div key={stat.key} style={{ padding: '1rem', background: 'var(--color-bg-surface)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255,255,255,0.05)' }}>
                                                                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                                                                                            <div>
                                                                                                <div style={{ fontWeight: 600, textTransform: 'capitalize', color: 'var(--color-text-main)' }}>{stat.monthName}</div>
                                                                                                <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{stat.totalLessons} lekcji • {stat.totalHours}h</div>
                                                                                            </div>
                                                                                            <div style={{ textAlign: 'right' }}>
                                                                                                <div style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--color-brand-400)' }}>
                                                                                                    {stat.totalEarnings} PLN
                                                                                                </div>
                                                                                                <button
                                                                                                    onClick={(e) => {
                                                                                                        e.stopPropagation();
                                                                                                        const [year, month] = stat.key.split('-');
                                                                                                        // Filter lessons for this specific month
                                                                                                        const monthlyLessons = student.lessons.filter(l => {
                                                                                                            const d = new Date(l.date);
                                                                                                            return d.getFullYear() === parseInt(year) && (d.getMonth() + 1) === parseInt(month);
                                                                                                        });
                                                                                                        generateStudentReport(student, monthlyLessons);
                                                                                                    }}
                                                                                                    className="btn-text"
                                                                                                    style={{ fontSize: '0.75rem', color: 'var(--color-text-dim)', marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.25rem', marginLeft: 'auto' }}
                                                                                                >
                                                                                                    <Download size={12} /> Raport miesięczny
                                                                                                </button>
                                                                                            </div>
                                                                                        </div>

                                                                                        {/* Visual Bar */}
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
                                                                                )
                                                                            })
                                                                        })()}

                                                                        {getMonthlyStats(student.lessons).length === 0 && (
                                                                            <p style={{ color: 'var(--color-text-muted)', fontStyle: 'italic', textAlign: 'center' }}>Brak danych do wyświetlenia wykresów.</p>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    // EDIT MODE
                                                    <div style={{ animation: 'fadeIn 0.3s' }}>
                                                        <div className="input-group">
                                                            <label className="input-label">Numer Telefonu</label>
                                                            <div style={{ position: 'relative' }}>
                                                                <input
                                                                    className="input-field"
                                                                    value={editForm.phone}
                                                                    onChange={e => {
                                                                        setEditForm({ ...editForm, phone: e.target.value });
                                                                        setIsDirty(true);
                                                                    }}
                                                                    placeholder="Brak numeru"
                                                                    style={{ paddingLeft: '2.5rem' }}
                                                                />
                                                                <div style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }}>
                                                                    <Phone size={16} />
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div className="input-group">
                                                            <label className="input-label">Stawka godzinowa (PLN)</label>
                                                            <div style={{ position: 'relative' }}>
                                                                <input
                                                                    type="number"
                                                                    className="input-field"
                                                                    value={editForm.hourlyRate}
                                                                    onChange={e => {
                                                                        setEditForm({ ...editForm, hourlyRate: e.target.value });
                                                                        setIsDirty(true);
                                                                    }}
                                                                    placeholder="np. 60"
                                                                    style={{ paddingLeft: '2.5rem' }}
                                                                />
                                                                <div style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }}>
                                                                    <Banknote size={16} />
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div className="input-group">
                                                            <label className="input-label">Stała liczba godzin tygodniowo</label>
                                                            <div style={{ position: 'relative' }}>
                                                                <input
                                                                    type="number"
                                                                    step="0.5"
                                                                    className="input-field"
                                                                    value={editForm.weeklyHours}
                                                                    onChange={e => {
                                                                        setEditForm({ ...editForm, weeklyHours: e.target.value });
                                                                        setIsDirty(true);
                                                                    }}
                                                                    placeholder="np. 1.5"
                                                                    style={{ paddingLeft: '2.5rem' }}
                                                                />
                                                                <div style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }}>
                                                                    <Clock size={16} />
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div className="glass-panel" style={{ padding: '1rem', background: 'rgba(255,255,255,0.03)', marginBottom: '1rem', borderRadius: 'var(--radius-md)' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: 'var(--color-text-muted)' }}>
                                                                <Calendar size={16} /> <h4 style={{ fontSize: '0.9rem', margin: 0 }}>Cykliczny Harmonogram</h4>
                                                            </div>

                                                            {/* List of slots */}
                                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
                                                                {(editForm.recurringSchedule || []).map((slot, idx) => (
                                                                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(14, 165, 233, 0.1)', border: '1px solid rgba(14, 165, 233, 0.2)', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-md)' }}>
                                                                        <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--color-brand-400)' }}>
                                                                            {daysOfWeek.find(d => d.value === slot.dayOfWeek)?.label.slice(0, 3)} {slot.time} ({slot.duration}h)
                                                                        </span>
                                                                        <button onClick={() => removeScheduleSlot(idx)} style={{ color: 'var(--color-text-muted)', display: 'flex', cursor: 'pointer', background: 'none', border: 'none', padding: 0 }}><XCircle size={14} /></button>
                                                                    </div>
                                                                ))}
                                                                {(editForm.recurringSchedule || []).length === 0 && <span style={{ fontSize: '0.8rem', color: 'var(--color-text-dim)', fontStyle: 'italic', padding: '0.5rem 0' }}>Brak stałych lekcji</span>}
                                                            </div>

                                                            {/* Add new slot */}
                                                            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end', background: 'rgba(0,0,0,0.2)', padding: '0.75rem', borderRadius: 'var(--radius-md)' }}>
                                                                <div style={{ flex: 1 }}>
                                                                    <label style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem', display: 'block' }}>Dzień</label>
                                                                    <select
                                                                        className="input-field"
                                                                        value={newScheduleSlot.dayOfWeek}
                                                                        onChange={e => setNewScheduleSlot({ ...newScheduleSlot, dayOfWeek: e.target.value })}
                                                                        style={{ padding: '0.5rem' }}
                                                                    >
                                                                        {daysOfWeek.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                                                                    </select>
                                                                </div>
                                                                <div style={{ flex: 1 }}>
                                                                    <label style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem', display: 'block' }}>Godzina</label>
                                                                    <input
                                                                        type="time"
                                                                        className="input-field"
                                                                        value={newScheduleSlot.time}
                                                                        onChange={e => setNewScheduleSlot({ ...newScheduleSlot, time: e.target.value })}
                                                                        style={{ padding: '0.5rem' }}
                                                                    />
                                                                </div>
                                                                <div style={{ width: '80px' }}>
                                                                    <label style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem', display: 'block' }}>Czas (h)</label>
                                                                    <input
                                                                        type="number"
                                                                        step="0.5"
                                                                        className="input-field"
                                                                        value={newScheduleSlot.duration}
                                                                        onChange={e => setNewScheduleSlot({ ...newScheduleSlot, duration: e.target.value })}
                                                                        style={{ padding: '0.5rem' }}
                                                                    />
                                                                </div>
                                                                <button
                                                                    className="btn btn-primary"
                                                                    style={{ padding: '0.6rem', height: 'auto', alignSelf: 'stretch', display: 'flex', alignItems: 'center' }}
                                                                    onClick={addScheduleSlot}
                                                                    title="Dodaj"
                                                                    type="button"
                                                                >
                                                                    <Plus size={18} />
                                                                </button>
                                                            </div>
                                                        </div>

                                                        {/* Exam Info Edit Mode */}
                                                        <div className="glass-panel" style={{ padding: '1rem', background: 'rgba(255,255,255,0.03)', marginBottom: '1rem', borderRadius: 'var(--radius-md)' }}>
                                                            <h4 style={{ fontSize: '0.9rem', marginBottom: '1rem', color: 'var(--color-text-muted)' }}>Egzamin Zawodowy</h4>
                                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                                                <div className="input-group">
                                                                    <label className="input-label">Kwalifikacja</label>
                                                                    <input
                                                                        className="input-field"
                                                                        value={editForm.examQualification}
                                                                        onChange={e => {
                                                                            setEditForm({ ...editForm, examQualification: e.target.value });
                                                                            setIsDirty(true);
                                                                        }}
                                                                        placeholder="np. INF.03"
                                                                    />
                                                                </div>
                                                                <div className="input-group">
                                                                    <label className="input-label">Data Egzaminu</label>
                                                                    <input
                                                                        type="date"
                                                                        className="input-field"
                                                                        value={editForm.examDate}
                                                                        onChange={e => {
                                                                            setEditForm({ ...editForm, examDate: e.target.value });
                                                                            setIsDirty(true);
                                                                        }}
                                                                    />
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div className="input-group">
                                                            <label className="input-label">Zadanie Domowe (Widoczne dla ucznia)</label>
                                                            <div style={{ position: 'relative' }}>
                                                                <textarea
                                                                    className="input-field"
                                                                    value={editForm.homework}
                                                                    onChange={e => {
                                                                        setEditForm({ ...editForm, homework: e.target.value });
                                                                        setIsDirty(true);
                                                                    }}
                                                                    placeholder="np. Zrobić zadanie 3 ze strony 45..."
                                                                    style={{ paddingLeft: '2.5rem', minHeight: '120px', resize: 'vertical', borderColor: 'var(--color-brand-500)', background: 'rgba(14, 165, 233, 0.05)' }}
                                                                />
                                                                <div style={{ position: 'absolute', left: '1rem', top: '1rem', color: 'var(--color-brand-400)' }}>
                                                                    <FileCode size={16} />
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div className="input-group">
                                                            <label className="input-label">Notatki / Informacje</label>
                                                            <div style={{ position: 'relative' }}>
                                                                <textarea
                                                                    className="input-field"
                                                                    value={editForm.notes}
                                                                    onChange={e => {
                                                                        setEditForm({ ...editForm, notes: e.target.value });
                                                                        setIsDirty(true);
                                                                    }}
                                                                    placeholder="Miejsce na notatki o uczniu (np. temat lekcji, co do poprawy, adres)..."
                                                                    style={{ paddingLeft: '2.5rem', minHeight: '120px', resize: 'vertical' }}
                                                                />
                                                                <div style={{ position: 'absolute', left: '1rem', top: '1rem', color: 'var(--color-text-muted)' }}>
                                                                    <FileText size={16} />
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem', animation: 'slideInUp 0.3s' }}>
                                                            <button
                                                                className="btn btn-secondary"
                                                                onClick={() => setIsEditing(false)}
                                                            >
                                                                Anuluj
                                                            </button>
                                                            <button
                                                                className="btn btn-primary"
                                                                onClick={() => handleSaveInfo(student.id)}
                                                            >
                                                                <Save size={18} /> Zapisz Zmiany
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div >

            {
                selectedStudentForLesson && (
                    <AddLessonModal
                        studentId={selectedStudentForLesson}
                        onClose={() => setSelectedStudentForLesson(null)}
                    />
                )
            }
        </>
    );
}
