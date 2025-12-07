import AsyncStorage from '@react-native-async-storage/async-storage';
import { v4 as uuidv4 } from 'uuid';

// Storage keys
const USERS_KEY = 'ltp_users'; // Array of all users
const CURRENT_USER_ID_KEY = 'ltp_current_user_id'; // ID of currently logged in user
const LOGGED_IN_KEY = 'ltp_logged_in'; // Legacy flag, kept for compatibility

/**
 * Get all users from storage
 * @returns {Promise<Array>} Array of user objects
 */
export async function getAllUsers() {
  try {
    const value = await AsyncStorage.getItem(USERS_KEY);
    return value ? JSON.parse(value) : [];
  } catch (error) {
    console.warn('getAllUsers error', error);
    return [];
  }
}

/**
 * Save all users to storage
 * @param {Array} users - Array of user objects
 */
export async function saveAllUsers(users) {
  try {
    await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch (error) {
    console.warn('saveAllUsers error', error);
    throw error;
  }
}

/**
 * Get current user ID
 * @returns {Promise<string|null>} Current user ID or null
 */
export async function getCurrentUserId() {
  try {
    return await AsyncStorage.getItem(CURRENT_USER_ID_KEY);
  } catch (error) {
    console.warn('getCurrentUserId error', error);
    return null;
  }
}

/**
 * Set current user ID
 * @param {string|null} userId - User ID to set as current, or null to clear
 */
export async function setCurrentUserId(userId) {
  try {
    if (userId) {
      await AsyncStorage.setItem(CURRENT_USER_ID_KEY, userId);
    } else {
      await AsyncStorage.removeItem(CURRENT_USER_ID_KEY);
    }
  } catch (error) {
    console.warn('setCurrentUserId error', error);
    throw error;
  }
}

/**
 * Get current user object
 * @returns {Promise<Object|null>} Current user object or null
 */
export async function getCurrentUser() {
  try {
    const userId = await getCurrentUserId();
    if (!userId) {
      return null;
    }
    const users = await getAllUsers();
    return users.find(user => user.id === userId) || null;
  } catch (error) {
    console.warn('getCurrentUser error', error);
    return null;
  }
}

/**
 * Add a new user to the users array
 * @param {Object} userData - User data { fullName, email, phone, password, role }
 * @returns {Promise<Object>} Created user object with id
 */
export async function addUser(userData) {
  try {
    const users = await getAllUsers();
    const newUser = {
      id: uuidv4(),
      fullName: userData.fullName,
      email: userData.email.trim().toLowerCase(),
      phone: userData.phone,
      password: userData.password,
      role: userData.role || 'student', // Default to student
    };
    users.push(newUser);
    await saveAllUsers(users);
    return newUser;
  } catch (error) {
    console.warn('addUser error', error);
    throw error;
  }
}

/**
 * Check if a user with email and role already exists
 * @param {string} email - Email to check
 * @param {string} role - Role to check ('student' or 'admin')
 * @returns {Promise<boolean>} True if user exists
 */
export async function doesEmailExistForRole(email, role) {
  try {
    const users = await getAllUsers();
    const normalizedEmail = email.trim().toLowerCase();
    return users.some(
      user => user.email === normalizedEmail && user.role === role
    );
  } catch (error) {
    console.warn('doesEmailExistForRole error', error);
    return false;
  }
}

/**
 * Find user by email and role
 * @param {string} email - Email to search
 * @param {string} role - Role to search
 * @returns {Promise<Object|null>} User object or null
 */
export async function findUserByEmailAndRole(email, role) {
  try {
    const users = await getAllUsers();
    const normalizedEmail = email.trim().toLowerCase();
    return users.find(
      user => user.email === normalizedEmail && user.role === role
    ) || null;
  } catch (error) {
    console.warn('findUserByEmailAndRole error', error);
    return null;
  }
}

/**
 * Set logged in state (legacy compatibility)
 * @param {boolean} value - Logged in state
 */
export async function setLoggedIn(value) {
  try {
    if (value) {
      await AsyncStorage.setItem(LOGGED_IN_KEY, 'true');
    } else {
      await AsyncStorage.removeItem(LOGGED_IN_KEY);
    }
  } catch (error) {
    console.warn('setLoggedIn error', error);
    throw error;
  }
}

/**
 * Check if user is logged in
 * @returns {Promise<boolean>} True if logged in
 */
export async function isLoggedIn() {
  try {
    const userId = await getCurrentUserId();
    return userId !== null;
  } catch (error) {
    console.warn('isLoggedIn error', error);
    return false;
  }
}

/**
 * Logout - clear current user but keep all users
 */
export async function logout() {
  try {
    await setCurrentUserId(null);
    await setLoggedIn(false);
  } catch (error) {
    console.warn('logout error', error);
    throw error;
  }
}

/**
 * Get user by ID
 * @param {string} userId - User ID
 * @returns {Promise<Object|null>} User object or null
 */
export async function getUserById(userId) {
  try {
    const users = await getAllUsers();
    return users.find(user => user.id === userId) || null;
  } catch (error) {
    console.warn('getUserById error', error);
    return null;
  }
}

// Legacy compatibility functions (for backward compatibility)
/**
 * @deprecated Use getCurrentUser() instead
 */
export async function getUser() {
  return getCurrentUser();
}

/**
 * @deprecated Use addUser() instead
 */
export async function saveUser(user) {
  // For backward compatibility, if no role is specified, default to student
  const userWithRole = {
    ...user,
    role: user.role || 'student',
  };
  return addUser(userWithRole);
}

/**
 * @deprecated Use doesEmailExistForRole() instead
 */
export async function doesEmailExist(email) {
  try {
    const users = await getAllUsers();
    const normalizedEmail = email.trim().toLowerCase();
    return users.some(user => user.email === normalizedEmail);
  } catch (error) {
    console.warn('doesEmailExist error', error);
    return false;
  }
}

/**
 * @deprecated Use logout() instead
 */
export async function clearUser() {
  return logout();
}

/**
 * Migrate old single user format to new multi-user format
 * This is called automatically on first use to ensure backward compatibility
 */
export async function migrateOldUserFormat() {
  try {
    const oldUserKey = 'ltp_user';
    const oldUser = await AsyncStorage.getItem(oldUserKey);
    
    if (oldUser) {
      const user = JSON.parse(oldUser);
      // Check if users array already exists
      const existingUsers = await getAllUsers();
      
      // Only migrate if user doesn't already exist
      const userExists = existingUsers.some(
        u => u.email === user.email?.toLowerCase()
      );
      
      if (!userExists && user.email) {
        // Add old user to new format with student role
        const migratedUser = {
          id: uuidv4(),
          fullName: user.fullName || user.name || 'Student',
          email: user.email.toLowerCase(),
          phone: user.phone || '',
          password: user.password || '',
          role: 'student', // Default old users to student
        };
        
        existingUsers.push(migratedUser);
        await saveAllUsers(existingUsers);
        
        // Set as current user if logged in
        const isLoggedIn = await AsyncStorage.getItem(LOGGED_IN_KEY);
        if (isLoggedIn === 'true') {
          await setCurrentUserId(migratedUser.id);
        }
        
        // Remove old user key (optional - can keep for safety)
        // await AsyncStorage.removeItem(oldUserKey);
        
        console.log('Migrated old user format to new multi-user format');
      }
    }
  } catch (error) {
    console.warn('Migration error (non-critical):', error);
    // Don't throw - migration is optional
  }
}

// Auto-migrate on module load (only once)
let migrationDone = false;
if (!migrationDone) {
  migrationDone = true;
  migrateOldUserFormat().catch(() => {
    // Silent fail - migration is optional
  });
}
