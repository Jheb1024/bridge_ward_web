import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import MainLayout from './components/layout/MainLayout';
import AuthScreen from './components/auth/AuthScreen';

function AppContent() {
  const { user, authLoading } = useAuth();

  if (authLoading) {
    return <div className="page-animate" style={{ padding: '2rem', display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>Cargando aplicación...</div>;
  }

  if (!user) {
    return <AuthScreen />;
  }

  return <MainLayout />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </AuthProvider>
  );
}
