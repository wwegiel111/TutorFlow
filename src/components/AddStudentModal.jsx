import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Banknote } from 'lucide-react';

export default function AddStudentModal({ onClose }) {
    const [name, setName] = useState('');
    const [hourlyRate, setHourlyRate] = useState('');
    const [phone, setPhone] = useState('');
    const { addStudent } = useApp();

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!name.trim()) return;
        addStudent(name, hourlyRate, phone);
        onClose();
    };

    return (
        <div className="modal-overlay" onClick={onClose} style={{ backdropFilter: 'blur(5px)' }}>
            <div className="modal-content glass-card" onClick={e => e.stopPropagation()} style={{ border: 'none', boxShadow: 'var(--shadow-lg)' }}>
                <h2 style={{ marginBottom: '1.5rem', fontSize: '1.5rem', fontWeight: 700 }}>Dodaj Ucznia</h2>
                <form onSubmit={handleSubmit}>
                    <div className="input-group">
                        <label className="input-label">Imię i Nazwisko</label>
                        <input
                            autoFocus
                            className="input-field"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            placeholder="np. Antek Kowalski"
                        />
                    </div>

                    <div className="input-group">
                        <label className="input-label">Numer Telefonu (Opcjonalnie)</label>
                        <input
                            className="input-field"
                            value={phone}
                            onChange={e => setPhone(e.target.value)}
                            placeholder="np. 500 600 700"
                        />
                    </div>

                    <div className="input-group">
                        <label className="input-label">Stawka godzinowa (PLN)</label>
                        <div style={{ position: 'relative' }}>
                            <input
                                type="number"
                                className="input-field"
                                value={hourlyRate}
                                onChange={e => setHourlyRate(e.target.value)}
                                placeholder="np. 60"
                                style={{ paddingLeft: '2.5rem' }}
                            />
                            <div style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }}>
                                <Banknote size={16} />
                            </div>
                        </div>
                        <p style={{ fontSize: '0.75rem', color: 'var(--color-text-dim)', marginTop: '0.5rem' }}>
                            Automatycznie policzymy koszt każdej lekcji.
                        </p>
                    </div>

                    <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '2rem' }}>
                        <button type="button" className="btn btn-secondary" onClick={onClose}>
                            Anuluj
                        </button>
                        <button type="submit" className="btn btn-primary">
                            Dodaj Ucznia
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
