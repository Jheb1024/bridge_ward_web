import React, { createContext, useContext, useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../firebase';

const AuthContext = createContext();

export const AUTHORIZED_EMAILS = [
  'hectorcharles123@gmail.com',
  'jhebreak@gmail.com',
  'juancardenas2000@hotmail.com'
];

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  const isAuthorized = user && AUTHORIZED_EMAILS.includes(user.email);

  return (
    <AuthContext.Provider value={{ user, authLoading, isAuthorized }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
