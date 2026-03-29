import { db } from '../firebase';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  addDoc, 
  orderBy, 
  limit, 
  serverTimestamp,
  doc,
  getDoc,
  updateDoc
} from 'firebase/firestore';

// Colecciones
const personsRef = collection(db, 'persons');
const verificationsRef = collection(db, 'verifications');

let cachedPersons = null;

/**
 * Busca personas por coincidencia de nombre (case-insensitive y en cualquier parte del nombre).
 * Al ser pocos registros (~650), cargamos todo en caché en la primera búsqueda para
 * hacer el filtrado en memoria, evitando múltiples lecturas a Firebase y permitiendo "LIKE".
 */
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

/**
 * Obtiene las verificaciones más recientes.
 */
export const getRecentVerifications = async () => {
  const q = query(
    verificationsRef, 
    orderBy('createdAt', 'desc'), 
    limit(10)
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }));
};

/**
 * Obtiene todas las verificaciones para la vista de listado y búsqueda.
 */
export const getAllVerifications = async () => {
  const q = query(
    verificationsRef, 
    orderBy('createdAt', 'desc')
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }));
};

/**
 * Agrega un nuevo registro de verificación.
 */
export const addVerification = async (personId, personName, status, notes, verifiedBy) => {
  return await addDoc(verificationsRef, {
    personId,
    personName, // Guardamos el nombre para vistas rápidas sin JOIN
    status,
    notes,
    verifiedBy: verifiedBy || 'Desconocido',
    createdAt: serverTimestamp()
  });
};

/**
 * Obtiene el historial de verificaciones de una persona.
 */
export const getPersonVerifications = async (personId) => {
  const q = query(
    verificationsRef, 
    where('personId', '==', personId),
    orderBy('createdAt', 'desc')
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }));
};

/**
 * Obtiene una persona por su ID
 */
export const getPersonById = async (id) => {
  const docRef = doc(db, 'persons', id);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return { id: docSnap.id, ...docSnap.data() };
  }
  return null;
};

/**
 * Obtiene todas las personas de la colección.
 */
export const getAllPersons = async () => {
  const snapshot = await getDocs(personsRef);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

/**
 * Obtiene múltiples personas por sus IDs.
 */
export const getPersonsByIds = async (ids) => {
  if (!ids || ids.length === 0) return [];
  
  // Firestore limit for 'in' queries is 30, we have 10 here
  const q = query(personsRef, where('__name__', 'in', ids));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

/**
 * Actualiza el estado de registro de una persona.
 */
export const updatePersonRegistration = async (personId, isRegistered) => {
  const docRef = doc(db, 'persons', personId);
  return await updateDoc(docRef, {
    isRegistered: isRegistered
  });
};
