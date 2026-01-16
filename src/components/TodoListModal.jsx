import { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { X, Plus, Trash2, CheckSquare, Square } from 'lucide-react';
import { collection, addDoc, deleteDoc, updateDoc, doc, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';

export default function TodoListModal({ onClose }) {
    const { user } = useApp();
    const [todos, setTodos] = useState([]);
    const [newTodo, setNewTodo] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) return;

        const q = query(collection(db, 'users', user.uid, 'todos'), orderBy('createdAt', 'desc'));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const todosData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setTodos(todosData);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user]);

    const handleAddTodo = async (e) => {
        e.preventDefault();
        if (!newTodo.trim()) return;

        try {
            await addDoc(collection(db, 'users', user.uid, 'todos'), {
                text: newTodo,
                completed: false,
                createdAt: new Date().toISOString()
            });
            setNewTodo('');
        } catch (error) {
            console.error("Error adding todo:", error);
        }
    };

    const toggleTodo = async (todo) => {
        try {
            await updateDoc(doc(db, 'users', user.uid, 'todos', todo.id), {
                completed: !todo.completed
            });
        } catch (error) {
            console.error("Error toggling todo:", error);
        }
    };

    const deleteTodo = async (id) => {
        try {
            await deleteDoc(doc(db, 'users', user.uid, 'todos', id));
        } catch (error) {
            console.error("Error deleting todo:", error);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose} style={{ backdropFilter: 'blur(5px)' }}>
            <div className="modal-content glass-card" onClick={e => e.stopPropagation()} style={{ border: 'none', boxShadow: 'var(--shadow-lg)', width: '100%', maxWidth: '500px', height: '80vh', display: 'flex', flexDirection: 'column' }}>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Moje Zadania</h2>
                    <button onClick={onClose} className="btn-icon">
                        <X size={24} />
                    </button>
                </div>

                <form onSubmit={handleAddTodo} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
                    <input
                        className="input-field"
                        value={newTodo}
                        onChange={e => setNewTodo(e.target.value)}
                        placeholder="Co masz do zrobienia?"
                        autoFocus
                    />
                    <button type="submit" className="btn btn-primary" style={{ padding: '0.75rem' }}>
                        <Plus size={24} />
                    </button>
                </form>

                <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem', paddingRight: '0.5rem' }}>
                    {loading ? (
                        <p style={{ textAlign: 'center', color: 'var(--color-text-muted)' }}>Ładowanie...</p>
                    ) : todos.length === 0 ? (
                        <div style={{ textAlign: 'center', marginTop: '2rem', opacity: 0.5 }}>
                            <CheckSquare size={48} style={{ margin: '0 auto 1rem', display: 'block' }} />
                            <p>Wszystko zrobione! 🎉</p>
                        </div>
                    ) : (
                        todos.map(todo => (
                            <div key={todo.id} className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', borderRadius: 'var(--radius-md)', background: todo.completed ? 'rgba(255,255,255,0.02)' : 'var(--color-bg-surface)' }}>
                                <button onClick={() => toggleTodo(todo)} style={{ color: todo.completed ? 'var(--color-success)' : 'var(--color-text-dim)', background: 'none', border: 'none', cursor: 'pointer' }}>
                                    {todo.completed ? <CheckSquare size={24} /> : <Square size={24} />}
                                </button>
                                <span style={{ flex: 1, textDecoration: todo.completed ? 'line-through' : 'none', color: todo.completed ? 'var(--color-text-dim)' : 'var(--color-text-main)', transition: 'all 0.2s' }}>
                                    {todo.text}
                                </span>
                                <button onClick={() => deleteTodo(todo.id)} className="btn-icon" style={{ color: 'var(--color-danger)', opacity: 0.7 }}>
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
