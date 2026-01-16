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
  getDoc,
  setDoc,
  writeBatch
} from 'firebase/firestore';

const AppContext = createContext();

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState([]);
  const [tutorName, setTutorName] = useState('');

  // 1. Monitor Auth State
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Function to check and generate lessons for the next 28 days (4 weeks)
  const checkAndGenerateLessons = async (currentStudents, userId) => {
    if (!currentStudents) return;

    // We will generate lessons for the next 14 days (2 weeks) to populate the calendar
    const DAYS_TO_GENERATE = 14;
    const now = new Date();

    // Create a map of existing lessons to avoid duplicates efficiently
    const existingLessonKeys = new Set();
    currentStudents.forEach(s => {
      s.lessons?.forEach(l => {
        existingLessonKeys.add(`${s.id}-${l.date}-${l.time}`);
      });
    });

    const updates = [];

    for (const s of currentStudents) {
      if (!s.recurringSchedule || !Array.isArray(s.recurringSchedule) || s.recurringSchedule.length === 0) continue;

      const newLessons = [];
      const studentExistingKeys = new Set(); // track keys for this student in this run

      for (let i = 0; i < DAYS_TO_GENERATE; i++) {
        const targetDate = new Date();
        targetDate.setDate(now.getDate() + i);

        const year = targetDate.getFullYear();
        const month = String(targetDate.getMonth() + 1).padStart(2, '0');
        const day = String(targetDate.getDate()).padStart(2, '0');
        const dateStr = `${year}-${month}-${day}`;

        const dayOfWeekStr = String(targetDate.getDay()); // 0-6

        const dailySchedules = s.recurringSchedule.filter(sched => String(sched.dayOfWeek) === dayOfWeekStr);

        for (const schedule of dailySchedules) {
          const lessonKey = `${s.id}-${dateStr}-${schedule.time}`;

          if (existingLessonKeys.has(lessonKey) || studentExistingKeys.has(lessonKey)) {
            continue;
          }

          const newLesson = {
            id: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
            date: dateStr,
            time: schedule.time,
            duration: Number(schedule.duration) || 1,
            price: (s.hourlyRate || 0) * (Number(schedule.duration) || 1),
            type: 'cyclic',
            title: 'Zajęcia cykliczne',
            isPaid: false,
            status: 'planned'
          };

          newLessons.push(newLesson);
          studentExistingKeys.add(lessonKey);
        }
      }

      if (newLessons.length > 0) {
        updates.push({ studentId: s.id, allLessons: [...newLessons, ...(s.lessons || [])] });
      }
    }

    // Execute updates
    for (const update of updates) {
      try {
        const studentRef = doc(db, 'users', userId, 'students', update.studentId);
        await updateDoc(studentRef, { lessons: update.allLessons });
        console.log(`Auto-generated lessons for student ${update.studentId}`);
      } catch (e) {
        console.error("Error batch updating lessons:", e);
      }
    }
  };

  // 2. Sync Data from Firestore (when logged in)
  useEffect(() => {
    if (!user) {
      setStudents([]);
      setTutorName('');
      return;
    }

    // Fetch Tutor Profile
    getDoc(doc(db, 'users', user.uid)).then(docSnap => {
      if (docSnap.exists()) {
        setTutorName(docSnap.data().tutorName || '');
      }
    });

    const q = query(collection(db, 'users', user.uid, 'students'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const studentData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      studentData.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      setStudents(studentData);

      // MIGRATION CHECK:
      const localData = localStorage.getItem('tutpayments_students');
      if (localData && studentData.length === 0) {
        migrateLocalData(JSON.parse(localData), user.uid);
      }

      // Trigger generation after loading students
      if (studentData.length > 0) {
        checkAndGenerateLessons(studentData, user.uid);
      }
    });

    return () => unsubscribe();
  }, [user]);

  const migrateLocalData = async (localStudents, userId) => {
    try {
      const batch = writeBatch(db);
      localStudents.forEach(student => {
        const docRef = doc(collection(db, 'users', userId, 'students'));
        const { id, ...data } = student;
        batch.set(docRef, { ...data, createdAt: student.createdAt || new Date().toISOString() });
      });
      await batch.commit();
      console.log("Migration successful!");
      localStorage.removeItem('tutpayments_students');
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

  const updateTutorName = async (name) => {
    if (!user) return;
    setTutorName(name); // Valid optimistic update
    const userRef = doc(db, 'users', user.uid);
    await setDoc(userRef, { tutorName: name }, { merge: true });
  };

  const deleteLesson = async (studentId, lessonId) => {
    if (!user) return;
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    const updatedLessons = student.lessons.filter(lesson => lesson.id !== lessonId);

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

    deleteLesson,
    tutorName,
    updateTutorName,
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
