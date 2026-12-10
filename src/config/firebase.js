import { initializeApp } from "firebase/app";
import { initializeFirestore, memoryLocalCache } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getMessaging, isSupported } from "firebase/messaging";

const firebaseConfig = {
  apiKey: "AIzaSyCXuc13fwhasK_nheJH9xD3wr044q-Z2r0",
  authDomain: "malatyatrcc.firebaseapp.com",
  projectId: "malatyatrcc",
  storageBucket: "malatyatrcc.firebasestorage.app",
  messagingSenderId: "101856155866",
  appId: "1:101856155866:web:78a5d0544fe2767864ade3"
};

export const FCM_VAPID_KEY =
  "BNf7-50LYOgjYyPVYVYWCpip7Du304UAOuLYQE8GQEEM_B8OvgLkHK_Eh2p0_bVKbCGZyBW5nfiCo6b49OfS_0I";

const app = initializeApp(firebaseConfig);

// Memory cache: Sayfa açıkken veriler RAM'de tutulur → gezinirken anında yüklenir
// experimentalForceLongPolling + useFetchStreams: false -> Güvenli İnternet (Aile Profili) kısıtlamalarını %100 aşar, VPN gerekmez
export const db = initializeFirestore(app, {
  localCache: memoryLocalCache(),
  experimentalForceLongPolling: true,
  useFetchStreams: false,
});

export const storage = getStorage(app);

export const getFirebaseMessaging = async () => {
  try {
    const supported = await isSupported();
    if (!supported) return null;
    return getMessaging(app);
  } catch {
    return null;
  }
};
