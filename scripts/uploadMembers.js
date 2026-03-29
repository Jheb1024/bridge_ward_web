import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { collection, addDoc } from 'firebase/firestore';

// Cargar variables de entorno del archivo .env para compatibilidad con Node.js
import { process } from 'node:process';
if (process.loadEnvFile) {
  process.loadEnvFile(new URL('../.env', import.meta.url));
}

import { db } from '../src/firebase.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Lee el archivo JSON
const jsonPath = resolve(__dirname, '../src/assets/membersData/memberList.json');
const rawData = readFileSync(jsonPath, 'utf8');
const members = JSON.parse(rawData);

async function uploadData() {
  console.log(`Iniciando la carga de ${members.length} miembros a Firestore en la colección persons...`);
  const personsCollection = collection(db, 'persons'); 

  let successCount = 0;
  let errorCount = 0;

  // Subimos los registros secuencialmente
  for (const member of members) {
    try {
      // Mapear los datos al nuevo esquema
      const personData = {
        fullName: member.nameListPreferredLocal,
        address: member.formattedAddress,
        age: member.age
      };
      // addDoc crea automáticamente un ID único para cada documento en Firestore
      await addDoc(personsCollection, personData);
      successCount++;
      
      // Imprimir progreso cada 50 registros
      if (successCount % 50 === 0) {
        console.log(`Subidos ${successCount} registros...`);
      }
    } catch (e) {
      console.error('Error al subir un registro:', e);
      errorCount++;
    }
  }

  console.log('--- Proceso Finalizado ---');
  console.log(`Registros subidos con éxito: ${successCount}`);
  console.log(`Registros con error: ${errorCount}`);
  process.exit(0);
}

uploadData();
