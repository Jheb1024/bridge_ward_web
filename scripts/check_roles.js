import { db } from '../src/firebase.js';
import { doc, getDoc, collection, getDocs } from 'firebase/firestore';

async function check() {
  console.log('Fetching users...');
  try {
    const snap = await getDocs(collection(db, 'users'));
    snap.forEach(d => {
      console.log(d.id, '=>', d.data());
    });
  } catch (e) {
    console.error(e);
  }
  process.exit(0);
}

check();
