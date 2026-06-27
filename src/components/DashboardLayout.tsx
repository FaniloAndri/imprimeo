import React from 'react';
import { ViewState } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Home, Truck, FileText, FileSignature, Wallet, Menu, X, LogOut, Settings } from 'lucide-react';
import Logo from './Logo';

interface DashboardLayoutProps {
  user: any;
  view: ViewState;
  setView: (view: ViewState) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export default function DashboardLayout({ user, view, setView, onLogout, children }: DashboardLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const menuItems = [
    { id: 'livraisons', label: 'Livraisons', icon: Truck },
    { id: 'facturations', label: 'Facturations', icon: FileText },
    { id: 'devis', label: 'Devis', icon: FileSignature },
    { id: 'depenses', label: 'Dépenses', icon: Wallet },
  ].filter(opt => {
    if (opt.id === 'depenses') {
      return user?.role === 'admin' || user?.permissions?.can_access_depenses;
    }
    return true;
  });

  const handleNavClick = (newView: ViewState) => {
    setView(newView);
    setMobileMenuOpen(false);
  };

  const currentItem = menuItems.find(item => item.id === view);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-slate-200 fixed h-full z-20">
        <div className="h-24 px-8 flex items-center border-b border-slate-100">
          <Logo className="scale-75 origin-left" />
        </div>
        
        <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
          <button
            onClick={() => handleNavClick('home')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-colors ${
              view === 'home' ? 'bg-blue-50 text-blue-700 font-medium' : 'hover:bg-slate-50 text-slate-600'
            }`}
          >
            <Home size={20} className={view === 'home' ? 'text-blue-600' : 'text-slate-400'} />
            <span>Accueil</span>
          </button>
          
          <div className="pt-4 pb-2">
            <p className="px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Modules</p>
          </div>

          {menuItems.map((item) => {
            const isActive = view === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id as ViewState)}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                  isActive 
                    ? 'bg-blue-50 text-blue-700 shadow-sm border border-blue-100/50' 
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <item.icon size={20} className={isActive ? 'text-blue-600' : 'text-slate-400'} />
                <span className="font-medium">{item.label}</span>
              </button>
            );
          })}
        </nav>
        
        <div className="p-4 border-t border-slate-100 flex flex-col gap-2">
          <button
            onClick={() => handleNavClick('parametres')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-colors ${
              view === 'parametres' ? 'bg-slate-100 text-slate-900 font-medium' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Settings size={20} className={view === 'parametres' ? 'text-slate-900' : 'text-slate-400'} />
            <span className="font-medium">Paramètres</span>
          </button>
          
          <div className="flex items-center justify-between p-2 mt-2 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center border border-slate-200 text-slate-600 font-bold uppercase shadow-sm">
                {user?.username?.substring(0, 2) || 'U'}
              </div>
              <div className="flex flex-col">
                <p className="text-sm font-semibold text-slate-900 leading-tight">{user?.username}</p>
                <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider capitalize">{user?.role}</p>
              </div>
            </div>
            <button 
              onClick={onLogout}
              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
              title="Se déconnecter"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 bg-white border-b border-slate-200 z-30 flex items-center justify-between px-4">
        <Logo className="scale-50 origin-left" />
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 text-slate-600">
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed inset-0 top-16 bg-white z-20 p-4 md:hidden"
          >
            <nav className="space-y-2">
              <button
                onClick={() => handleNavClick('home')}
                className="w-full flex items-center space-x-3 px-4 py-4 rounded-xl hover:bg-slate-50 transition-colors text-slate-700"
              >
                <Home size={20} className="text-slate-500" />
                <span className="font-medium">Accueil</span>
              </button>
              
              <div className="pt-4 pb-2 border-t border-slate-100">
                <p className="px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Modules</p>
              </div>

              {menuItems.map((item) => {
                const isActive = view === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id as ViewState)}
                    className={`w-full flex items-center space-x-3 px-4 py-4 rounded-xl transition-all ${
                      isActive 
                        ? 'bg-blue-50 text-blue-700' 
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <item.icon size={20} className={isActive ? 'text-blue-600' : 'text-slate-500'} />
                    <span className="font-medium">{item.label}</span>
                  </button>
                );
              })}

              <div className="pt-4 mt-2 border-t border-slate-100 flex flex-col gap-2">
                <div className="flex items-center space-x-3 px-4 py-2 mb-2 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center border border-slate-200 text-slate-600 font-bold uppercase shadow-sm">
                    {user?.username?.substring(0, 2) || 'U'}
                  </div>
                  <div className="flex flex-col">
                    <p className="text-sm font-semibold text-slate-900 leading-tight">{user?.username}</p>
                    <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider capitalize">{user?.role}</p>
                  </div>
                </div>
                
                <button
                  onClick={() => handleNavClick('parametres')}
                  className={`w-full flex items-center space-x-3 px-4 py-4 rounded-xl transition-all ${
                    view === 'parametres' ? 'bg-slate-100 text-slate-900 font-medium' : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <Settings size={20} className={view === 'parametres' ? 'text-slate-900' : 'text-slate-500'} />
                  <span className="font-medium">Paramètres</span>
                </button>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full flex items-center space-x-3 px-4 py-4 rounded-xl hover:bg-rose-50 text-rose-600 transition-colors"
                >
                  <LogOut size={20} className="text-rose-500" />
                  <span className="font-medium">Déconnexion</span>
                </button>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <main className="flex-1 md:ml-64 pt-16 md:pt-0 min-h-screen flex flex-col">
        {/* Desktop Top Bar */}
        <header className="hidden md:flex h-20 items-center justify-between px-8 bg-slate-50">
          <h2 className="text-2xl font-display font-semibold text-slate-900">
            {currentItem?.label || 'Tableau de bord'}
          </h2>
          <div className="flex items-center space-x-4">
            {/* Add global actions here if needed */}
          </div>
        </header>
        
        {/* Mobile Page Title */}
        <div className="md:hidden px-4 py-6">
          <h2 className="text-2xl font-display font-semibold text-slate-900">
            {currentItem?.label || 'Tableau de bord'}
          </h2>
        </div>

        <div className="flex-1 px-4 md:px-8 pb-8">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            {children}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
