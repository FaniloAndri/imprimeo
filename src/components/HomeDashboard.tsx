import { motion } from 'motion/react';
import { Truck, FileText, FileSignature, Wallet, Settings, LogOut } from 'lucide-react';
import { ViewState } from '../types';
import Logo from './Logo';
import { useState, useEffect } from 'react';

interface HomeDashboardProps {
  user: any;
  onSelect: (view: ViewState) => void;
  onLogout: () => void;
}

export default function HomeDashboard({ user, onSelect, onLogout }: HomeDashboardProps) {
  const [stats, setStats] = useState({ livraisons: 0, facturations: 0, devis: 0 });

  useEffect(() => {
    // Fetch Facturations and Livraisons stats
    fetch('/api/factures')
      .then(r => r.json())
      .then(data => {
        if (data.success && data.invoices) {
          const invoices = data.invoices;
          const noDriver = invoices.filter((inv: any) => !inv.deliveryPerson && inv.status !== 'annulé').length;
          const unpaidTotal = invoices.filter((inv: any) => inv.status === 'impayé').reduce((acc: number, inv: any) => acc + (inv.total || 0), 0);
          setStats(s => ({ ...s, livraisons: noDriver, facturations: unpaidTotal }));
        }
      })
      .catch(err => console.error('Erreur chargement stats factures:', err));

    // Fetch Devis stats
    fetch('/api/quotes')
      .then(r => r.json())
      .then(data => {
        if (data.success && data.quotes) {
          const toValidate = data.quotes.filter((q: any) => q.status === 'en attente').length;
          setStats(s => ({ ...s, devis: toValidate }));
        }
      })
      .catch(err => console.error('Erreur chargement stats devis:', err));
  }, []);

  const options = [
    {
      id: 'livraisons' as ViewState,
      title: 'Livraisons',
      description: 'Suivi en temps réel de vos expéditions et logistique client.',
      icon: Truck,
      color: 'bg-blue-500',
      lightColor: 'bg-blue-50',
      textColor: 'text-blue-600',
      badge: `${stats.livraisons} NON LIVRÉ${stats.livraisons > 1 ? 'S' : ''}`,
    },
    {
      id: 'facturations' as ViewState,
      title: 'Facturations',
      description: 'Gestion des factures, paiements reçus et relances.',
      icon: FileText,
      color: 'bg-emerald-500',
      lightColor: 'bg-emerald-50',
      textColor: 'text-emerald-600',
      badge: `${stats.facturations.toLocaleString('fr-FR')} Ar impayé`,
    },
    {
      id: 'devis' as ViewState,
      title: 'Devis',
      description: 'Création de propositions commerciales et estimations.',
      icon: FileSignature,
      color: 'bg-indigo-500',
      lightColor: 'bg-indigo-50',
      textColor: 'text-indigo-600',
      badge: `${stats.devis} À VALIDER`,
    },
    {
      id: 'depenses' as ViewState,
      title: 'Dépenses',
      description: 'Analyse des coûts, notes de frais et flux de trésorerie.',
      icon: Wallet,
      color: 'bg-rose-500',
      lightColor: 'bg-rose-50',
      textColor: 'text-rose-600',
    },
  ].filter(opt => {
    if (opt.id === 'depenses') {
      return user?.role === 'admin' || user?.permissions?.can_access_depenses;
    }
    return true;
  });

  return (
    <div className="min-h-screen flex flex-col p-6 md:p-10 bg-slate-50">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 mb-12 md:mb-16">
        <Logo className="scale-75 origin-left" />
        
        <div className="flex flex-wrap items-center gap-3 self-end sm:self-auto w-full sm:w-auto justify-end">
          <div className="flex items-center gap-3 mr-2 bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm">
             <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-sm font-bold text-slate-600 uppercase">
               {user?.username?.substring(0, 2) || 'U'}
             </div>
             <span className="text-sm font-medium text-slate-900">{user?.username}</span>
          </div>

          <button 
            onClick={() => onSelect('parametres')} 
            className="flex-1 sm:flex-none justify-center px-4 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition-colors flex items-center gap-2 text-sm font-medium shadow-sm"
          >
            <Settings size={18} /> <span>Paramètres</span>
          </button>
          <button 
            onClick={onLogout} 
            className="flex-1 sm:flex-none justify-center px-4 py-2.5 bg-white border border-slate-200 text-rose-600 rounded-xl hover:bg-rose-50 transition-colors flex items-center gap-2 text-sm font-medium shadow-sm"
          >
            <LogOut size={18} /> <span>Déconnexion</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="max-w-5xl w-full flex flex-col">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <h1 className="text-4xl md:text-5xl font-display font-bold text-slate-900 mb-4 tracking-tight uppercase break-words px-4">
              Bienvenue, {user?.username}
            </h1>
            <p className="text-sm md:text-lg text-slate-500 max-w-2xl mx-auto font-medium tracking-wide">
              SÉLECTIONNEZ UN MODULE POUR ACCÉDER À VOTRE TABLEAU DE BORD
            </p>
          </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-h-[580px]">
          {options.map((option, index) => (
            <motion.button
              key={option.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              onClick={() => onSelect(option.id)}
              className="bg-white border border-slate-100 rounded-[2.5rem] p-10 flex flex-col justify-between shadow-sm cursor-pointer hover:-translate-y-1 hover:border-blue-500 transition-all text-left min-h-[280px]"
            >
              <div className="flex justify-between items-start w-full">
                <div className={`p-4 ${option.lightColor} ${option.textColor} rounded-2xl`}>
                  <option.icon strokeWidth={2} size={32} />
                </div>
                {option.badge && (
                  <span className={`text-xs font-bold ${option.textColor} ${option.lightColor} px-3 py-1 rounded-full uppercase`}>
                    {option.badge}
                  </span>
                )}
              </div>
              <div>
                <h2 className="text-4xl font-light text-slate-900 mb-2">
                  {option.title}
                </h2>
                <p className="text-slate-500 text-sm leading-relaxed max-w-[240px]">
                  {option.description}
                </p>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
      </div>
    </div>
  );
}
