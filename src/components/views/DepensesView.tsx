import React, { useState, useEffect, useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Plus, Trash2, Calendar, FileText, Hash, Banknote, Eye, EyeOff, X, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function DepensesView() {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [depenses, setDepenses] = useState<any[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`;
  });

  const [showRecettes, setShowRecettes] = useState(true);
  const [showDepensesLine, setShowDepensesLine] = useState(true);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);
  const [motif, setMotif] = useState('');
  const [valeur, setValeur] = useState('');
  const [nombre, setNombre] = useState('1');

  // Modal confirm suppression
  const [itemToDelete, setItemToDelete] = useState<number | null>(null);

  // Notifications
  const [notification, setNotification] = useState<{ message: string, type: 'success' | 'error' } | null>(null);

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const fetchData = async () => {
    try {
      const [invRes, depRes] = await Promise.all([
        fetch('/api/factures').then(r => r.json()),
        fetch('/api/depenses').then(r => r.json())
      ]);
      if (invRes.success) setInvoices(invRes.invoices);
      if (depRes.success) setDepenses(depRes.depenses);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddDepense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!motif || !valeur) return;
    try {
      await fetch('/api/depenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: newDate, motif, valeur: parseFloat(valeur), nombre: parseInt(nombre) || 1 })
      });
      setShowAddForm(false);
      setMotif('');
      setValeur('');
      setNombre('1');
      showNotification('Dépense ajoutée avec succès !');
      fetchData();
    } catch (err) {
      console.error(err);
      showNotification('Erreur lors de l\'ajout', 'error');
    }
  };

  const handleDeleteDepense = async () => {
    if (itemToDelete === null) return;
    try {
      await fetch(`/api/depenses/${itemToDelete}`, { method: 'DELETE' });
      setItemToDelete(null);
      showNotification('Dépense supprimée avec succès !');
      fetchData();
    } catch (err) {
      console.error(err);
      showNotification('Erreur lors de la suppression', 'error');
    }
  };

  const currentMonthData = useMemo(() => {
    const year = parseInt(selectedMonth.split('-')[0]);
    const month = parseInt(selectedMonth.split('-')[1]);
    const daysInMonth = new Date(year, month, 0).getDate();
    
    const chartMap = new Map();
    for (let i = 1; i <= daysInMonth; i++) {
      chartMap.set(i.toString().padStart(2, '0'), { jour: `${i}`, Recettes: 0, Dépenses: 0 });
    }

    let monthRecettes = 0;
    let monthDepenses = 0;

    invoices.forEach(inv => {
      const invoiceDate = inv.deliveryDate || inv.date;
      if (inv.status === 'payé' && invoiceDate && invoiceDate.startsWith(selectedMonth)) {
        const day = invoiceDate.split('-')[2];
        if (chartMap.has(day)) {
          chartMap.get(day).Recettes += inv.total || 0;
        }
        monthRecettes += inv.total || 0;
      }
    });

    const monthDepensesList = depenses.filter(d => d.date && d.date.startsWith(selectedMonth)).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    monthDepensesList.forEach(d => {
      const day = d.date.split('-')[2];
      const totalDepense = (d.valeur || 0) * (d.nombre || 1);
      if (chartMap.has(day)) {
        chartMap.get(day).Dépenses += totalDepense;
      }
      monthDepenses += totalDepense;
    });

    return {
      chartData: Array.from(chartMap.values()),
      depensesList: monthDepensesList,
      totalRecettes: monthRecettes,
      totalDepenses: monthDepenses,
      solde: monthRecettes - monthDepenses
    };
  }, [invoices, depenses, selectedMonth]);

  return (
    <div className="p-8 max-w-7xl mx-auto pb-32 relative">
      
      {/* Notifications */}
      <AnimatePresence>
        {notification && (
          <motion.div 
            initial={{ opacity: 0, y: -20, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -20, x: '-50%' }}
            className={`fixed top-6 left-1/2 z-50 flex items-center gap-2 px-6 py-3 rounded-xl shadow-lg border ${notification.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`}
          >
            {notification.type === 'success' ? <CheckCircle size={20} /> : <X size={20} />}
            <span className="font-medium">{notification.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900 tracking-tight">Dépenses & Recettes</h1>
          <p className="text-slate-500 mt-1">Gérez et analysez vos flux financiers</p>
        </div>
        <div className="flex items-center gap-4">
          <input 
            type="month" 
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-700 font-medium"
          />
          <button 
            onClick={() => setShowAddForm(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-medium rounded-xl transition-colors shadow-sm shadow-rose-200"
          >
            <Plus size={18} />
            <span className="hidden sm:inline">Ajouter Dépense</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5">
            <Banknote size={64} />
          </div>
          <p className="text-emerald-600 font-semibold mb-1 text-sm uppercase tracking-wider">Recettes (Mois)</p>
          <h2 className="text-3xl font-bold text-slate-900">{currentMonthData.totalRecettes.toLocaleString('fr-FR')} Ar</h2>
        </div>
        
        <div className="bg-white p-6 rounded-2xl border border-rose-100 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5">
            <Banknote size={64} />
          </div>
          <p className="text-rose-600 font-semibold mb-1 text-sm uppercase tracking-wider">Dépenses (Mois)</p>
          <h2 className="text-3xl font-bold text-slate-900">{currentMonthData.totalDepenses.toLocaleString('fr-FR')} Ar</h2>
        </div>

        <div className={`bg-white p-6 rounded-2xl border ${currentMonthData.solde >= 0 ? 'border-emerald-100' : 'border-rose-100'} shadow-sm relative overflow-hidden`}>
           <div className="absolute top-0 right-0 p-4 opacity-5">
            <Banknote size={64} />
          </div>
          <p className={`font-semibold mb-1 text-sm uppercase tracking-wider ${currentMonthData.solde >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>Solde (Bénéfice)</p>
          <h2 className="text-3xl font-bold text-slate-900">{currentMonthData.solde.toLocaleString('fr-FR')} Ar</h2>
        </div>
      </div>

      {/* Graphique */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm mb-8">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-slate-900">Évolution du mois</h3>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setShowRecettes(!showRecettes)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${showRecettes ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-50 text-slate-400'}`}
            >
              {showRecettes ? <Eye size={14} /> : <EyeOff size={14} />} Recettes
            </button>
            <button 
              onClick={() => setShowDepensesLine(!showDepensesLine)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${showDepensesLine ? 'bg-rose-50 text-rose-700' : 'bg-slate-50 text-slate-400'}`}
            >
              {showDepensesLine ? <Eye size={14} /> : <EyeOff size={14} />} Dépenses
            </button>
          </div>
        </div>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={currentMonthData.chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRecettes" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorDepenses" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="jour" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} width={80} tickFormatter={(val) => `${(val / 1000)}k`} />
              <Tooltip 
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)' }}
                formatter={(value: number) => [`${value.toLocaleString('fr-FR')} Ar`, '']}
              />
              {showRecettes && (
                <Area type="monotone" dataKey="Recettes" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorRecettes)" />
              )}
              {showDepensesLine && (
                <Area type="monotone" dataKey="Dépenses" stroke="#f43f5e" strokeWidth={3} fillOpacity={1} fill="url(#colorDepenses)" />
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Tableau des Dépenses */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50">
          <h3 className="font-bold text-slate-800">Liste des dépenses ({selectedMonth})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-white border-b border-slate-100">
                <th className="p-4 font-semibold text-slate-500 w-32">Date</th>
                <th className="p-4 font-semibold text-slate-500">Motif</th>
                <th className="p-4 font-semibold text-slate-500 w-32 text-right">Valeur U.</th>
                <th className="p-4 font-semibold text-slate-500 w-24 text-center">Qté</th>
                <th className="p-4 font-semibold text-slate-500 w-32 text-right">Total</th>
                <th className="p-4 font-semibold text-slate-500 w-16 text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {currentMonthData.depensesList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">Aucune dépense enregistrée pour ce mois.</td>
                </tr>
              ) : (
                currentMonthData.depensesList.map((depense) => (
                  <tr key={depense.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 text-slate-600">{depense.date}</td>
                    <td className="p-4 font-medium text-slate-800">{depense.motif}</td>
                    <td className="p-4 text-slate-600 text-right">{depense.valeur?.toLocaleString('fr-FR')} Ar</td>
                    <td className="p-4 text-slate-600 text-center">{depense.nombre || 1}</td>
                    <td className="p-4 font-bold text-slate-800 text-right">{((depense.valeur || 0) * (depense.nombre || 1)).toLocaleString('fr-FR')} Ar</td>
                    <td className="p-4 text-center">
                      <button onClick={() => setItemToDelete(depense.id)} className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors">
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Ajout Dépense */}
      <AnimatePresence>
        {showAddForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setShowAddForm(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden"
            >
              <div className="flex items-center justify-between p-6 border-b border-slate-100">
                <h3 className="text-xl font-bold text-slate-900">Nouvelle Dépense</h3>
                <button onClick={() => setShowAddForm(false)} className="text-slate-400 hover:text-slate-600">
                  <X size={24} />
                </button>
              </div>
              <form onSubmit={handleAddDepense} className="p-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Date <span className="text-rose-500">*</span></label>
                    <div className="relative">
                      <Calendar size={16} className="absolute left-3 top-3 text-slate-400" />
                      <input type="date" required value={newDate} onChange={e => setNewDate(e.target.value)} className="w-full pl-9 pr-4 py-2 border rounded-xl focus:ring-2 focus:ring-rose-500 outline-none text-sm" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Motif <span className="text-rose-500">*</span></label>
                    <div className="relative">
                      <FileText size={16} className="absolute left-3 top-3 text-slate-400" />
                      <input type="text" required placeholder="Ex: Achats fournitures" value={motif} onChange={e => setMotif(e.target.value)} className="w-full pl-9 pr-4 py-2 border rounded-xl focus:ring-2 focus:ring-rose-500 outline-none text-sm" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Valeur Unitaire (Ar) <span className="text-rose-500">*</span></label>
                    <div className="relative">
                      <Banknote size={16} className="absolute left-3 top-3 text-slate-400" />
                      <input type="number" required min="0" placeholder="0" value={valeur} onChange={e => setValeur(e.target.value)} className="w-full pl-9 pr-4 py-2 border rounded-xl focus:ring-2 focus:ring-rose-500 outline-none text-sm" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Nombre/Quantité <span className="text-rose-500">*</span></label>
                    <div className="relative">
                      <Hash size={16} className="absolute left-3 top-3 text-slate-400" />
                      <input type="number" required min="1" placeholder="1" value={nombre} onChange={e => setNombre(e.target.value)} className="w-full pl-9 pr-4 py-2 border rounded-xl focus:ring-2 focus:ring-rose-500 outline-none text-sm" />
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-3 mt-8">
                  <button type="button" onClick={() => setShowAddForm(false)} className="px-5 py-2.5 text-slate-600 hover:bg-slate-50 rounded-xl font-medium transition-colors">Annuler</button>
                  <button type="submit" className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-medium transition-colors shadow-sm">Enregistrer</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal Confirmation Supression */}
      <AnimatePresence>
        {itemToDelete !== null && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setItemToDelete(null)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-sm bg-white rounded-2xl shadow-xl p-6 text-center"
            >
              <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trash2 size={32} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Confirmer la suppression</h3>
              <p className="text-slate-500 mb-6">Voulez-vous vraiment supprimer cet élément ? Cette action est irréversible.</p>
              <div className="flex justify-center gap-3">
                <button onClick={() => setItemToDelete(null)} className="px-5 py-2.5 text-slate-600 hover:bg-slate-50 rounded-xl font-medium transition-colors">Annuler</button>
                <button onClick={handleDeleteDepense} className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-medium transition-colors shadow-sm">Supprimer</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
