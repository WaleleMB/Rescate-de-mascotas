import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut as fbSignOut, 
  onAuthStateChanged,
  updateProfile,
  Auth,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  getFirestore, 
  Firestore,
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  onSnapshot
} from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: "AIzaSyBUFicmX_-E3mubBD5sjObMtmw4J3cTPKw",
  authDomain: "rescate-de-perritos.firebaseapp.com",
  projectId: "rescate-de-perritos",
  storageBucket: "rescate-de-perritos.firebasestorage.app",
  messagingSenderId: "651258404616",
  appId: "1:651258404616:web:d5fbe31f610376a7f456bd"
};

let app: FirebaseApp;
let auth: Auth;
let db: Firestore;

try {
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
} catch (error) {
  console.warn("Firebase initialization notice:", error);
}

export { app, auth, db, signInWithEmailAndPassword, createUserWithEmailAndPassword, fbSignOut, onAuthStateChanged, updateProfile };
export type { FirebaseUser };
