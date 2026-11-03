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

const missingKms = [
  { nick: "REVOLVER", km: 1500 }, // Fırat
  { nick: "KAPGAN", km: 1500 }, // Mirsad
  { nick: "ENGINEER", km: 1700 }, // Selim
  { nick: "ENGRAVER", km: 1000 }, // Ali
  { nick: "GAMBLER", km: 200 } // Can
];

async function run() {
  const usersSnap = await getDocs(collection(db, "users"));
  const users = usersSnap.docs.map(d => d.data());
  
  const batch = writeBatch(db);
  const timeNow = Date.now();
  let count = 0;
  
  for (const legacy of missingKms) {
    const user = users.find(u => u.nick === legacy.nick);
    
    if (user) {
      console.log(`Adding ${legacy.km} KM to ${user.nick}`);
      const reqId = timeNow + count;
      const desc = "Geçmiş Toplantı KM Toplamı";
      
      const req = { 
        id: reqId, 
        userId: user.id, 
        km: legacy.km, 
        description: desc, 
        author: "KAPGAN", 
        status: 'Onaylandı', 
        date: new Date().toISOString() 
      };
      batch.set(doc(db, 'kmRequests', reqId.toString()), req);
      
      const newHistoryItem = { 
        id: `kmreq_legacy_missing_${reqId}`, 
        title: desc, 
        km: legacy.km, 
        date: new Date().toISOString().split('T')[0] 
      };
      
      batch.set(doc(db, 'users', user.id.toString()), {
        ...user,
        totalKm: (user.totalKm || 0) + legacy.km,
        rideHistory: [...(user.rideHistory || []), newHistoryItem],
      });
      
      count++;
    }
  }
  
  await batch.commit();
  console.log(`Success!`);
  process.exit(0);
}
run();
