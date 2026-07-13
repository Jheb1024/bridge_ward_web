import { db } from '../src/firebase.js';
import { doc, setDoc } from 'firebase/firestore';

const usersToSeed = [
  { email: 'hectorcharles123@gmail.com', role: 'admin' },
  { email: 'jhebreak@gmail.com', role: 'admin' },
  { email: 'juancardenas2000@hotmail.com', role: 'admin' },
  { email: 'ivan.vilchis.castillo@missionary.org', role: 'verifier' },
  { email: 'luis.juarez.hernandez@missionary.org', role: 'verifier' }
];

async function seed() {
  console.log('Starting seed process...');
  for (const user of usersToSeed) {
    try {
      const userRef = doc(db, 'users', user.email);
      await setDoc(userRef, { role: user.role });
      console.log(`Successfully added role for: ${user.email}`);
    } catch (e) {
      console.error(`Error adding role for ${user.email}:`, e);
    }
  }
  console.log('Seed process finished. Exiting...');
  process.exit(0);
}

seed();
