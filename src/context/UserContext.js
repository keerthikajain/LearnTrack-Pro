// Context to provide current user information throughout the app
import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChange } from '../utils/firebaseAuth';

const UserContext = createContext(null);

export function UserProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChange((user) => {
      setCurrentUser(user);
    });

    return () => unsubscribe();
  }, []);

  return (
    <UserContext.Provider value={currentUser}>
      {children}
    </UserContext.Provider>
  );
}

export function useCurrentUser() {
  return useContext(UserContext);
}

// Export the context itself for direct usage
export { UserContext };
