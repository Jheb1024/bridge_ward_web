import { db } from '../firebase';
import { collection, query, where, getDocs, doc, getDoc, updateDoc } from 'firebase/firestore';

const personsRef = collection(db, 'persons');
let cachedPersons = null;

export const searchPersons = async (searchName) => {
  if (!searchName || searchName.length < 2) return [];
  if (!cachedPersons) {
    const snapshot = await getDocs(personsRef);
    cachedPersons = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }
  const searchLower = searchName.toLowerCase();
  return cachedPersons
    .filter(person => person.fullName && person.fullName.toLowerCase().includes(searchLower))
    .slice(0, 20);
};

export const getPersonById = async (id) => {
  const docRef = doc(db, 'persons', id);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return { id: docSnap.id, ...docSnap.data() };
  }
  return null;
};

export const getAllPersons = async () => {
  const snapshot = await getDocs(personsRef);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

export const getPersonsByIds = async (ids) => {
  if (!ids || ids.length === 0) return [];
  const chunks = [];
  for (let i = 0; i < ids.length; i += 30) {
    chunks.push(ids.slice(i, i + 30));
  }
  const results = [];
  for (const chunk of chunks) {
    const q = query(personsRef, where('__name__', 'in', chunk));
    const snapshot = await getDocs(q);
    snapshot.docs.forEach(doc => results.push({ id: doc.id, ...doc.data() }));
  }
  return results;
};

export const updatePersonRegistration = async (personId, isRegistered) => {
  const docRef = doc(db, 'persons', personId);
  return await updateDoc(docRef, { isRegistered });
};
