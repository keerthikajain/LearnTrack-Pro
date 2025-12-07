// Firebase Authentication utilities
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    createUserWithEmailAndPassword,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signOut
} from 'firebase/auth';
import { auth } from '../config/firebase';

const USER_PROFILE_PREFIX = 'user_profile_';

/**
 * Sign up a new user with email and password
 * @param {string} email - User email
 * @param {string} password - User password
 * @param {Object} profile - User profile data (fullName, phone)
 * @returns {Promise<Object>} User credential with profile
 */
export async function signUpWithEmail(email, password, profile) {
  try {
    // Create user in Firebase Auth
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Save user profile to AsyncStorage mapped to Firebase UID
    const userProfile = {
      uid: user.uid,
      email: user.email,
      fullName: profile.fullName || '',
      phone: profile.phone || '',
      role: profile.role || 'student', // Default to student if no role specified
      createdAt: Date.now()
    };

    await AsyncStorage.setItem(
      `${USER_PROFILE_PREFIX}${user.uid}`,
      JSON.stringify(userProfile)
    );

    return { user, profile: userProfile };
  } catch (error) {
    throw error;
  }
}

/**
 * Sign in with email and password
 * @param {string} email - User email
 * @param {string} password - User password
 * @returns {Promise<Object>} User credential with profile
 */
export async function signInWithEmail(email, password) {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Get user profile from AsyncStorage
    const profileData = await AsyncStorage.getItem(`${USER_PROFILE_PREFIX}${user.uid}`);
    const profile = profileData ? JSON.parse(profileData) : null;

    return { user, profile };
  } catch (error) {
    throw error;
  }
}

/**
 * Sign out current user
 * @returns {Promise<void>}
 */
export async function signOutUser() {
  try {
    await signOut(auth);
  } catch (error) {
    throw error;
  }
}

/**
 * Get current user profile
 * @returns {Promise<Object|null>} User profile or null
 */
export async function getCurrentUserProfile() {
  try {
    const user = auth.currentUser;
    if (!user) return null;

    const profileData = await AsyncStorage.getItem(`${USER_PROFILE_PREFIX}${user.uid}`);
    if (!profileData) return null;

    return JSON.parse(profileData);
  } catch (error) {
    console.warn('Error getting current user profile:', error);
    return null;
  }
}

/**
 * Update current user profile
 * @param {Object} updates - Profile fields to update (can include email)
 * @returns {Promise<Object>} Updated profile
 */
export async function updateUserProfile(updates) {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error('No user logged in');

    // If email is being updated, update it in Firebase Auth first
    if (updates.email && updates.email !== user.email) {
      await updateEmail(user, updates.email);
    }

    // Get current profile
    const profileData = await AsyncStorage.getItem(`${USER_PROFILE_PREFIX}${user.uid}`);
    const currentProfile = profileData ? JSON.parse(profileData) : {};

    // Merge updates
    const updatedProfile = {
      ...currentProfile,
      ...updates,
      uid: user.uid, // Ensure UID is preserved
      email: updates.email || user.email, // Use updated email or current
      updatedAt: Date.now()
    };

    // Save updated profile
    await AsyncStorage.setItem(
      `${USER_PROFILE_PREFIX}${user.uid}`,
      JSON.stringify(updatedProfile)
    );

    return updatedProfile;
  } catch (error) {
    console.warn('Error updating user profile:', error);
    throw error;
  }
}

/**
 * Listen to auth state changes
 * @param {Function} callback - Callback function (user) => {}
 * @returns {Function} Unsubscribe function
 */
export function onAuthStateChange(callback) {
  return onAuthStateChanged(auth, callback);
}

/**
 * Get Firebase Auth error message
 * @param {string} errorCode - Firebase error code
 * @returns {string} User-friendly error message
 */
export function getAuthErrorMessage(errorCode) {
  switch (errorCode) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/invalid-email':
      return 'Invalid email address.';
    case 'auth/operation-not-allowed':
      return 'Email/password accounts are not enabled.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/user-not-found':
      return 'No account found with this email.';
    case 'auth/wrong-password':
      return 'Incorrect password.';
    case 'auth/invalid-credential':
      return 'Invalid email or password.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please try again later.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your connection.';
    default:
      return 'An error occurred. Please try again.';
  }
}
