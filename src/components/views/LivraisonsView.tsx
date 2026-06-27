import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Truck, Calendar, Save, AlertCircle, Clock, Settings, Search, X, Plus, BarChart } from 'lucide-react';
import { BarChart as RechartsBarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';

interface Invoice {
  id: string;
  company: string;
  deliveryDate: string;
  clientName: string;
  clientPhone: string;
  deliveryLocation: string;
  total: number;
  status: string;
  paymentMethod: string;
  deliveryPerson: string;
}

interface DeliveryPerson {
  id: string;
  name: string;
}

interface LivraisonsViewProps {
  currentUser?: { username: string, role: string };
}

export default function LivraisonsView({ currentUser }: LivraisonsViewProps) {
  const isAdmin = currentUser?.role === 'admin';
  const perms = (currentUser as any)?.permissions || {};
  const canModify = isAdmin || perms.can_modify_livraison;
  const canAddDriver = isAdmin || perms.can_add_livreur;
  const canViewStats = isAdmin || perms.can_view_stats_livreur;

  const todayISO = new Date().toISOString().split('T')[0];
  const currentMonthISO = todayISO.substring(0, 7);
  
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [deliveryPersons, setDeliveryPersons] = useState<DeliveryPerson[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  
  // Filters
  const [selectedDriverFilter, setSelectedDriverFilter] = useState<string>('ALL');
  const [clientSearch, setClientSearch] = useState('');
  const [quickFilter, setQuickFilter] = useState<'NONE' | 'UNPAID_ALL' | 'UNASSIGNED_ALL'>('NONE');

  // Admin Driver Modal
  const [showDriverModal, setShowDriverModal] = useState(false);
  const [newDriverName, setNewDriverName] = useState('');
  const [driverError, setDriverError] = useState('');
  const [selectedDelivery, setSelectedDelivery] = useState<Invoice | null>(null);
  
  // Admin Stats Modal
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [statsMonth, setStatsMonth] = useState(currentMonthISO);
  const [statsDriver, setStatsDriver] = useState('');

  // Report Modal
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [reportInvoiceId, setReportInvoiceId] = useState<string | null>(null);
  const [newDeliveryDate, setNewDeliveryDate] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [invRes, dpRes] = await Promise.all([
        fetch('/api/factures'),
        fetch('/api/delivery-persons')
      ]);
      const invData = await invRes.json();
      const dpData = await dpRes.json();
      
      if (invData.success && invData.invoices) setInvoices(invData.invoices);
      if (dpData.success && dpData.persons) setDeliveryPersons(dpData.persons);
    } catch (err) {
      console.error('Erreur fetch data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddDriver = async () => {
    if (!newDriverName.trim()) return;
    setDriverError('');
    try {
      const res = await fetch('/api/delivery-persons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newDriverName.trim() })
      });
      const data = await res.json();
      if (data.success) {
        setDeliveryPersons([...deliveryPersons, { id: data.id, name: data.name }]);
        setNewDriverName('');
        setShowDriverModal(false);
      } else {
        setDriverError(data.message);
      }
    } catch (err) {
      setDriverError('Erreur lors de l\'ajout');
    }
  };

  const [errorToast, setErrorToast] = useState('');

  const showAuthError = () => {
    setErrorToast("Vous n'avez pas accès à cette tache");
    setTimeout(() => setErrorToast(''), 3000);
  };

  const handleUpdate = async (id: string, field: keyof Invoice, value: string) => {
    if (!canModify) {
      showAuthError();
      return;
    }

    if (field === 'status' && value === 'reporté') {
      setReportInvoiceId(id);
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      setNewDeliveryDate(tomorrow.toISOString().split('T')[0]);
      setShowReportDialog(true);
      return;
    }
    
    const originalInvoices = [...invoices];
    setInvoices(invoices.map(inv => inv.id === id ? { ...inv, [field]: value } : inv));
    
    setSaving(id);
    try {
      const invoiceToUpdate = originalInvoices.find(inv => inv.id === id);
      if (!invoiceToUpdate) return;
      
      const payload = { ...invoiceToUpdate, [field]: value };
      const res = await fetch(`/api/factures/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!data.success) {
        setInvoices(originalInvoices);
        console.error('Failed to update:', data.message);
      }
    } catch (err) {
      console.error('Update error:', err);
      setInvoices(originalInvoices);
    } finally {
      setSaving(null);
    }
  };

  const confirmReport = async () => {
    if (!reportInvoiceId || !newDeliveryDate) return;
    if (newDeliveryDate <= todayISO) {
      alert("La date de report doit être ultérieure à aujourd'hui.");
      return;
    }

    const originalInvoices = [...invoices];
    setInvoices(invoices.map(inv => inv.id === reportInvoiceId ? { ...inv, status: 'reporté', deliveryDate: newDeliveryDate } : inv));
    
    setSaving(reportInvoiceId);
    setShowReportDialog(false);

    try {
      const invoiceToUpdate = originalInvoices.find(inv => inv.id === reportInvoiceId);
      if (!invoiceToUpdate) return;
      
      const payload = { ...invoiceToUpdate, status: 'reporté', deliveryDate: newDeliveryDate };
      const res = await fetch(`/api/factures/${reportInvoiceId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!data.success) {
        setInvoices(originalInvoices);
        console.error('Failed to update:', data.message);
      } else {
        fetchData(); // Sync up
      }
    } catch (err) {
      console.error('Update error:', err);
      setInvoices(originalInvoices);
    } finally {
      setSaving(null);
      setReportInvoiceId(null);
    }
  };

  // Global calculations (excluding cancelled deliveries)
  const allActiveInvoices = invoices.filter(inv => inv.status !== 'annulé');
  const globalUnpaidCount = allActiveInvoices.filter(inv => inv.status === 'impayé').length;
  const globalUnassignedCount = allActiveInvoices.filter(inv => !inv.deliveryPerson).length;

  // Filtering for table
  const filteredInvoices = invoices.filter(inv => {
    if (quickFilter === 'UNPAID_ALL') return inv.status === 'impayé' && inv.status !== 'annulé';
    if (quickFilter === 'UNASSIGNED_ALL') return !inv.deliveryPerson && inv.status !== 'annulé';
    
    const isSameDate = inv.deliveryDate === selectedDate;
    const isMatchingDriver = selectedDriverFilter === 'ALL' || inv.deliveryPerson === selectedDriverFilter;
    const isMatchingClient = !clientSearch || (inv.clientName && inv.clientName.toLowerCase().includes(clientSearch.toLowerCase()));
    return isSameDate && isMatchingDriver && isMatchingClient;
  });

  // Selected driver daily stats
  const driverDailyInvoices = allActiveInvoices.filter(inv => inv.deliveryDate === selectedDate && inv.deliveryPerson === selectedDriverFilter);
  const driverTotalVersement = driverDailyInvoices
    .filter(inv => inv.paymentMethod === 'espèces')
    .reduce((acc, inv) => acc + (inv.total || 0), 0);
  const driverPaidCount = driverDailyInvoices.filter(inv => inv.status === 'payé').length;
  const driverUnpaidCount = driverDailyInvoices.filter(inv => inv.status === 'impayé').length;

  // Admin Stats specific driver + month calculation
  const statsInvoices = allActiveInvoices.filter(inv => 
    inv.deliveryDate?.startsWith(statsMonth) && 
    inv.deliveryPerson === statsDriver
  );
  const statsGdeco = statsInvoices.filter(inv => inv.company === 'G-DECO').length;
  const statsImprimeo = statsInvoices.filter(inv => inv.company === 'IMPRIMEO').length;

  const threeMonthsStats = [];
  if (statsDriver && statsMonth) {
    const [year, month] = statsMonth.split('-').map(Number);
    for (let i = 2; i >= 0; i--) {
      const d = new Date(year, month - 1 - i, 1);
      const mStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const mName = d.toLocaleDateString('fr-FR', { month: 'short' });
      
      const mInvoices = allActiveInvoices.filter(inv => inv.deliveryDate?.startsWith(mStr) && inv.deliveryPerson === statsDriver);
      threeMonthsStats.push({
        name: mName,
        'G-DECO': mInvoices.filter(inv => inv.company === 'G-DECO').length,
        'IMPRIMEO': mInvoices.filter(inv => inv.company === 'IMPRIMEO').length,
      });
    }
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="p-4 md:p-8 pb-32"
    >
      {/* Notifications */}
      <AnimatePresence>
        {errorToast && (
          <motion.div 
            initial={{ opacity: 0, y: -20, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -20, x: '-50%' }}
            className="fixed top-6 left-1/2 z-50 flex items-center gap-2 px-6 py-3 rounded-xl shadow-lg border bg-rose-50 border-rose-200 text-rose-700"
          >
            <AlertCircle size={20} />
            <span className="font-medium">{errorToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-display font-bold text-slate-900 tracking-tight uppercase">
            Livraisons
          </h2>
          <div className="flex items-center gap-2 mt-1">
            <Truck size={16} className="text-slate-400 shrink-0" />
            <p className="text-sm md:text-base text-slate-500 font-medium">
              Gestion et suivi des livraisons
            </p>
          </div>
        </div>
        
        <div className="bg-white p-2 rounded-xl shadow-sm border border-slate-200 flex items-center gap-3">
          <Calendar size={20} className="text-slate-400 ml-2" />
          <input 
            type="date" 
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              setQuickFilter('NONE');
            }}
            className="border-none focus:ring-0 text-slate-700 font-medium cursor-pointer"
          />
        </div>
      </div>

      {/* Global Stats Section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
        <button 
          onClick={() => setQuickFilter(quickFilter === 'UNPAID_ALL' ? 'NONE' : 'UNPAID_ALL')}
          className={`text-left rounded-2xl p-6 border shadow-sm transition-all flex items-center gap-4 ${quickFilter === 'UNPAID_ALL' ? 'bg-rose-50 border-rose-200 ring-2 ring-rose-500/20' : 'bg-white border-slate-200 hover:border-rose-200 hover:shadow-md'}`}
        >
          <div className={`w-14 h-14 rounded-xl flex items-center justify-center shrink-0 ${quickFilter === 'UNPAID_ALL' ? 'bg-rose-100 text-rose-600' : 'bg-rose-50 text-rose-500'}`}>
            <AlertCircle size={28} />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Colis impayés (Global)</p>
            <p className="text-3xl font-bold text-slate-900">{globalUnpaidCount}</p>
          </div>
        </button>

        <button 
          onClick={() => setQuickFilter(quickFilter === 'UNASSIGNED_ALL' ? 'NONE' : 'UNASSIGNED_ALL')}
          className={`text-left rounded-2xl p-6 border shadow-sm transition-all flex items-center gap-4 ${quickFilter === 'UNASSIGNED_ALL' ? 'bg-amber-50 border-amber-200 ring-2 ring-amber-500/20' : 'bg-white border-slate-200 hover:border-amber-200 hover:shadow-md'}`}
        >
          <div className={`w-14 h-14 rounded-xl flex items-center justify-center shrink-0 ${quickFilter === 'UNASSIGNED_ALL' ? 'bg-amber-100 text-amber-600' : 'bg-amber-50 text-amber-500'}`}>
            <Clock size={28} />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Colis non livré (Sans livreur)</p>
            <p className="text-3xl font-bold text-slate-900">{globalUnassignedCount}</p>
          </div>
        </button>
      </div>

      <div className="mb-6 flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Rechercher client..." 
              value={clientSearch}
              onChange={(e) => {
                setClientSearch(e.target.value);
                setQuickFilter('NONE');
              }}
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm"
            />
          </div>
          
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500 font-medium">Livreur:</span>
            <select
              value={selectedDriverFilter}
              onChange={(e) => {
                setSelectedDriverFilter(e.target.value);
                setQuickFilter('NONE');
              }}
              className="py-2 px-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm font-medium"
            >
              <option value="ALL">Tous</option>
              {deliveryPersons.map(dp => (
                <option key={dp.id} value={dp.name}>{dp.name}</option>
              ))}
            </select>
            {canAddDriver && (
              <button 
                onClick={() => setShowDriverModal(true)}
                className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                title="Gérer les livreurs"
              >
                <Settings size={20} />
              </button>
            )}
            {canViewStats && (
              <button 
                onClick={() => setShowStatsModal(true)}
                className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                title="Statistiques livreurs"
              >
                <BarChart size={20} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Driver Daily Stats Banner */}
      {selectedDriverFilter !== 'ALL' && quickFilter === 'NONE' && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="mb-6 bg-blue-50 border border-blue-100 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-2 text-blue-800 font-medium">
            <Truck size={18} />
            <span>Résumé pour <strong>{selectedDriverFilter}</strong> le {new Date(selectedDate).toLocaleDateString('fr-FR')}</span>
          </div>
          <div className="flex flex-wrap gap-4">
            <div className="bg-white px-4 py-2 rounded-xl shadow-sm border border-blue-100">
              <span className="text-xs font-bold text-slate-500 uppercase block">À verser (Espèces)</span>
              <span className="text-lg font-bold text-blue-700">{driverTotalVersement.toLocaleString()} Ar</span>
            </div>
            <div className="bg-white px-4 py-2 rounded-xl shadow-sm border border-green-100">
              <span className="text-xs font-bold text-slate-500 uppercase block">Payé</span>
              <span className="text-lg font-bold text-green-600">{driverPaidCount}</span>
            </div>
            <div className="bg-white px-4 py-2 rounded-xl shadow-sm border border-rose-100">
              <span className="text-xs font-bold text-slate-500 uppercase block">Impayés</span>
              <span className="text-lg font-bold text-rose-600">{driverUnpaidCount}</span>
            </div>
          </div>
        </motion.div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-bold text-slate-700 uppercase tracking-wider text-xs">Client</th>
                <th className="px-6 py-4 font-bold text-slate-700 uppercase tracking-wider text-xs">Société</th>
                <th className="px-6 py-4 font-bold text-slate-700 uppercase tracking-wider text-xs">Lieu</th>
                <th className="px-6 py-4 font-bold text-slate-700 uppercase tracking-wider text-xs">Total</th>
                <th className="px-6 py-4 font-bold text-slate-700 uppercase tracking-wider text-xs">Statut</th>
                <th className="px-6 py-4 font-bold text-slate-700 uppercase tracking-wider text-xs">Paiement</th>
                <th className="px-6 py-4 font-bold text-slate-700 uppercase tracking-wider text-xs">Livreur</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-slate-500">Chargement des données...</td>
                </tr>
              ) : filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-500 flex flex-col items-center">
                    <Truck size={48} className="text-slate-200 mb-4" />
                    <p>Aucune livraison trouvée avec ces critères.</p>
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => (
                  <tr 
                    key={inv.id} 
                    className={`transition-colors cursor-pointer ${inv.status === 'annulé' ? 'bg-slate-50 opacity-60' : 'hover:bg-slate-50'}`}
                    onClick={() => setSelectedDelivery(inv)}
                  >
                    <td className="px-6 py-4">
                      <div className={`font-semibold ${inv.status === 'annulé' ? 'line-through text-slate-500' : 'text-slate-900'}`}>{inv.clientName}</div>
                      <div className="text-xs text-slate-500">N° {String(inv.id).padStart(4, '0')}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-md text-xs font-bold ${inv.company === 'G-DECO' ? 'bg-slate-200 text-slate-800' : 'bg-blue-50 text-blue-700'}`}>
                        {inv.company}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-700">{inv.deliveryLocation || '-'}</td>
                    <td className="px-6 py-4 font-bold text-slate-900">{inv.total?.toLocaleString()} Ar</td>
                    <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                      <select 
                        value={inv.status || 'impayé'} 
                        onChange={(e) => handleUpdate(inv.id, 'status', e.target.value)}
                        className={`text-xs font-bold px-3 py-1.5 rounded-lg border-2 focus:outline-none 
                          ${inv.status === 'payé' ? 'bg-green-50 border-green-200 text-green-700' 
                          : inv.status === 'annulé' ? 'bg-slate-100 border-slate-300 text-slate-600'
                          : inv.status === 'reporté' ? 'bg-amber-50 border-amber-200 text-amber-700'
                          : 'bg-rose-50 border-rose-200 text-rose-700'}`}
                      >
                        <option value="impayé">Impayé</option>
                        <option value="payé">Payé</option>
                        <option value="reporté">Reporté</option>
                        {isAdmin && <option value="annulé">Annulé</option>}
                      </select>
                    </td>
                    <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                      <select 
                        value={inv.paymentMethod || ''} 
                        onChange={(e) => handleUpdate(inv.id, 'paymentMethod', e.target.value)}
                        className="text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500 text-slate-700"
                      >
                        <option value="">Sélectionner</option>
                        <option value="espèces">En espèces</option>
                        <option value="mobile_money">Mobile Money</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 relative" onClick={(e) => e.stopPropagation()}>
                      <select 
                        value={inv.deliveryPerson || ''} 
                        onChange={(e) => handleUpdate(inv.id, 'deliveryPerson', e.target.value)}
                        className="text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-blue-500 text-slate-700 w-full"
                      >
                        <option value="">Sélectionner</option>
                        {deliveryPersons.map(dp => (
                          <option key={dp.id} value={dp.name}>{dp.name}</option>
                        ))}
                      </select>
                      {saving === inv.id && (
                        <div className="absolute right-2 top-1/2 -translate-y-1/2">
                          <Save size={14} className="text-blue-500 animate-pulse" />
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      
      {/* Delivery Details Modal */}
      <AnimatePresence>
        {selectedDelivery && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 screen-only">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setSelectedDelivery(null)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100 z-10"
            >
              <div className="flex justify-between items-start mb-6">
                <h3 className="text-2xl font-bold text-slate-900">Détails de la Livraison</h3>
                <button 
                  onClick={() => setSelectedDelivery(null)}
                  className="p-2 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-500 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex flex-col border-b border-slate-100 pb-3">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Client</span>
                  <span className="text-slate-900 font-medium">{selectedDelivery.clientName || '-'}</span>
                </div>
                <div className="flex flex-col border-b border-slate-100 pb-3">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Numéro</span>
                  <span className="text-slate-900 font-medium">{selectedDelivery.clientPhone || '-'}</span>
                </div>
                <div className="flex flex-col border-b border-slate-100 pb-3">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Lieu de livraison</span>
                  <span className="text-slate-900 font-medium">{selectedDelivery.deliveryLocation || '-'}</span>
                </div>
                <div className="flex flex-col border-b border-slate-100 pb-3">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Date de livraison</span>
                  <span className="text-slate-900 font-medium">{selectedDelivery.deliveryDate ? new Date(selectedDelivery.deliveryDate).toLocaleDateString('fr-FR') : '-'}</span>
                </div>
                <div className="flex flex-col border-b border-slate-100 pb-3">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Société (Facture)</span>
                  <span className="text-slate-900 font-medium">{selectedDelivery.company || '-'}</span>
                </div>
                <div className="flex flex-col border-b border-slate-100 pb-3">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Statut</span>
                  <span className="text-slate-900 font-medium capitalize">{selectedDelivery.status || 'Impayé'}</span>
                </div>
                <div className="flex flex-col border-b border-slate-100 pb-3">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Livreur</span>
                  <span className="text-slate-900 font-medium">{selectedDelivery.deliveryPerson || 'Non assigné'}</span>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Report Confirmation Modal */}
      <AnimatePresence>
        {showReportDialog && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 screen-only">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => {
                setShowReportDialog(false);
                setReportInvoiceId(null);
              }}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl border border-slate-100 z-10"
            >
              <h3 className="text-2xl font-bold text-slate-900 mb-2">Reporter la livraison</h3>
              <p className="text-slate-500 mb-6">
                Voulez-vous vraiment reporter cette livraison à une date choisie ?
              </p>
              
              <div className="mb-6">
                <label className="block text-sm font-semibold text-slate-700 mb-2">Nouvelle date de livraison</label>
                <input
                  type="date"
                  value={newDeliveryDate}
                  onChange={(e) => setNewDeliveryDate(e.target.value)}
                  min={new Date(new Date().setDate(new Date().getDate() + 1)).toISOString().split('T')[0]}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div className="flex flex-col gap-3">
                <button
                  onClick={confirmReport}
                  className="w-full py-3.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-xl transition-colors"
                >
                  Oui, reporter
                </button>
                <button
                  onClick={() => {
                    setShowReportDialog(false);
                    setReportInvoiceId(null);
                  }}
                  className="w-full py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl transition-colors"
                >
                  Annuler
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Driver Modal */}
      <AnimatePresence>
        {showDriverModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setShowDriverModal(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl border border-slate-100 p-6 w-full max-w-sm relative z-10"
            >
              <button 
                onClick={() => setShowDriverModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
              >
                <X size={20} />
              </button>
              
              <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Truck size={20} className="text-blue-500" />
                Nouveau livreur
              </h3>
              
              {driverError && (
                <div className="mb-4 p-3 bg-rose-50 text-rose-600 text-sm rounded-lg font-medium flex items-center gap-2">
                  <AlertCircle size={16} />
                  {driverError}
                </div>
              )}
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Nom du livreur</label>
                  <input 
                    type="text" 
                    value={newDriverName}
                    onChange={(e) => setNewDriverName(e.target.value)}
                    placeholder="Ex: Jean Paul"
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>
                
                <button
                  onClick={handleAddDriver}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-sm transition-colors flex items-center justify-center gap-2"
                >
                  <Plus size={18} />
                  Ajouter le livreur
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Stats Modal */}
        {showStatsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setShowStatsModal(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl border border-slate-100 p-6 w-full max-w-md relative z-10"
            >
              <button 
                onClick={() => setShowStatsModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
              >
                <X size={20} />
              </button>
              
              <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                <BarChart size={20} className="text-indigo-500" />
                Statistiques livreur
              </h3>

              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Livreur</label>
                  <select
                    value={statsDriver}
                    onChange={(e) => setStatsDriver(e.target.value)}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  >
                    <option value="">Sélectionner un livreur</option>
                    {deliveryPersons.map(dp => (
                      <option key={dp.id} value={dp.name}>{dp.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Mois</label>
                  <input 
                    type="month"
                    value={statsMonth}
                    onChange={(e) => setStatsMonth(e.target.value)}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              {statsDriver ? (
                <div className="space-y-3">
                  <div className="flex gap-3">
                    <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100 flex-1">
                      <p className="text-sm font-medium text-indigo-800 mb-1">G-DECO</p>
                      <p className="text-2xl font-bold text-indigo-900">{statsGdeco}</p>
                    </div>
                    <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100 flex-1">
                      <p className="text-sm font-medium text-indigo-800 mb-1">IMPRIMEO</p>
                      <p className="text-2xl font-bold text-indigo-900">{statsImprimeo}</p>
                    </div>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <p className="text-sm font-medium text-slate-500 mb-1">Total livraisons validées ({statsMonth})</p>
                    <p className="text-2xl font-bold text-slate-900">{statsGdeco + statsImprimeo}</p>
                  </div>
                  
                  {/* Graphique 3 mois */}
                  <div className="bg-white p-4 rounded-xl border border-slate-200 mt-4">
                    <h4 className="text-xs font-semibold uppercase text-slate-500 mb-4">Évolution (3 derniers mois)</h4>
                    <div className="h-40 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <RechartsBarChart data={threeMonthsStats} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                          <RechartsTooltip 
                            cursor={{ fill: '#f8fafc' }}
                            contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontSize: '12px' }}
                          />
                          <Bar dataKey="G-DECO" fill="#6366f1" radius={[2, 2, 0, 0]} stackId="a" />
                          <Bar dataKey="IMPRIMEO" fill="#ec4899" radius={[2, 2, 0, 0]} stackId="a" />
                        </RechartsBarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 text-slate-500">
                  <p>Sélectionnez un livreur pour voir ses statistiques.</p>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
