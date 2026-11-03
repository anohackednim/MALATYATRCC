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
  const snap = await getDocs(collection(db, "archivedUsers"));
  let found = false;
  for (const d of snap.docs) {
    const u = d.data();
    if (u.nick && u.nick.toLowerCase() === "dfdf") {
      found = true;
      console.log(`FOUND DFDF! DocID: ${d.id}, Data ID: ${u.id}`);
      await deleteDoc(doc(db, "archivedUsers", d.id));
      console.log("DELETED.");
    }
  }
  if (!found) console.log("DFDF not found in archivedUsers.");
  process.exit(0);
}
run();
