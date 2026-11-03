import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";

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
  const burkut = users.find(u => u.nick === "BÜRKÜT");
  
  if(burkut) {
    console.log("BÜRKÜT Data:", JSON.stringify(burkut, null, 2));
  } else {
    console.log("BÜRKÜT not found");
  }

  const ridesSnap = await getDocs(collection(db, "rides"));
  const rides = ridesSnap.docs.map(d => d.data());
  const burkutRides = rides.filter(r => r.participants && r.participants.includes(burkut.id));
  
  console.log("BÜRKÜT Rides:", JSON.stringify(burkutRides, null, 2));

  // Let's recalculate the exact sum of his approved rides
  const sum = burkutRides.filter(r => r.status === 'Onaylandı').reduce((sum, r) => sum + Number(r.km || 0), 0);
  console.log("Mathematical Sum of Rides:", sum);
  console.log("Current totalKm in user doc:", burkut.totalKm);

  process.exit(0);
}

run().catch(console.error);
