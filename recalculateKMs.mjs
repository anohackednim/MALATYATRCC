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

async function run() {
  const usersSnap = await getDocs(collection(db, "users"));
  const users = usersSnap.docs.map(d => d.data());
  const ridesSnap = await getDocs(collection(db, "rides"));
  const rides = ridesSnap.docs.map(d => d.data());

  const batch = writeBatch(db);

  for (const user of users) {
    const userRides = rides.filter(r => r.status === 'Onaylandı' && r.participants?.includes(user.id));
    const exactTotalKm = userRides.reduce((sum, r) => sum + Number(r.km || 0), 0);
    const exactRideHistory = userRides.map(r => ({
      id: `r_${r.id}_${user.id}`,
      title: r.title,
      km: Number(r.km || 0),
      date: r.date || new Date().toISOString().split('T')[0]
    }));

    if (user.totalKm !== exactTotalKm || JSON.stringify(user.rideHistory) !== JSON.stringify(exactRideHistory)) {
      batch.update(doc(db, 'users', user.id.toString()), {
        totalKm: exactTotalKm,
        rideHistory: exactRideHistory
      });
      console.log(`Updated ${user.nick}: KM set to ${exactTotalKm}`);
    }
  }

  await batch.commit();
  console.log(`Success! Recalculated KMs mathematically.`);
  process.exit(0);
}

run().catch(console.error);
