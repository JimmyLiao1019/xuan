// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCLqYb6xTJEJcPCn21f4Ld9qJy9oUTfhGE",
  authDomain: "tfryespeech.firebaseapp.com",
  projectId: "tfryespeech",
  storageBucket: "tfryespeech.firebasestorage.app",
  messagingSenderId: "471157941196",
  appId: "1:471157941196:web:8d6374e412876b793fb369",
  measurementId: "G-X60CM6Q5HY"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
// Export the Firestore database instance to be used throughout the app
export const db = getFirestore(app);
