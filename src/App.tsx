import { useState } from 'react';
import { ViewState } from './types';
import LoginView from './components/LoginView';
import RegisterView from './components/RegisterView';
import HomeDashboard from './components/HomeDashboard';
import DashboardLayout from './components/DashboardLayout';
import LivraisonsView from './components/views/LivraisonsView';
import FacturationsView from './components/views/FacturationsView';
import DevisView from './components/views/DevisView';
import DepensesView from './components/views/DepensesView';
import ParametresView from './components/views/ParametresView';

export default function App() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [showRegister, setShowRegister] = useState(false);
  const [currentView, setCurrentView] = useState<ViewState>('home');

  if (!currentUser) {
    if (showRegister) {
      return (
        <RegisterView 
          onBack={() => setShowRegister(false)}
          onRegisterSuccess={(username) => {
            setShowRegister(false);
            setCurrentUser({ username, role: 'user' });
          }}
        />
      );
    }
    return <LoginView onLogin={(user) => setCurrentUser(user)} onNavigateRegister={() => setShowRegister(true)} />;
  }

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentView('home');
  };

  if (currentView === 'home') {
    return <HomeDashboard user={currentUser} onSelect={setCurrentView} onLogout={handleLogout} />;
  }

  return (
    <DashboardLayout user={currentUser} view={currentView} setView={setCurrentView} onLogout={handleLogout}>
      {currentView === 'livraisons' && <LivraisonsView currentUser={currentUser} />}
      {currentView === 'facturations' && <FacturationsView currentUser={currentUser} />}
      {currentView === 'devis' && <DevisView setView={setCurrentView} />}
      {currentView === 'depenses' && <DepensesView />}
      {currentView === 'parametres' && <ParametresView user={currentUser} />}
    </DashboardLayout>
  );
}
