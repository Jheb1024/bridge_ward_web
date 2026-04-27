import { db } from '../firebase';
import { collection, query, where, getDocs, doc, getDoc, updateDoc, setDoc, arrayUnion } from 'firebase/firestore';

const userLinkedPersonsRef = collection(db, 'user_linked_persons');
const attendancesRef = collection(db, 'attendances');

export const getUserLinkedPersons = async (userId) => {
  const docRef = doc(db, 'user_linked_persons', userId);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return docSnap.data().linkedPersonIds || [];
  }
  return [];
};

export const linkPersonToUser = async (userId, personId) => {
  const docRef = doc(db, 'user_linked_persons', userId);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    const currentList = docSnap.data().linkedPersonIds || [];
    if (!currentList.includes(personId)) {
      await updateDoc(docRef, { linkedPersonIds: [...currentList, personId] });
    }
  } else {
    await setDoc(docRef, { linkedPersonIds: [personId] });
  }
};

export const unlinkPersonFromUser = async (userId, personId) => {
  const docRef = doc(db, 'user_linked_persons', userId);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    const currentList = docSnap.data().linkedPersonIds || [];
    const newList = currentList.filter(id => id !== personId);
    await updateDoc(docRef, { linkedPersonIds: newList });
  }
};

export const registerAttendance = async (userId, personId, personName, dateString) => {
  const docRef = doc(db, 'attendances', personId);
  const docSnap = await getDoc(docRef);

  const attendanceObject = { dateString, attended: "Yes" };

  if (docSnap.exists()) {
    // Check if they already attended today (optional, arrayUnion prevents duplicates but just in case)
    const data = docSnap.data();
    const hasAttended = data.attendances?.some(a => a.dateString === dateString && a.attended === "Yes");
    if (hasAttended) {
      throw new Error('Ya existe una asistencia registrada para esta persona en este día.');
    }

    await updateDoc(docRef, {
      attendances: arrayUnion(attendanceObject)
    });
  } else {
    const nowOptions = { year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit', timeZoneName: 'short' };
    await setDoc(docRef, {
      createdAt: new Date().toLocaleString('es-MX', nowOptions),
      personId,
      personName,
      userId,
      attendances: [attendanceObject]
    });
  }
};

export const checkTodayAttendance = async (personIds, dateString) => {
  if (!personIds || personIds.length === 0) return new Set();

  const chunks = [];
  for (let i = 0; i < personIds.length; i += 30) {
    chunks.push(personIds.slice(i, i + 30));
  }

  const attendedIds = new Set();
  const attendanceObject = { dateString, attended: "Yes" };

  for (const chunk of chunks) {
    const q = query(
      attendancesRef,
      where('personId', 'in', chunk),
      where('attendances', 'array-contains', attendanceObject)
    );
    const snapshot = await getDocs(q);
    snapshot.forEach(doc => attendedIds.add(doc.data().personId));
  }
  return attendedIds;
};

export const getAttendancesByDate = async (dateString) => {
  const attendanceObject = { dateString, attended: "Yes" };
  const q = query(
    attendancesRef, 
    where('attendances', 'array-contains', attendanceObject)
  );
  const snapshot = await getDocs(q);
  
  const results = [];
  snapshot.docs.forEach(docSnap => {
    const data = docSnap.data();
    results.push({
      id: docSnap.id,
      personId: data.personId,
      personName: data.personName,
      userId: data.userId,
      dateString: dateString
    });
  });
  return results;
};
