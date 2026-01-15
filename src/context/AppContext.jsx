import { createContext, useContext, useState, useEffect } from 'react';
import { auth, db } from '../lib/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  collection,
  query,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  writeBatch
} from 'firebase/firestore';

const AppContext = createContext();

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState([]);

  // 1. Monitor Auth State
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // 2. Sync Data from Firestore (when logged in)
  useEffect(() => {
    if (!user) {
      setStudents([]);
      return;
    }

    const q = query(collection(db, 'users', user.uid, 'students'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const studentData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      // Sort by creation time if needed, currently just by array order
      // Using createdAt string might be good to sort by
      studentData.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      setStudents(studentData);

      // MIGRATION CHECK:
      // If we have local data but Firestore is empty (first login), migrate.
      // Or simply: check if we have local data, if so, upload and clear.
      const localData = localStorage.getItem('tutpayments_students');
      if (localData && studentData.length === 0) {
        migrateLocalData(JSON.parse(localData), user.uid);
      }
    });

    return () => unsubscribe();
  }, [user]);

  const migrateLocalData = async (localStudents, userId) => {
    try {
      const batch = writeBatch(db);
      localStudents.forEach(student => {
        // Create a new ref for each student
        const docRef = doc(collection(db, 'users', userId, 'students'));
        // Remove the old ID to let Firestore generate (or keep it but docRef needs it)
        // We'll let Firestore generate ID for doc, and store old ID if needed, 
        // but easier to just spread data and let docRef be the ID source.
        const { id, ...data } = student;
        batch.set(docRef, { ...data, createdAt: student.createdAt || new Date().toISOString() });
      });
      await batch.commit();
      console.log("Migration successful!");
      localStorage.removeItem('tutpayments_students'); // Clear local after success
    } catch (e) {
      console.error("Migration failed:", e);
    }
  };

  const addStudent = async (name, hourlyRate, phone) => {
    if (!user) return;
    try {
      await addDoc(collection(db, 'users', user.uid, 'students'), {
        name,
        hourlyRate: Number(hourlyRate) || 0,
        phone: phone || '',
        notes: '',
        lessons: [],
        createdAt: new Date().toISOString(),
        weeklyHours: 0,
        scheduleDescription: ''
      });
    } catch (e) {
      console.error("Error adding student: ", e);
    }
  };

  const deleteStudent = async (studentId) => {
    if (!user) return;
    await deleteDoc(doc(db, 'users', user.uid, 'students', studentId));
  };

  const updateStudent = async (studentId, updatedFields) => {
    if (!user) return;
    const studentRef = doc(db, 'users', user.uid, 'students', studentId);
    await updateDoc(studentRef, updatedFields);
  };

  const addLesson = async (studentId, lessonData) => {
    if (!user) return;
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    const duration = lessonData.duration || 1;
    const price = lessonData.price !== undefined ? lessonData.price : (student.hourlyRate * duration);

    const newLesson = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      ...lessonData,
      price: Number(price)
    };

    const studentRef = doc(db, 'users', user.uid, 'students', studentId);
    await updateDoc(studentRef, {
      lessons: [newLesson, ...student.lessons]
    });
  };

  const togglePaymentStatus = async (studentId, lessonId) => {
    if (!user) return;
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    const updatedLessons = student.lessons.map(lesson => {
      if (lesson.id === lessonId) {
        return { ...lesson, isPaid: !lesson.isPaid };
      }
      return lesson;
    });

    const studentRef = doc(db, 'users', user.uid, 'students', studentId);
    await updateDoc(studentRef, { lessons: updatedLessons });
  };

  const logout = () => signOut(auth);

  const value = {
    user,
    loading,
    students,
    addStudent,
    updateStudent,
    deleteStudent,
    addLesson,
    togglePaymentStatus,
    logout
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
