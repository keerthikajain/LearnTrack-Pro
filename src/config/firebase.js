// Firebase configuration
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp } from 'firebase/app';
import { getReactNativePersistence, initializeAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyAJF760SAZUj0uG5ZmlooOhK_gk5ooJnxc",
  authDomain: "notakto-23.firebaseapp.com",
  projectId: "notakto-23",
  storageBucket: "notakto-23.firebasestorage.app",
  messagingSenderId: "82034635209",
  appId: "1:82034635209:web:6c258c70e98edfdb45b818"
};

// Initialize Firebase with simple error handling
let app;
let auth;

try {
  app = initializeApp(firebaseConfig);
  
  // Initialize Firebase Auth with AsyncStorage persistence for React Native
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
  
  console.log('Firebase initialized successfully');
} catch (error) {
  // Handle duplicate app error gracefully
  if (error.code === 'app/duplicate-app') {
    console.log('Firebase app already initialized, using existing instance');
    // For duplicate app, we'll need to import getApp
    const { getApp } = require('firebase/app');
    const { getAuth } = require('firebase/auth');
    app = getApp();
    auth = getAuth(app);
  } else {
    console.error('Firebase initialization error:', error);
    throw error;
  }
}

export { auth };
export default app;
