// Utility to trigger auth state re-check from anywhere in the app
let authCheckCallback = null;

export const setAuthCheckCallback = (callback) => {
  if (typeof callback === 'function' || callback === null) {
    authCheckCallback = callback;
  }
};

export const triggerAuthCheck = () => {
  if (authCheckCallback && typeof authCheckCallback === 'function') {
    try {
      authCheckCallback();
    } catch (error) {
      console.warn('Error triggering auth check:', error);
    }
  }
};

