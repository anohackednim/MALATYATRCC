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

const legacyKms = [
  { nick: "FIRAT BULUT", km: 1500 },
  { nick: "MİRSAD", km: 1500 },
  { nick: "SELİM", km: 1700 },
  { nick: "İSLAM", km: 1000 },
  { nick: "CEM", km: 600 },
  { nick: "ALİ", km: 1000 },
  { nick: "YUSUF", km: 350 },
  { nick: "MURAT", km: 500 },
  { nick: "MÜRSEL", km: 500 },
  { nick: "VEYSEL", km: 1500 },
  { nick: "ARDA", km: 1500 },
  { nick: "CANER TEMEL", km: 200 },
  { nick: "CAN", km: 200 }
];

async function run() {
  console.log("Fetching users...");
  const usersSnap = await getDocs(collection(db, "users"));
  const users = usersSnap.docs.map(d => d.data());
  
  const batch = writeBatch(db);
  const timeNow = Date.now();
  let count = 0;
  
  for (const legacy of legacyKms) {
    const user = users.find(u => 
      u.nick.toLowerCase() === legacy.nick.toLowerCase() || 
      (u.name && u.name.toLowerCase().includes(legacy.nick.toLowerCase())) ||
      (legacy.nick === "MİRSAD" && u.nick === "MIRSAD") ||
      (legacy.nick === "İSLAM" && u.nick === "ISLAM")
    );
    
    if (user) {
      console.log(`Found user: ${user.nick} -> Adding ${legacy.km} KM`);
      
      const reqId = timeNow + count;
      const desc = "Geçmiş Toplantı KM Toplamı";
      
      // 1. Create kmRequest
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
      
      // 2. Update user
      const newHistoryItem = { 
        id: `kmreq_legacy_${reqId}`, 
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
    } else {
      console.log(`USER NOT FOUND: ${legacy.nick}`);
    }
  }
  
  await batch.commit();
  console.log(`Success! Added legacy KMs to ${count} users.`);
  process.exit(0);
}

run().catch(console.error);
