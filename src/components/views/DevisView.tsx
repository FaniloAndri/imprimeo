import React, { useState, useEffect, useRef } from 'react';
import { Search, Plus, Trash2, X, Download, Save, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Logo from '../Logo';

interface DevisItem {
  description: string;
  price: number;
  quantity: number;
}

export default function DevisView({ setView }: { setView?: (view: string) => void }) {
  const [quotes, setQuotes] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Form State
  const [company, setCompany] = useState<string>('IMPRIMEO');
  const [clientName, setClientName] = useState('');
  const [nif, setNif] = useState('');
  const [stat, setStat] = useState('');
  const [rcs, setRcs] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [items, setItems] = useState<DevisItem[]>([{ description: '', price: 0, quantity: 1 }]);
  const [isSaving, setIsSaving] = useState(false);

  // Edit Modal State
  const [editingQuote, setEditingQuote] = useState<any>(null);

  const formRef = useRef<HTMLDivElement>(null);

  // Auto-save form draft
  useEffect(() => {
    const savedDraft = localStorage.getItem('devis_draft');
    if (savedDraft) {
      try {
        const parsed = JSON.parse(savedDraft);
        if (parsed.company) setCompany(parsed.company);
        if (parsed.clientName) setClientName(parsed.clientName);
        if (parsed.nif) setNif(parsed.nif);
        if (parsed.stat) setStat(parsed.stat);
        if (parsed.rcs) setRcs(parsed.rcs);
        if (parsed.clientAddress) setClientAddress(parsed.clientAddress);
        if (parsed.items && Array.isArray(parsed.items)) setItems(parsed.items);
      } catch (e) {
        console.error('Erreur lecture brouillon', e);
      }
    }
  }, []);

  // Save changes to localStorage
  useEffect(() => {
    const draft = { company, clientName, nif, stat, rcs, clientAddress, items };
    localStorage.setItem('devis_draft', JSON.stringify(draft));
  }, [company, clientName, nif, stat, rcs, clientAddress, items]);

  useEffect(() => {
    fetchQuotes();
  }, []);

  const fetchQuotes = async () => {
    try {
      const res = await fetch('/api/quotes');
      const data = await res.json();
      if (data.success) {
        setQuotes(data.quotes);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const calculateSubtotal = (itemsList: DevisItem[]) => {
    return itemsList.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  };

  const handleSave = async (isEdit = false, quoteData?: any) => {
    const currentClientName = isEdit ? quoteData?.clientName : clientName;
    if (!currentClientName || currentClientName.trim() === '') {
      alert("Le nom du client est obligatoire.");
      return;
    }

    const dataToSave = isEdit ? quoteData : {
      company, clientName, nif, stat, rcs, clientAddress, items,
      subtotal: calculateSubtotal(items),
      total: calculateSubtotal(items),
      date: new Date().toISOString().split('T')[0],
      status: 'en attente'
    };

    setIsSaving(true);
    try {
      const url = isEdit ? `/api/quotes/${dataToSave.id}` : '/api/quotes';
      const method = isEdit ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dataToSave)
      });
      if (res.ok) {
        alert(isEdit ? "Devis mis à jour !" : "Devis enregistré !");
        fetchQuotes();
        if (!isEdit) resetForm();
        if (isEdit) setEditingQuote(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleValidateQuote = async (quoteData: any) => {
    if (!confirm("Voulez-vous vraiment valider ce devis ?")) return;
    try {
      const dataToSave = { ...quoteData, status: 'validé' };
      const res = await fetch(`/api/quotes/${dataToSave.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dataToSave)
      });
      if (res.ok) {
        alert("Devis validé !");
        fetchQuotes();
        setEditingQuote(null);
      }
    } catch (error) {
      console.error(error);
      alert("Erreur lors de la validation.");
    }
  };

  const resetForm = () => {
    setClientName('');
    setNif('');
    setStat('');
    setRcs('');
    setClientAddress('');
    setItems([{ description: '', price: 0, quantity: 1 }]);
    localStorage.removeItem('devis_draft');
  };

  const handleDownloadPdf = async (isEditMode: boolean) => {
    try {
      const html2pdf = (await import('html2pdf.js')).default;
      const elementId = isEditMode ? 'pdf-quote-content-edit' : 'pdf-quote-content';
      const element = document.getElementById(elementId);
      if (!element) return;

      const opt = {
        margin:       10,
        filename:     `Devis_${clientName || 'Nouveau'}_${Date.now()}.pdf`,
        image:        { type: 'jpeg' as const, quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' as const }
      };

      html2pdf().set(opt).from(element).save();
    } catch (e) {
      console.error("PDF generation failed", e);
    }
  };

  const transformToFacture = async (quote: any) => {
    if (window.confirm("Le devis a été validé ? Voulez-vous le transformer en facture ?")) {
      try {
        const factureData = {
          company: quote.company || '',
          date: new Date().toISOString().split('T')[0],
          deliveryDate: new Date().toISOString().split('T')[0],
          clientName: quote.clientName,
          clientPhone: '',
          deliveryLocation: quote.clientAddress,
          items: quote.items,
          subtotal: quote.subtotal,
          shippingFee: 0,
          advance: 0,
          total: quote.total,
          remarks: `Facture issue du devis DEV-${quote.id.toString().padStart(4, '0')}`,
          status: 'impayé'
        };

        const res = await fetch('/api/factures', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(factureData)
        });

        if (res.ok) {
          // Update quote status to validé
          await fetch(`/api/quotes/${quote.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...quote, status: 'validé' })
          });
          
          alert("Devis transformé en facture avec succès !");
          setEditingQuote(null);
          if (setView) setView('facturations');
        }
      } catch (err) {
        console.error("Erreur transform facture", err);
      }
    }
  };

  const addItem = (list: DevisItem[], setList: (v: DevisItem[]) => void) => {
    setList([...list, { description: '', price: 0, quantity: 1 }]);
  };

  const updateItem = (list: DevisItem[], setList: (v: DevisItem[]) => void, index: number, field: keyof DevisItem, value: any) => {
    const newItems = [...list];
    newItems[index] = { ...newItems[index], [field]: value };
    setList(newItems);
  };

  const removeItem = (list: DevisItem[], setList: (v: DevisItem[]) => void, index: number) => {
    setList(list.filter((_, i) => i !== index));
  };

  const filteredQuotes = quotes.filter(q => q.clientName?.toLowerCase().includes(searchTerm.toLowerCase()));

  const renderQuoteForm = (
    isEdit: boolean,
    data: any,
    setData: (d: any) => void,
    itemsList: DevisItem[],
    setItemsList: (i: DevisItem[]) => void
  ) => {
    const today = new Date();
    const validUntil = new Date();
    validUntil.setMonth(validUntil.getMonth() + 1);

    const subtotal = calculateSubtotal(itemsList);
    const nextId = quotes.length > 0 ? Math.max(...quotes.map(q => q.id)) + 1 : 1;

    const currentCompany = isEdit ? data.company || 'IMPRIMEO' : company;

    return (
      <div id={isEdit ? 'pdf-quote-content-edit' : 'pdf-quote-content'} className="bg-white p-8 border border-slate-200 rounded-xl shadow-sm mb-8" ref={!isEdit ? formRef : null}>
        {/* Header section */}
        <div className="flex justify-between items-start mb-8">
          <div>
            {!isEdit ? (
              <div className="mb-4 print:hidden">
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Société</label>
                <select 
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                  value={company}
                  onChange={e => setCompany(e.target.value)}
                >
                  <option value="IMPRIMEO">Impriméo</option>
                  <option value="G-DECO">G-DECO</option>
                </select>
              </div>
            ) : null}

            {currentCompany === 'G-DECO' ? (
              <div className="mb-4">
                <div className="text-2xl font-bold">G-DECO</div>
                <div className="text-sm text-slate-500">gdecomadagascar@gmail.com</div>
                <div className="text-sm font-bold text-slate-700">038 60 183 14</div>
              </div>
            ) : currentCompany === 'IMPRIMEO' ? (
              <div className="mb-4">
                <div className="flex items-center">
                  <div className="flex relative w-8 h-8 mr-2 items-center justify-center">
                    <div className="absolute top-0 left-0 w-4 h-4 bg-[#00AEEF] rounded-tl-full rounded-tr-full rounded-bl-full" />
                    <div className="absolute top-2 right-0 w-4 h-4 bg-[#E6007E] rounded-tr-full rounded-br-full rounded-bl-full" />
                    <div className="absolute bottom-0 left-[2px] w-4 h-4 bg-[#FFF200] rounded-full" />
                    <div className="absolute bottom-[2px] left-[10px] w-[14px] h-[14px] bg-black rounded-tl-full rounded-tr-full rounded-br-full" />
                  </div>
                  <span className="text-3xl font-medium tracking-tight text-black">
                    Impr<span className="text-[#E6007E]">i</span>méô
                  </span>
                </div>
                <div className="text-[10px] text-gray-500 ml-10">... a better way to print</div>
                <div className="text-sm text-slate-500 mt-1">imprimeomarketing@gmail.com</div>
                <div className="text-sm font-bold text-slate-700">034 36 084 14</div>
              </div>
            ) : (
              <div className="mb-4">
                <div className="text-2xl font-bold uppercase">{currentCompany}</div>
              </div>
            )}
            
            <p className="text-slate-500 font-medium mt-1">
              Devis N° : <span className="font-bold text-slate-800">{isEdit ? `DEV-${(data.id || 0).toString().padStart(4, '0')}` : `DEV-${nextId.toString().padStart(4, '0')}`}</span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-slate-600"><strong>Date :</strong> {today.toLocaleDateString('fr-FR')}</p>
            <p className="text-sm text-slate-600"><strong>Validité :</strong> {validUntil.toLocaleDateString('fr-FR')} (1 mois)</p>
          </div>
        </div>

        {/* Client Info */}
        <div className="bg-slate-50 p-4 rounded-xl mb-8 border border-slate-100">
          <h2 className="text-base font-bold text-slate-800 mb-3 border-b pb-2">Informations du Client</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Devis au nom de</label>
              <input type="text" className="w-full px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white" value={data.clientName || ''} onChange={e => setData({...data, clientName: e.target.value})} placeholder="Nom du client" />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Adresse</label>
              <input type="text" className="w-full px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white" value={data.clientAddress || ''} onChange={e => setData({...data, clientAddress: e.target.value})} placeholder="Adresse" />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">NIF</label>
              <input type="text" className="w-full px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white" value={data.nif || ''} onChange={e => setData({...data, nif: e.target.value})} placeholder="NIF" />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">N° STAT</label>
              <input type="text" className="w-full px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white" value={data.stat || ''} onChange={e => setData({...data, stat: e.target.value})} placeholder="N° STAT" />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">RCS</label>
              <input type="text" className="w-full px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white" value={data.rcs || ''} onChange={e => setData({...data, rcs: e.target.value})} placeholder="RCS" />
            </div>
          </div>
        </div>

        {/* Items Table */}
        <div className="mb-8 overflow-x-auto mt-6 border-b border-slate-300 pb-8">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-200/60 text-slate-900 text-sm">
                <th className="p-4 font-bold rounded-tl-lg">Description</th>
                <th className="p-4 font-bold w-40">Prix unitaire</th>
                <th className="p-4 font-bold w-24">Qté</th>
                <th className="p-4 font-bold text-right w-40">Montant</th>
                {!isEdit && <th className="p-4 rounded-tr-lg w-12"></th>}
              </tr>
            </thead>
            <tbody>
              {itemsList.map((item, idx) => (
                <tr key={idx} className="border-b border-slate-100 last:border-0">
                  <td className="p-3">
                    <input type="text" className="w-full px-2 py-1.5 border border-transparent hover:border-slate-200 focus:border-blue-500 rounded outline-none font-medium text-slate-800" value={item.description || ''} onChange={e => updateItem(itemsList, setItemsList, idx, 'description', e.target.value)} placeholder="Ex: Impression sur PVC 3mm" />
                  </td>
                  <td className="p-3">
                    <input type="number" className="w-full px-2 py-1.5 border border-transparent hover:border-slate-200 focus:border-blue-500 rounded outline-none font-bold text-slate-800" value={item.price ?? ''} onChange={e => updateItem(itemsList, setItemsList, idx, 'price', Number(e.target.value))} />
                  </td>
                  <td className="p-3">
                    <input type="number" className="w-full px-2 py-1.5 border border-transparent hover:border-slate-200 focus:border-blue-500 rounded outline-none font-bold text-slate-800" value={item.quantity ?? ''} onChange={e => updateItem(itemsList, setItemsList, idx, 'quantity', Number(e.target.value))} />
                  </td>
                  <td className="p-3 text-right font-bold text-slate-900">
                    {(item.price * item.quantity).toLocaleString('fr-FR')} Ar
                  </td>
                  <td className="p-3 text-right">
                    <button onClick={() => removeItem(itemsList, setItemsList, idx)} className="text-red-500 hover:bg-red-50 p-1.5 rounded opacity-0 group-hover:opacity-100 transition-opacity focus:opacity-100"><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button onClick={() => addItem(itemsList, setItemsList)} className="mt-4 flex items-center gap-1 text-sm text-slate-600 font-bold hover:text-slate-900 transition-colors px-3 py-1.5 rounded-lg border border-dashed border-slate-300 w-full justify-center">
            <Plus size={16} /> Ajouter une ligne
          </button>
        </div>

        {/* Totals */}
        <div className="flex justify-end mb-12">
          <div className="w-72">
            <div className="flex justify-between py-2 text-slate-900 px-4">
              <span className="font-bold">Total :</span>
              <span className="font-bold">{subtotal.toLocaleString('fr-FR')} Ar</span>
            </div>
            <div className="flex justify-between py-3 text-lg bg-slate-200/60 px-4 rounded-lg mt-1">
              <span className="font-bold text-slate-900">Total HT :</span>
              <span className="font-bold text-slate-900">{subtotal.toLocaleString('fr-FR')} Ar</span>
            </div>
          </div>
        </div>

        {/* Signature & Conditions */}
        <div className="flex flex-col md:flex-row justify-between gap-8 text-sm text-slate-600">
          <div className="md:w-1/2">
            <h4 className="font-bold text-slate-800 mb-3 text-base">Conditions de vente</h4>
            <ul className="list-disc pl-5 space-y-2 font-medium">
              <li>Modes de paiement : 50% à la commande, 50% à la livraison.</li>
              <li>Paiement par mobile money, en chèque ou espèces.</li>
              <li>La durée de livraison de la commande est à se renseigner après validation de la commande.</li>
            </ul>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-12 flex flex-wrap gap-4 justify-end border-t border-slate-200 pt-6 print:hidden">
          {!isEdit ? (
            <button onClick={() => handleSave(false)} disabled={isSaving} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold transition-colors shadow-sm disabled:opacity-70">
              <Save size={20} />
              {isSaving ? 'Enregistrement...' : 'Enregistrer le devis'}
            </button>
          ) : (
            <>
              <button onClick={() => handleDownloadPdf(true)} className="flex items-center gap-2 bg-slate-800 hover:bg-slate-900 text-white px-6 py-3 rounded-xl font-bold transition-colors shadow-sm">
                <Download size={20} />
                Télécharger en PDF
              </button>
              {data.status === 'en attente' && (
                <button onClick={() => handleValidateQuote(data)} className="flex items-center gap-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-700 px-6 py-3 rounded-xl font-bold transition-colors shadow-sm">
                  Valider le devis
                </button>
              )}
              {data.status === 'validé' && (
                <button onClick={() => transformToFacture(data)} className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl font-bold transition-colors shadow-sm">
                  Transformer en facture
                </button>
              )}
              <button onClick={() => handleSave(true, { ...data, subtotal: calculateSubtotal(itemsList), total: calculateSubtotal(itemsList) })} disabled={isSaving} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold transition-colors shadow-sm disabled:opacity-70">
                <Save size={20} />
                {isSaving ? 'Mise à jour...' : 'Mettre à jour'}
              </button>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto pb-12">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Création de Devis</h1>
          <p className="text-slate-500">Remplissez les informations pour générer un devis professionnel.</p>
        </div>
      </div>

      {renderQuoteForm(false, { clientName, nif, stat, rcs, clientAddress }, (d) => {
        setClientName(d.clientName); setNif(d.nif); setStat(d.stat); setRcs(d.rcs); setClientAddress(d.clientAddress);
      }, items, setItems)}

      {/* List of Quotes */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mt-12">
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-4">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <FileText className="text-blue-500" /> Historique des Devis
          </h2>
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Rechercher par nom du client..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50/50 border-b border-slate-100">
              <tr>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Devis N°</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Date</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Client</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Statut</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredQuotes.map(q => (
                <tr key={q.id} onClick={() => setEditingQuote(q)} className="hover:bg-slate-50 cursor-pointer transition-colors group">
                  <td className="px-6 py-4 font-semibold text-slate-900">DEV-{q.id.toString().padStart(4, '0')}</td>
                  <td className="px-6 py-4 text-slate-600 font-medium">{new Date(q.date).toLocaleDateString('fr-FR')}</td>
                  <td className="px-6 py-4 font-bold text-slate-800">{q.clientName}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 text-xs font-bold rounded-lg ${
                      q.status === 'validé' ? 'bg-green-100 text-green-700' :
                      q.status === 'en attente' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {q.status?.toUpperCase() || 'EN ATTENTE'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-slate-900">
                    {q.total?.toLocaleString('fr-FR')} Ar
                  </td>
                </tr>
              ))}
              {filteredQuotes.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-400 font-medium">Aucun devis trouvé.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Modal */}
      <AnimatePresence>
        {editingQuote && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setEditingQuote(null)} />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative bg-slate-50 rounded-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto shadow-2xl z-10 flex flex-col">
              <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center z-20 print:hidden">
                <h2 className="text-xl font-bold text-slate-900">Modifier le devis DEV-{editingQuote.id.toString().padStart(4, '0')}</h2>
                <div className="flex gap-3">
                  <button onClick={() => setEditingQuote(null)} className="p-2 text-slate-400 hover:text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors">
                    <X size={20} />
                  </button>
                </div>
              </div>
              <div className="p-6">
                {renderQuoteForm(true, editingQuote, (d) => setEditingQuote({...editingQuote, ...d}), editingQuote.items, (i) => setEditingQuote({...editingQuote, items: i}))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
