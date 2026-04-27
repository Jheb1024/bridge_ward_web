import { db } from '../firebase';
import { collection, query, where, getDocs, addDoc, orderBy, limit, serverTimestamp } from 'firebase/firestore';

const verificationsRef = collection(db, 'verifications');

// Cache to preserve state when navigating back and forth
let verificationsCache = null;

export const clearVerificationsCache = () => {
  verificationsCache = null;
};

export const getRecentVerifications = async () => {
  const q = query(verificationsRef, orderBy('createdAt', 'desc'), limit(10));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

export const getAllVerifications = async (forceRefresh = false) => {
  if (verificationsCache && !forceRefresh) {
    return verificationsCache;
  }
  const q = query(verificationsRef, orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  verificationsCache = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  return verificationsCache;
};

export const addVerification = async (personId, personName, status, notes, verifiedBy) => {
  const result = await addDoc(verificationsRef, {
    personId,
    personName,
    status,
    notes,
    verifiedBy: verifiedBy || 'Desconocido',
    createdAt: serverTimestamp()
  });
  clearVerificationsCache();
  return result;
};

export const getPersonVerifications = async (personId) => {
  const q = query(
    verificationsRef, 
    where('personId', '==', personId),
    orderBy('createdAt', 'desc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};
