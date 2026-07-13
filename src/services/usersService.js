import { db } from '../firebase';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';

const usersRef = collection(db, 'users');

export const getAllUsers = async () => {
  const snapshot = await getDocs(usersRef);
  return snapshot.docs.map(doc => ({ email: doc.id, ...doc.data() }));
};

export const updateUserRole = async (email, newRole) => {
  const userRef = doc(db, 'users', email);
  await updateDoc(userRef, { role: newRole });
};
