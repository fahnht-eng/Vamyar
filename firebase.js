import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";

// مقادیر را از Firebase Console > Project settings > Your apps بردارید.
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBFix73lOTvq5izgHjfiv_zDKgFS6VXLlY",
  authDomain: "vamyar.firebaseapp.com",
  projectId: "vamyar",
  storageBucket: "vamyar.firebasestorage.app",
  messagingSenderId: "745189299378",
  appId: "1:745189299378:web:d84adec7f80463156e65ab",
  measurementId: "G-GV40VWPM9B"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const functions = getFunctions(app);
