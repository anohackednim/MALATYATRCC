import { initializeApp } from "firebase/app";
import { initializeFirestore, memoryLocalCache } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyCXuc13fwhasK_nheJH9xD3wr044q-Z2r0",
  authDomain: "malatyatrcc.firebaseapp.com",
  projectId: "malatyatrcc",
  storageBucket: "malatyatrcc.firebasestorage.app",
  messagingSenderId: "101856155866",
  appId: "1:101856155866:web:78a5d0544fe2767864ade3"
};

const app = initializeApp(firebaseConfig);

// Memory cache: Sayfa açıkken veriler RAM'de tutulur → gezinirken anında yüklenir
// experimentalForceLongPolling + useFetchStreams: false -> Güvenli İnternet (Aile Profili) kısıtlamalarını %100 aşar, VPN gerekmez
export const db = initializeFirestore(app, {
  localCache: memoryLocalCache(),
  experimentalForceLongPolling: true,
  useFetchStreams: false,
});

export const storage = getStorage(app);
