import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, doc, writeBatch } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCXuc13fwhasK_nheJH9xD3wr044q-Z2r0",
  authDomain: "malatyatrcc.firebaseapp.com",
  projectId: "malatyatrcc",
  storageBucket: "malatyatrcc.firebasestorage.app",
  messagingSenderId: "101856155866",
  appId: "1:101856155866:web:78a5d0544fe2767864ade3"
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

function normalizeStr(str) {
  if(!str) return '';
  return str.toLocaleLowerCase('tr-TR').trim().replace(/\s+/g, ' ');
}

async function run() {
  const ridesSnap = await getDocs(collection(db, "rides"));
  const rides = ridesSnap.docs.map(d => d.data());

  const groups = {};

  for (const ride of rides) {
    const key = normalizeStr(ride.title) + "||" + Number(ride.km);
    if (!groups[key]) groups[key] = [];
    groups[key].push(ride);
  }

  const batch = writeBatch(db);
  let mergedCount = 0;

  for (const key in groups) {
    const group = groups[key];
    if (group.length > 1) {
      // Merge them into one
      const baseRide = group[0];
      const mergedParticipants = new Set();
      group.forEach(r => {
        if (r.participants) {
          r.participants.forEach(p => mergedParticipants.add(p));
        }
      });

      console.log(`Merging ${group.length} rides for [${baseRide.title}] (KM: ${baseRide.km})`);
      
      // Update the base ride with all participants
      baseRide.participants = Array.from(mergedParticipants);
      batch.set(doc(db, 'rides', baseRide.id.toString()), baseRide);
      
      // Delete the other duplicate rides
      for (let i = 1; i < group.length; i++) {
        const duplicateRide = group[i];
        batch.delete(doc(db, 'rides', duplicateRide.id.toString()));
        mergedCount++;
      }
    }
  }

  if (mergedCount > 0) {
    await batch.commit();
    console.log(`Successfully merged duplicates. Deleted ${mergedCount} redundant ride documents.`);
  } else {
    console.log("No duplicates found that have the same title and KM.");
  }

  process.exit(0);
}

run().catch(console.error);
