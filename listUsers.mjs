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
  const snap = await getDocs(collection(db, "users"));
  snap.docs.forEach(d => {
    const u = d.data();
    console.log(`Nick: ${u.nick}, Name: ${u.name}`);
  });
  process.exit(0);
}
run();
