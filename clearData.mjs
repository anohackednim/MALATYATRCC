import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, deleteDoc, doc } from "firebase/firestore";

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
  console.log("Fetching archivedUsers...");
  const archivedSnap = await getDocs(collection(db, "archivedUsers"));
  for (const d of archivedSnap.docs) {
    console.log(`Deleting archived user: ${d.data().nick || d.id}`);
    await deleteDoc(doc(db, "archivedUsers", d.id));
  }

  console.log("Fetching adminLogs...");
  const logsSnap = await getDocs(collection(db, "adminLogs"));
  for (const d of logsSnap.docs) {
    console.log(`Deleting log: ${d.id}`);
    await deleteDoc(doc(db, "adminLogs", d.id));
  }

  console.log("Done clearing logs and archived users.");
  process.exit(0);
}
run();
