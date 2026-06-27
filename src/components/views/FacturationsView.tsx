import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Building2, Plus, Trash2, Save, FileDown, Printer, X, Search } from 'lucide-react';
import { jsPDF } from 'jspdf';

const formatFrenchDate = (dateString: string) => {
  if (!dateString) return 'Non définie';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const formatted = date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  } catch (e) {
    return dateString;
  }
};

interface InvoiceItem {
  id: string;
  description: string;
  price: number;
  quantity: number;
}

export default function FacturationsView({ currentUser }: { currentUser?: { username: string } }) {
  const [selectedCompany, setSelectedCompany] = useState<string | null>(null);

  // Form State
  const todayISO = new Date().toISOString().split('T')[0];
  const [invoiceDate, setInvoiceDate] = useState(todayISO);
  const [deliveryDate, setDeliveryDate] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [deliveryLocation, setDeliveryLocation] = useState('');
  const [items, setItems] = useState<InvoiceItem[]>([
    { id: '1', description: '', price: 0, quantity: 1 }
  ]);
  const [remarks, setRemarks] = useState('');
  const [shippingFee, setShippingFee] = useState<number>(0);
  const [advance, setAdvance] = useState<number>(0);
  
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [showPrintDialog, setShowPrintDialog] = useState(false);
  
  const [recentInvoices, setRecentInvoices] = useState<any[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<any | null>(null);
  const [isReadOnly, setIsReadOnly] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Auto-save form draft
  useEffect(() => {
    if (selectedInvoice) return;
    const savedDraft = localStorage.getItem('facture_draft');
    if (savedDraft) {
      try {
        const parsed = JSON.parse(savedDraft);
        if (parsed.selectedCompany) setSelectedCompany(parsed.selectedCompany);
        if (parsed.invoiceDate) setInvoiceDate(parsed.invoiceDate);
        if (parsed.deliveryDate) setDeliveryDate(parsed.deliveryDate);
        if (parsed.clientName) setClientName(parsed.clientName);
        if (parsed.clientPhone) setClientPhone(parsed.clientPhone);
        if (parsed.deliveryLocation) setDeliveryLocation(parsed.deliveryLocation);
        if (parsed.items && Array.isArray(parsed.items)) setItems(parsed.items);
        if (parsed.remarks) setRemarks(parsed.remarks);
        if (parsed.shippingFee !== undefined) setShippingFee(parsed.shippingFee);
        if (parsed.advance !== undefined) setAdvance(parsed.advance);
      } catch (e) {
        console.error('Erreur lecture brouillon', e);
      }
    }
  }, [selectedInvoice]);

  // Save changes to localStorage
  useEffect(() => {
    if (selectedInvoice) return;
    const draft = { selectedCompany, invoiceDate, deliveryDate, clientName, clientPhone, deliveryLocation, items, remarks, shippingFee, advance };
    localStorage.setItem('facture_draft', JSON.stringify(draft));
  }, [selectedCompany, invoiceDate, deliveryDate, clientName, clientPhone, deliveryLocation, items, remarks, shippingFee, advance, selectedInvoice]);

  const fetchRecentInvoices = async () => {
    try {
      const response = await fetch('/api/factures');
      const data = await response.json();
      if (data.success && data.invoices) {
        setRecentInvoices(data.invoices.slice(0, 10)); // keep last 10
      }
    } catch (err) {
      console.error('Erreur fetch factures:', err);
    }
  };

  useEffect(() => {
    fetchRecentInvoices();
  }, []);

  // Auto-calculated fields
  const subtotal = items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const total = subtotal + shippingFee - advance;

  const currentDate = new Date(invoiceDate).toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const addItem = () => {
    setItems([...items, { id: Math.random().toString(), description: '', price: 0, quantity: 1 }]);
  };

  const removeItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const updateItem = (id: string, field: keyof InvoiceItem, value: any) => {
    setItems(items.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const validateForm = () => {
    if (!invoiceDate) return 'La date de facturation est obligatoire.';
    if (invoiceDate > todayISO) return 'La date de facturation ne doit pas être ultérieure à aujourd\'hui.';
    if (invoiceDate < todayISO) return 'La date de facturation est périmée.';
    
    if (!deliveryDate) return 'La date de livraison est obligatoire.';
    if (!clientName) return 'Les informations du client (Mr/Mme) sont obligatoires.';
    if (items.length === 0) return 'Veuillez ajouter au moins une ligne à la facture.';
    
    for (const item of items) {
      if (!item.description || item.price <= 0 || item.quantity <= 0) {
        return 'Veuillez remplir correctement toutes les lignes de la facture (description, P.U., quantité).';
      }
    }
    
    return null;
  };

  const generatePDF = async (action: 'download' | 'print' = 'download') => {
    const errorMsg = validateForm();
    if (errorMsg) {
      setMessage(errorMsg);
      return;
    }
    
    setMessage('');
    try {
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [80, 100] // Initial format
      });
      
      pdf.setFont("helvetica", "normal");
      
      const addCenteredText = (text: string, yPos: number, fontSize = 10, isBold = false) => {
        pdf.setFont("helvetica", isBold ? "bold" : "normal");
        pdf.setFontSize(fontSize);
        const textWidth = pdf.getStringUnitWidth(text) * pdf.getFontSize() / pdf.internal.scaleFactor;
        pdf.text(text, (80 - textWidth) / 2, yPos);
      };
      
      const addText = (text: string, x: number, yPos: number, fontSize = 10, isBold = false, align: "left"|"center"|"right" = "left") => {
        pdf.setFont("helvetica", isBold ? "bold" : "normal");
        pdf.setFontSize(fontSize);
        pdf.text(text, x, yPos, { align });
      };

      const fmt = (n: number) => n.toLocaleString('fr-FR').replace(/[\s\u202f\u00a0]/g, ' ');

      // --- HEADER BOX ---
      const boxMargin = 8;
      const boxWidth = 80 - (boxMargin * 2);
      pdf.roundedRect(boxMargin, 4, boxWidth, 18, 2, 2);
      
      if (selectedCompany === 'G-DECO') {
        addCenteredText('G-DECO', 9, 14, true);
        addCenteredText('gdecomadagascar@gmail.com', 13, 9, false);
        addCenteredText('038 60 183 14', 17, 10, true);
      } else if (selectedCompany === 'IMPRIMEO') {
        addCenteredText('Impriméo', 9, 14, true);
        addCenteredText('... a better way to print', 12, 7, false);
        addCenteredText('imprimeomarketing@gmail.com', 16, 9, false);
        addCenteredText('034 36 084 14', 20, 10, true);
      } else {
        addCenteredText(selectedCompany, 13, 14, true);
      }

      // --- DIVIDER ---
      pdf.line(5, 24, 75, 24);

      // --- DELIVERY DATE ---
      const formattedDeliveryDate = formatFrenchDate(deliveryDate || (selectedInvoice ? selectedInvoice.deliveryDate : ''));
      const delivText = `DATE DE LIVRAISON : ${formattedDeliveryDate}`;
      addCenteredText(delivText, 29, 11, true);

      // --- CLIENT TABLE ---
      const startYClient = 32;
      pdf.rect(5, startYClient, 25, 12); // left cell
      pdf.rect(30, startYClient, 45, 6); // right top cell
      pdf.rect(30, startYClient + 6, 45, 6); // right bottom cell
      
      addText('Mr/Mme', 17.5, startYClient + 7, 10, true, "center");
      addText(clientName || '-', 52.5, startYClient + 4.5, 10, true, "center");
      addText(clientPhone || '-', 52.5, startYClient + 10.5, 10, true, "center");

      // --- LOCATION ---
      addCenteredText('Lieu de livraison :', 48, 9, false);
      addCenteredText(deliveryLocation || '-', 53, 12, true);

      // --- DIVIDER ---
      pdf.line(5, 55, 75, 55);

      // --- ITEMS TABLE HEADER ---
      const startYItems = 57;
      const colWidths = [32, 16, 7, 15]; // total 70
      let curX = 5;
      const headers = ['DESCRIPTION', 'P.U.', 'QTE', 'TOTAL'];
      pdf.setFontSize(8);
      
      for (let i = 0; i < 4; i++) {
        pdf.rect(curX, startYItems, colWidths[i], 5);
        pdf.setFont("helvetica", "bold");
        pdf.text(headers[i], curX + (colWidths[i]/2), startYItems + 3.5, { align: "center" });
        curX += colWidths[i];
      }

      // --- ITEMS TABLE ROWS ---
      let itemY = startYItems + 5;
      const rowHeight = 4;
      pdf.setFont("helvetica", "normal");
      
      for (let i = 0; i < 4; i++) {
        const item = items[i];
        let x = 5;
        
        // Left border
        pdf.line(5, itemY, 5, itemY + rowHeight);
        // Vertical dividers
        pdf.line(5 + colWidths[0], itemY, 5 + colWidths[0], itemY + rowHeight);
        pdf.line(5 + colWidths[0] + colWidths[1], itemY, 5 + colWidths[0] + colWidths[1], itemY + rowHeight);
        pdf.line(5 + colWidths[0] + colWidths[1] + colWidths[2], itemY, 5 + colWidths[0] + colWidths[1] + colWidths[2], itemY + rowHeight);
        // Right border
        pdf.line(75, itemY, 75, itemY + rowHeight);
        
        if (item) {
          pdf.text(item.description.substring(0, 20), x + 1, itemY + 3);
          pdf.text(fmt(item.price), x + colWidths[0] + colWidths[1] - 1, itemY + 3, { align: "right" });
          pdf.text(item.quantity.toString(), x + colWidths[0] + colWidths[1] + (colWidths[2]/2), itemY + 3, { align: "center" });
          pdf.text(fmt(item.price * item.quantity), x + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] - 1, itemY + 3, { align: "right" });
        }
        
        itemY += rowHeight;
      }
      // Bottom border for items
      pdf.line(5, itemY, 75, itemY);

      // --- SUMMARY TABLE ---
      const startYSum = itemY; // approx 78
      pdf.rect(5, startYSum, 32, 5); // Remarques header
      pdf.rect(37, startYSum, 23, 5); // Sous-total label
      pdf.rect(60, startYSum, 15, 5); // Sous-total value
      
      pdf.setFont("helvetica", "bold");
      pdf.text('REMARQUES', 21, startYSum + 3.5, { align: "center" });
      pdf.setFont("helvetica", "normal");
      pdf.text('SOUS-TOTAL', 48.5, startYSum + 3.5, { align: "center" });
      pdf.text(fmt(subtotal), 74, startYSum + 3.5, { align: "right" });

      pdf.rect(5, startYSum + 5, 32, 15); // Remarques content area
      
      pdf.rect(37, startYSum + 5, 23, 5); // Frais de transport label
      pdf.rect(60, startYSum + 5, 15, 5); // Frais de transport value
      pdf.text('FRAIS TRANSPORT', 48.5, startYSum + 8.5, { align: "center" });
      pdf.text(shippingFee > 0 ? fmt(shippingFee) : '-', 74, startYSum + 8.5, { align: "right" });

      pdf.rect(37, startYSum + 10, 23, 5); // Avance label
      pdf.rect(60, startYSum + 10, 15, 5); // Avance value
      pdf.text('AVANCE', 48.5, startYSum + 13.5, { align: "center" });
      pdf.text(advance > 0 ? fmt(advance) : '-', 74, startYSum + 13.5, { align: "right" });

      pdf.rect(37, startYSum + 15, 23, 5); // Total label
      pdf.rect(60, startYSum + 15, 15, 5); // Total value
      pdf.setFont("helvetica", "bold");
      pdf.text('TOTAL A PAYER', 48.5, startYSum + 18.5, { align: "center" });
      pdf.text(fmt(total), 74, startYSum + 18.5, { align: "right" });

      // Add remarks text
      if (remarks) {
        pdf.setFont("helvetica", "normal");
        const splitRemarks = pdf.splitTextToSize(remarks, 33);
        pdf.text(splitRemarks, 6, startYSum + 8);
      }
      
      if (action === 'print') {
        pdf.autoPrint();
        const blobUrl = pdf.output('bloburl');
        window.open(blobUrl, '_blank');
      } else {
        pdf.save(`Facture_${selectedCompany}_${Date.now()}.pdf`);
      }
      
    } catch (err: any) {
      console.error('PDF Error:', err);
      setMessage('Erreur lors de la génération du PDF : ' + (err?.message || 'Erreur inconnue'));
    }
  };

  const handleSave = async () => {
    const errorMsg = validateForm();
    if (errorMsg) {
      setMessage(errorMsg);
      return;
    }
    
    setIsSaving(true);
    setMessage('');
    
    try {
      const isEditing = selectedInvoice && selectedInvoice.id;
      const url = isEditing ? `/api/factures/${selectedInvoice.id}` : '/api/factures';
      const method = isEditing ? 'PUT' : 'POST';

      const computedStatus = (advance >= (subtotal + shippingFee) && (subtotal + shippingFee) > 0) ? 'payé' : 
        (selectedInvoice?.status === 'payé' ? 'impayé' : (selectedInvoice?.status || 'impayé'));

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company: selectedCompany,
          date: isEditing ? selectedInvoice.date : new Date(invoiceDate).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' }),
          deliveryDate,
          clientName,
          clientPhone,
          deliveryLocation,
          items,
          subtotal,
          shippingFee,
          advance,
          total,
          remarks,
          status: computedStatus
        })
      });
      const data = await response.json();
      if (data.success) {
        setMessage(isEditing ? 'Facture modifiée avec succès !' : 'Facture enregistrée avec succès !');
        fetchRecentInvoices();
        setSelectedInvoice({
          id: isEditing ? selectedInvoice.id : data.id,
          company: selectedCompany,
          date: isEditing ? selectedInvoice.date : new Date(invoiceDate).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' }),
          deliveryDate,
          clientName,
          clientPhone,
          deliveryLocation,
          items: JSON.stringify(items),
          subtotal,
          shippingFee,
          advance,
          total,
          remarks,
          status: computedStatus
        });
        if (!isEditing) {
          setShowPrintDialog(true);
        } else {
          setIsReadOnly(true);
        }
      } else {
        setMessage('Erreur: ' + data.message);
      }
    } catch (err: any) {
      console.error('Save Error:', err);
      setMessage('Erreur de connexion au serveur : ' + (err?.message || 'Erreur inconnue'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedInvoice || !selectedInvoice.id) return;
    try {
      const response = await fetch(`/api/factures/${selectedInvoice.id}`, { method: 'DELETE' });
      const data = await response.json();
      if (data.success) {
        setShowDeleteConfirm(false);
        resetForm();
        setMessage('Facture supprimée avec succès.');
        fetchRecentInvoices();
      } else {
        setMessage('Erreur lors de la suppression : ' + data.message);
      }
    } catch (err: any) {
      console.error('Delete Error:', err);
      setMessage('Erreur de connexion au serveur : ' + (err?.message || 'Erreur inconnue'));
    }
  };

  const resetForm = () => {
    setSelectedInvoice(null);
    setDeliveryDate('');
    setClientName('');
    setClientPhone('');
    setDeliveryLocation('');
    setItems([{ id: '1', description: '', price: 0, quantity: 1 }]);
    setRemarks('');
    setShippingFee(0);
    setAdvance(0);
    setMessage('');
    setIsReadOnly(false);
    localStorage.removeItem('facture_draft');
  };

  const downloadPDF = () => generatePDF('download');

  const executePrint = () => {
    generatePDF('print');
    setShowPrintDialog(false);
    setIsReadOnly(true);
  };

  const handleSkipPrint = () => {
    setShowPrintDialog(false);
    setIsReadOnly(true);
  };

  const LogoGDeco = () => (
    <div className="flex flex-col items-center bg-black p-4 rounded-xl">
      <div className="w-16 h-16 mb-2 relative flex items-center justify-center">
        <div className="absolute inset-0 border-[3px] border-white rounded-full border-t-[#B49E82] border-r-[#B49E82] rotate-45" />
        <span className="text-3xl font-bold text-white font-display">G</span>
      </div>
      <h3 className="text-xl tracking-widest text-white font-serif mb-1">G-DECO</h3>
      <p className="text-[#B49E82] text-[8px] tracking-[0.2em] uppercase">Tableau en PVC</p>
    </div>
  );

  const LogoImprimeo = () => (
    <div className="flex flex-col items-center">
      <div className="flex items-center mb-2">
        <div className="flex relative w-10 h-10 mr-1 items-center justify-center">
          <div className="absolute top-0 left-0 w-5 h-5 bg-[#00AEEF] rounded-tl-full rounded-tr-full rounded-bl-full" />
          <div className="absolute top-2 right-0 w-5 h-5 bg-[#E6007E] rounded-tr-full rounded-br-full rounded-bl-full" />
          <div className="absolute bottom-0 left-1 w-5 h-5 bg-[#FFF200] rounded-full" />
          <div className="absolute bottom-1 left-4 w-4 h-4 bg-black rounded-tl-full rounded-tr-full rounded-br-full" />
        </div>
        <h3 className="text-3xl font-medium tracking-tight text-black">
          Impr<span className="text-[#E6007E]">i</span>méô
        </h3>
      </div>
      <p className="text-slate-500 text-[10px] tracking-widest">... a better way to print</p>
    </div>
  );

  if (!selectedCompany) {
    return (
      <div className="h-full flex flex-col items-center p-8 bg-slate-50">
        <div className="max-w-4xl w-full mt-10">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl font-display font-bold text-slate-900 tracking-tight uppercase">
              Sélectionnez une entreprise
            </h2>
            <p className="text-slate-500 mt-2">
              Choisissez l'entité pour laquelle vous souhaitez gérer la facturation.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto">
            <motion.button
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              onClick={() => setSelectedCompany('G-DECO')}
              className="group relative overflow-hidden bg-black rounded-3xl p-10 flex flex-col items-center justify-center border border-slate-800 shadow-xl hover:-translate-y-2 transition-all duration-300 min-h-[300px]"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="flex flex-col items-center z-10">
                <div className="w-24 h-24 mb-6 relative flex items-center justify-center">
                  <div className="absolute inset-0 border-4 border-white rounded-full border-t-[#B49E82] border-r-[#B49E82] rotate-45" />
                  <span className="text-5xl font-bold text-white font-display">G</span>
                </div>
                <h3 className="text-4xl tracking-widest text-white font-serif mb-2">G-DECO</h3>
                <div className="flex items-center gap-4 w-full">
                  <div className="h-[1px] flex-1 bg-white/30" />
                  <p className="text-[#B49E82] text-xs tracking-[0.2em] uppercase">Tableau en PVC</p>
                  <div className="h-[1px] flex-1 bg-white/30" />
                </div>
              </div>
            </motion.button>

            <motion.button
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              onClick={() => setSelectedCompany('IMPRIMEO')}
              className="group relative overflow-hidden bg-white rounded-3xl p-10 flex flex-col items-center justify-center border border-slate-200 shadow-xl hover:-translate-y-2 transition-all duration-300 min-h-[300px]"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-slate-50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="flex flex-col items-center z-10">
                <div className="flex items-center mb-6">
                  <div className="flex relative w-16 h-16 mr-2 items-center justify-center">
                    <div className="absolute top-0 left-0 w-8 h-8 bg-[#00AEEF] rounded-tl-full rounded-tr-full rounded-bl-full" />
                    <div className="absolute top-4 right-0 w-8 h-8 bg-[#E6007E] rounded-tr-full rounded-br-full rounded-bl-full" />
                    <div className="absolute bottom-0 left-2 w-8 h-8 bg-[#FFF200] rounded-full" />
                    <div className="absolute bottom-2 left-6 w-6 h-6 bg-black rounded-tl-full rounded-tr-full rounded-br-full" />
                  </div>
                  <h3 className="text-5xl font-medium tracking-tight text-black">
                    Impr<span className="text-[#E6007E]">i</span>méô
                  </h3>
                </div>
                <p className="text-slate-500 text-sm tracking-widest">... a better way to print</p>
              </div>
            </motion.button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="p-4 md:p-8 pb-32 screen-only">
        <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSelectedCompany(null)}
              className="w-10 h-10 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors shrink-0"
            >
              <ArrowRight className="rotate-180" size={20} />
            </button>
            <div>
              <h2 className="text-2xl md:text-3xl font-display font-bold text-slate-900 tracking-tight uppercase">
                Facturations
              </h2>
              <div className="flex items-center gap-2 mt-1">
                <Building2 size={16} className="text-slate-400 shrink-0" />
                <p className="text-sm md:text-base text-slate-500 font-medium">
                  Entreprise : <span className={selectedCompany === 'G-DECO' ? 'text-black' : 'text-blue-600'}>{selectedCompany}</span>
                </p>
              </div>
            </div>
          </div>
        </div>
        
        <div id="invoice-card" className="bg-white rounded-3xl p-6 md:p-8 border border-slate-100 shadow-sm min-h-[400px]">
          {/* Invoice Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-200 pb-8 mb-8 gap-6">
            <div>
              {selectedCompany === 'G-DECO' ? <LogoGDeco /> : <LogoImprimeo />}
            </div>
            <div className="text-left md:text-right w-full md:w-auto">
              <h1 className="text-3xl md:text-4xl font-display font-bold text-slate-900 tracking-tight uppercase mb-2">Facture</h1>
              <p className="text-sm md:text-base text-slate-500 font-medium">Date de la facture : {currentDate}</p>
            </div>
          </div>

          {message && (
            <div className={`mb-6 p-4 rounded-xl text-sm md:text-base font-medium border ${message.includes('Erreur') || message.includes('obligatoire') || message.includes('Veuillez') ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-green-50 text-green-600 border-green-100'}`}>
              {message}
            </div>
          )}

          {/* Invoice Form or Read Only View */}
          {!isReadOnly ? (
            <>
              {/* Invoice Info */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8 mb-8">
                <div className="bg-slate-50 p-4 md:p-6 rounded-2xl border border-slate-100">
                  <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Informations Dates & Livraison</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Date de facturation *</label>
                      <input 
                        type="date"
                        value={invoiceDate}
                        onChange={(e) => setInvoiceDate(e.target.value)}
                        className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm md:text-base"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Date de livraison *</label>
                      <input 
                        type="date"
                        value={deliveryDate}
                        onChange={(e) => setDeliveryDate(e.target.value)}
                        className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm md:text-base"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 p-4 md:p-6 rounded-2xl border border-slate-100">
                  <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Informations Client</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Mr / Mme *</label>
                      <input 
                        type="text"
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="Nom du client"
                        className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm md:text-base"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Contact (Optionnel)</label>
                      <input 
                        type="text"
                        value={clientPhone}
                        onChange={(e) => setClientPhone(e.target.value)}
                        placeholder="034 00 000 00"
                        className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm md:text-base"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Lieu de livraison</label>
                      <input 
                        type="text"
                        value={deliveryLocation}
                        onChange={(e) => setDeliveryLocation(e.target.value)}
                        placeholder="Ex: FJKM ANKADIFOTSY"
                        className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm md:text-base"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Invoice Items */}
              <div className="mb-8 space-y-4">
                {/* Header for desktop */}
                <div className="hidden md:flex gap-4 border-b-2 border-slate-200 pb-2 px-2 text-xs font-bold text-slate-900 uppercase tracking-wider">
                  <div className="flex-1">Description *</div>
                  <div className="w-32 text-right">P.U. *</div>
                  <div className="w-24 text-right">Qté *</div>
                  <div className="w-32 text-right">Total</div>
                  <div className="w-10"></div>
                </div>
                
                {items.map((item, index) => (
                  <div key={item.id} className="flex flex-col md:flex-row gap-4 items-end md:items-center bg-slate-50 md:bg-transparent p-4 md:p-2 rounded-xl md:border-b border-slate-100 group">
                    <div className="w-full flex-1">
                      <label className="md:hidden block text-xs font-semibold text-slate-500 uppercase mb-1">Description *</label>
                      <input 
                        type="text"
                        value={item.description || ''}
                        onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                        placeholder="Description de l'article"
                        className="w-full px-3 py-2 bg-white md:bg-transparent hover:bg-slate-50 focus:bg-white border border-slate-200 md:border-transparent focus:border-slate-300 rounded-lg focus:outline-none transition-colors text-sm md:text-base"
                      />
                    </div>
                    <div className="w-full md:w-56 flex gap-4">
                      <div className="flex-1">
                        <label className="block text-xs font-semibold text-slate-500 uppercase mb-1 md:hidden">P.U. (Ar) *</label>
                        <input 
                          type="number"
                          value={item.price ?? ''}
                          onChange={(e) => updateItem(item.id, 'price', parseFloat(e.target.value) || 0)}
                          placeholder="Prix Unitaire"
                          className="w-full px-3 py-2 text-right bg-white border border-slate-200 focus:border-blue-500 rounded-lg focus:outline-none transition-colors font-mono"
                        />
                      </div>
                      <div className="w-24">
                        <label className="block text-xs font-semibold text-slate-500 uppercase mb-1 md:hidden">Qté *</label>
                        <input 
                          type="number"
                          value={item.quantity ?? ''}
                          onChange={(e) => updateItem(item.id, 'quantity', parseInt(e.target.value) || 1)}
                          min="1"
                          className="w-full px-3 py-2 text-center bg-white border border-slate-200 focus:border-blue-500 rounded-lg focus:outline-none transition-colors font-mono"
                        />
                      </div>
                    </div>
                    <div className="w-full md:w-32 flex justify-between md:justify-end items-center">
                      <label className="md:hidden block text-xs font-semibold text-slate-500 uppercase">Total</label>
                      <div className="font-medium text-slate-900 font-mono">
                        {(item.price * item.quantity).toLocaleString()} Ar
                      </div>
                    </div>
                    <div className="w-full md:w-10 flex justify-end">
                      <button 
                        onClick={() => removeItem(item.id)}
                        className="w-full md:w-auto p-2 text-rose-500 hover:bg-rose-50 border border-rose-200 md:border-transparent bg-white md:bg-transparent rounded-lg md:opacity-0 md:group-hover:opacity-100 transition-all flex items-center justify-center gap-2"
                      >
                        <Trash2 size={16} /> <span className="md:hidden text-sm font-medium">Supprimer</span>
                      </button>
                    </div>
                  </div>
                ))}
                <button 
                  onClick={addItem}
                  className="mt-4 flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-4 py-3 rounded-xl transition-colors w-full md:w-auto justify-center"
                >
                  <Plus size={16} /> Ajouter une ligne
                </button>
              </div>

              {/* Invoice Summary */}
              <div className="flex flex-col md:flex-row justify-between gap-8 mb-8">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Remarques (Optionnel)</label>
                  <textarea 
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Notes supplémentaires..."
                    rows={4}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none text-sm md:text-base"
                  />
                </div>
                <div className="w-full md:w-80 space-y-3">
                  <div className="flex justify-between items-center py-2 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">Sous-total</span>
                    <span className="font-bold text-slate-900">{subtotal.toLocaleString()} Ar</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-slate-100">
                    <span className="text-slate-500 font-medium text-sm md:text-base">Frais de transport (Optionnel)</span>
                    <div className="flex items-center gap-2 w-1/2 md:w-1/3">
                      <input 
                        type="number"
                        value={shippingFee ?? ''}
                        onChange={(e) => setShippingFee(parseFloat(e.target.value) || 0)}
                        placeholder="0"
                        className="w-full px-2 py-1 text-right bg-slate-50 border border-slate-200 rounded-lg focus:outline-none text-sm md:text-base"
                      />
                    </div>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-slate-100">
                    <span className="text-slate-500 font-medium text-sm md:text-base">Avance</span>
                    <div className="flex items-center gap-2 w-1/2 md:w-1/3">
                      <input 
                        type="number"
                        value={advance ?? ''}
                        onChange={(e) => setAdvance(parseFloat(e.target.value) || 0)}
                        placeholder="0"
                        className="w-full px-2 py-1 text-right bg-slate-50 border border-slate-200 rounded-lg focus:outline-none text-green-600 font-medium text-sm md:text-base"
                      />
                    </div>
                  </div>
                  <div className="flex justify-between items-center py-4">
                    <span className="text-base md:text-lg font-bold text-slate-900 uppercase">Total à payer</span>
                    <span className="text-xl md:text-2xl font-bold text-blue-600">{total.toLocaleString()} Ar</span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="mb-8">
              {/* Read Only View */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8 mb-8">
                <div className="bg-slate-50 p-4 md:p-6 rounded-2xl border border-slate-100">
                  <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Informations Livraison</h3>
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Date de livraison</p>
                      <p className="text-slate-900 font-medium">{formatFrenchDate(deliveryDate)}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 p-4 md:p-6 rounded-2xl border border-slate-100">
                  <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Informations Client</h3>
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Mr / Mme</p>
                      <p className="text-slate-900 font-medium">{clientName || '-'}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Contact</p>
                      <p className="text-slate-900 font-medium">{clientPhone || '-'}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Lieu de livraison</p>
                      <p className="text-slate-900 font-medium">{deliveryLocation || '-'}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mb-8 border border-slate-200 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">Description</th>
                      <th className="px-4 py-3 text-right">P.U. (Ar)</th>
                      <th className="px-4 py-3 text-center">Qté</th>
                      <th className="px-4 py-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 text-slate-900 font-medium">{item.description}</td>
                        <td className="px-4 py-3 text-right font-mono">{item.price.toLocaleString()}</td>
                        <td className="px-4 py-3 text-center font-mono">{item.quantity}</td>
                        <td className="px-4 py-3 text-right font-mono font-medium">{(item.price * item.quantity).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col md:flex-row justify-between gap-8">
                <div className="flex-1">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Remarques</p>
                  <div className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl min-h-[100px] text-sm md:text-base text-slate-700 whitespace-pre-wrap">
                    {remarks || 'Aucune remarque'}
                  </div>
                </div>
                <div className="w-full md:w-80 space-y-3">
                  <div className="flex justify-between items-center py-2 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">Sous-total</span>
                    <span className="font-bold text-slate-900">{subtotal.toLocaleString()} Ar</span>
                  </div>
                  {shippingFee > 0 && (
                    <div className="flex justify-between items-center py-2 border-b border-slate-100">
                      <span className="text-slate-500 font-medium">Frais de transport</span>
                      <span className="text-slate-900 font-medium">{shippingFee.toLocaleString()} Ar</span>
                    </div>
                  )}
                  {advance > 0 && (
                    <div className="flex justify-between items-center py-2 border-b border-slate-100">
                      <span className="text-slate-500 font-medium">Avance</span>
                      <span className="text-green-600 font-medium">-{advance.toLocaleString()} Ar</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center py-4">
                    <span className="text-base md:text-lg font-bold text-slate-900 uppercase">Total à payer</span>
                    <span className="text-xl md:text-2xl font-bold text-blue-600">{total.toLocaleString()} Ar</span>
                  </div>
                </div>
              </div>
            </div>
          )}

      {/* Actions */}
      <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 border-t border-slate-200 pt-8">
        {isReadOnly ? (
          <>
            {((currentUser as any)?.role === 'admin' || (currentUser as any)?.permissions?.can_delete_invoice) && (
              <button 
                className="flex items-center justify-center gap-2 px-6 py-3 bg-rose-50 border border-rose-100 text-rose-600 font-medium rounded-xl hover:bg-rose-100 transition-colors mr-auto"
                onClick={() => setShowDeleteConfirm(true)}
              >
                <Trash2 size={18} /> Supprimer
              </button>
            )}
            <button 
              className="flex items-center justify-center gap-2 px-6 py-3 bg-white border border-slate-200 text-slate-700 font-medium rounded-xl hover:bg-slate-50 transition-colors"
              onClick={() => {
                resetForm();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              <Plus size={18} /> Nouvelle facture
            </button>
            <button 
              className="flex items-center justify-center gap-2 px-6 py-3 bg-white border border-slate-200 text-slate-700 font-medium rounded-xl hover:bg-slate-50 transition-colors"
              onClick={downloadPDF}
            >
              <FileDown size={18} /> Télécharger PDF
            </button>
            <button 
              className="flex items-center justify-center gap-2 px-6 py-3 bg-white border border-slate-200 text-slate-700 font-medium rounded-xl hover:bg-slate-50 transition-colors"
              onClick={() => setIsReadOnly(false)}
            >
              Modifier
            </button>
            <button 
              className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 transition-colors"
              onClick={executePrint}
            >
              <Printer size={18} /> Imprimer
            </button>
          </>
        ) : selectedInvoice ? (
          <>
            <button 
              className="flex items-center justify-center gap-2 px-6 py-3 bg-white border border-slate-200 text-slate-700 font-medium rounded-xl hover:bg-slate-50 transition-colors"
              onClick={() => setIsReadOnly(true)}
            >
              Annuler
            </button>
            <button 
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 text-white font-medium rounded-xl hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              <Save size={18} /> {isSaving ? 'Enregistrement...' : 'Mettre à jour la facture'}
            </button>
          </>
        ) : (
          <>
            <button 
              className="flex items-center justify-center gap-2 px-6 py-3 bg-white border border-slate-200 text-slate-700 font-medium rounded-xl hover:bg-slate-50 transition-colors"
              onClick={downloadPDF}
            >
              <FileDown size={18} /> Télécharger PDF
            </button>
            <button 
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 text-white font-medium rounded-xl hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              <Save size={18} /> {isSaving ? 'Enregistrement...' : 'Enregistrer la facture'}
            </button>
          </>
        )}
      </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 screen-only">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setShowDeleteConfirm(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl border border-slate-100 z-10"
            >
              <button 
                onClick={() => setShowDeleteConfirm(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-2 rounded-full hover:bg-slate-50 transition-colors"
              >
                <X size={20} />
              </button>
              
              <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mb-6 mx-auto">
                <Trash2 size={32} />
              </div>
              
              <h3 className="text-2xl font-bold text-center text-slate-900 mb-2">Supprimer la facture ?</h3>
              <p className="text-slate-500 text-center mb-8">
                Êtes-vous sûr de vouloir supprimer cette facture ? Cette action est irréversible.
              </p>
              
              <div className="flex flex-col gap-3">
                <button 
                  onClick={handleDelete}
                  className="w-full py-3.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl transition-colors"
                >
                  Oui, supprimer
                </button>
                <button 
                  onClick={() => setShowDeleteConfirm(false)}
                  className="w-full py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl transition-colors"
                >
                  Non, annuler
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>


      {/* Recent Invoices Section */}
      <div className="mt-8 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden mb-12">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-slate-900">10 Dernières Factures</h2>
          <div className="relative">
            <input 
              type="text" 
              placeholder="Rechercher (Nom ou N°)..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm w-full sm:w-64"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-100">
              <tr>
                <th className="px-6 py-3">N°</th>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Société</th>
                <th className="px-6 py-3">Client</th>
                <th className="px-6 py-3">Statut</th>
                <th className="px-6 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentInvoices.filter(inv => {
                const search = searchTerm.toLowerCase();
                const invoiceNumber = inv.id ? String(inv.id).padStart(4, '0') : '';
                const clientName = inv.clientName ? inv.clientName.toLowerCase() : '';
                const isMatchingCompany = inv.company === selectedCompany;
                return isMatchingCompany && (clientName.includes(search) || invoiceNumber.includes(search));
              }).map((inv, idx) => (
                <tr 
                  key={inv.id || idx} 
                  className="hover:bg-slate-50 cursor-pointer transition-colors"
                  onClick={() => {
                    setSelectedInvoice(inv);
                    setSelectedCompany(inv.company);
                    setDeliveryDate(inv.deliveryDate || '');
                    setClientName(inv.clientName || '');
                    setClientPhone(inv.clientPhone || '');
                    setDeliveryLocation(inv.deliveryLocation || '');
                    let parsedItems = [];
                    try {
                      let parsed = typeof inv.items === 'string' ? JSON.parse(inv.items || '[]') : inv.items;
                      while (typeof parsed === 'string') {
                        parsed = JSON.parse(parsed);
                      }
                      parsedItems = Array.isArray(parsed) ? parsed : [];
                    } catch (e) {
                      parsedItems = [];
                    }
                    setItems(parsedItems);
                    setShippingFee(inv.shippingFee || 0);
                    setAdvance(inv.advance || 0);
                    setRemarks(inv.remarks || '');
                    setIsReadOnly(true);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  <td className="px-6 py-4 font-medium text-slate-900">{inv.id ? String(inv.id).padStart(4, '0') : '-'}</td>
                  <td className="px-6 py-4 text-slate-600">{inv.date}</td>
                  <td className="px-6 py-4 font-medium text-slate-900">{inv.company}</td>
                  <td className="px-6 py-4 text-slate-600">{inv.clientName}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`text-xs font-medium px-2 py-1 rounded-full ${
                        inv.status === 'payé' ? 'bg-green-100 text-green-700' :
                        inv.status === 'reporté' ? 'bg-amber-100 text-amber-700' :
                        'bg-red-100 text-red-700'
                      }`}
                    >
                      {inv.status === 'payé' ? 'Payé' : inv.status === 'reporté' ? 'Reporté' : 'Impayé'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-medium text-slate-900">{inv.total?.toLocaleString()} Ar</td>
                </tr>
              ))}
              {recentInvoices.filter(inv => {
                const search = searchTerm.toLowerCase();
                const invoiceNumber = inv.id ? String(inv.id).padStart(4, '0') : '';
                const clientName = inv.clientName ? inv.clientName.toLowerCase() : '';
                const isMatchingCompany = inv.company === selectedCompany;
                return isMatchingCompany && (clientName.includes(search) || invoiceNumber.includes(search));
              }).length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-400">Aucune facture trouvée</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Print Dialog Modal */}
      <AnimatePresence>
        {showPrintDialog && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 screen-only">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={handleSkipPrint}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl border border-slate-100 z-10"
            >
              <button 
                onClick={handleSkipPrint}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-2 rounded-full hover:bg-slate-50 transition-colors"
              >
                <X size={20} />
              </button>
              
              <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-6 mx-auto">
                <Printer size={32} />
              </div>
              
              <h3 className="text-2xl font-bold text-center text-slate-900 mb-2">Imprimer ?</h3>
              <p className="text-slate-500 text-center mb-8">
                Voulez-vous imprimer cette facture sur votre imprimante thermique (80x100mm) ?
              </p>
              
              <div className="flex flex-col gap-3">
                <button 
                  onClick={executePrint}
                  className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-colors"
                >
                  Oui, imprimer
                </button>
                <button 
                  onClick={handleSkipPrint}
                  className="w-full py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl transition-colors"
                >
                  Non, plus tard
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Hidden Thermal Print Area (80x100mm) - Used for both window.print and html2canvas PDF */}
      <div id="pdf-receipt-content" className="thermal-print-area fixed top-[10000px] left-[-10000px] font-sans" style={{ width: '80mm', height: '100mm', padding: '5mm', boxSizing: 'border-box', backgroundColor: '#ffffff', color: '#000000' }}>
        
        {/* Header Box */}
        <div style={{ border: '1px solid black', borderRadius: '8px', padding: '4px', textAlign: 'center', marginBottom: '4px', width: '80%', margin: '0 auto 8px auto' }}>
          {selectedCompany === 'G-DECO' ? (
            <>
              <div style={{ fontWeight: 'bold', fontSize: '16px' }}>G-DECO</div>
              <div style={{ fontSize: '10px' }}>gdecomadagascar@gmail.com</div>
              <div style={{ fontSize: '10px' }}>038 60 183 14</div>
            </>
          ) : selectedCompany === 'IMPRIMEO' ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ display: 'flex', position: 'relative', width: '24px', height: '24px', marginRight: '4px', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ position: 'absolute', top: 0, left: 0, width: '12px', height: '12px', backgroundColor: '#00AEEF', borderTopLeftRadius: '9999px', borderTopRightRadius: '9999px', borderBottomLeftRadius: '9999px' }} />
                  <div style={{ position: 'absolute', top: '6px', right: 0, width: '12px', height: '12px', backgroundColor: '#E6007E', borderTopRightRadius: '9999px', borderBottomRightRadius: '9999px', borderBottomLeftRadius: '9999px' }} />
                  <div style={{ position: 'absolute', bottom: 0, left: '2px', width: '12px', height: '12px', backgroundColor: '#FFF200', borderRadius: '9999px' }} />
                  <div style={{ position: 'absolute', bottom: '2px', left: '8px', width: '10px', height: '10px', backgroundColor: 'black', borderTopLeftRadius: '9999px', borderTopRightRadius: '9999px', borderBottomRightRadius: '9999px' }} />
                </div>
                <span style={{ fontSize: '20px', fontWeight: 500, letterSpacing: '-0.025em', color: 'black' }}>
                  Impr<span style={{ color: '#E6007E' }}>i</span>méô
                </span>
              </div>
              <div style={{ fontSize: '7px', color: 'gray' }}>... a better way to print</div>
              <div style={{ fontSize: '9px' }}>imprimeomarketing@gmail.com</div>
              <div style={{ fontSize: '10px', fontWeight: 'bold' }}>034 36 084 14</div>
            </>
          ) : (
            <div style={{ fontWeight: 'bold', fontSize: '14px', textTransform: 'uppercase' }}>{selectedCompany}</div>
          )}
        </div>

        <div style={{ borderTop: '2px solid black', margin: '4px 0' }}></div>

        <div style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '12px', margin: '4px 0' }}>
          DATE DE LIVRAISON : {formatFrenchDate(deliveryDate || (selectedInvoice ? selectedInvoice.deliveryDate : ''))}
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '4px' }}>
          <tbody>
            <tr>
              <td rowSpan={2} style={{ border: '1px solid black', textAlign: 'center', fontWeight: 'bold', width: '40%', fontSize: '10px' }}>Mr/Mme</td>
              <td style={{ border: '1px solid black', textAlign: 'center', fontWeight: 'bold', fontSize: '10px', padding: '2px' }}>{clientName || '-'}</td>
            </tr>
            <tr>
              <td style={{ border: '1px solid black', textAlign: 'center', fontWeight: 'bold', fontSize: '10px', padding: '2px' }}>{clientPhone || '-'}</td>
            </tr>
          </tbody>
        </table>

        <div style={{ textAlign: 'center', fontSize: '9px', marginTop: '4px' }}>Lieu de livraison :</div>
        <div style={{ textAlign: 'center', fontSize: '14px', fontFamily: 'serif', marginBottom: '4px' }}>{deliveryLocation || '-'}</div>

        <div style={{ borderTop: '2px solid black', margin: '4px 0' }}></div>

        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center', fontSize: '9px', tableLayout: 'fixed' }}>
          <thead>
            <tr>
              <th style={{ border: '1px solid black', padding: '2px', width: '46%' }}>DESCRIPTION</th>
              <th style={{ border: '1px solid black', padding: '2px', width: '22%' }}>P.U</th>
              <th style={{ border: '1px solid black', padding: '2px', width: '10%' }}>QTE</th>
              <th style={{ border: '1px solid black', padding: '2px', width: '22%' }}>TOTAL</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, i) => (
              <tr key={i}>
                <td style={{ border: '1px solid black', borderTop: 'none', borderBottom: 'none', padding: '2px', textAlign: 'left', wordWrap: 'break-word' }}>{item.description}</td>
                <td style={{ border: '1px solid black', borderTop: 'none', borderBottom: 'none', padding: '2px', whiteSpace: 'nowrap' }}>{item.price.toLocaleString('fr-FR')}</td>
                <td style={{ border: '1px solid black', borderTop: 'none', borderBottom: 'none', padding: '2px' }}>{item.quantity}</td>
                <td style={{ border: '1px solid black', borderTop: 'none', borderBottom: 'none', padding: '2px', textAlign: 'right', whiteSpace: 'nowrap' }}>{(item.price * item.quantity).toLocaleString('fr-FR')}</td>
              </tr>
            ))}
            {/* Empty rows to fill space */}
            {Array.from({ length: Math.max(0, 4 - items.length) }).map((_, i) => (
              <tr key={`empty-${i}`} style={{ height: '12px' }}>
                <td style={{ border: '1px solid black', borderTop: 'none', borderBottom: 'none' }}></td>
                <td style={{ border: '1px solid black', borderTop: 'none', borderBottom: 'none' }}></td>
                <td style={{ border: '1px solid black', borderTop: 'none', borderBottom: 'none' }}></td>
                <td style={{ border: '1px solid black', borderTop: 'none', borderBottom: 'none' }}></td>
              </tr>
            ))}
            <tr>
              <td style={{ borderTop: '1px solid black' }} colSpan={4}></td>
            </tr>
          </tbody>
        </table>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9px', marginTop: '-1px' }}>
          <tbody>
            <tr>
              <td style={{ border: '1px solid black', fontWeight: 'bold', textAlign: 'center', width: '46%' }}>REMARQUES</td>
              <td style={{ border: '1px solid black', textAlign: 'center', width: '32%' }}>SOUS-TOTAL</td>
              <td style={{ border: '1px solid black', textAlign: 'right', width: '22%', paddingRight: '2px', whiteSpace: 'nowrap' }}>{subtotal.toLocaleString('fr-FR')}</td>
            </tr>
            <tr>
              <td rowSpan={3} style={{ border: '1px solid black', verticalAlign: 'top', padding: '2px' }}>{remarks}</td>
              <td style={{ border: '1px solid black', textAlign: 'center' }}>FRAIS TRANSPORT</td>
              <td style={{ border: '1px solid black', textAlign: 'right', paddingRight: '2px', whiteSpace: 'nowrap' }}>{shippingFee > 0 ? shippingFee.toLocaleString('fr-FR') : '-'}</td>
            </tr>
            <tr>
              <td style={{ border: '1px solid black', textAlign: 'center' }}>AVANCE</td>
              <td style={{ border: '1px solid black', textAlign: 'right', paddingRight: '2px', whiteSpace: 'nowrap' }}>{advance > 0 ? advance.toLocaleString('fr-FR') : '-'}</td>
            </tr>
            <tr>
              <td style={{ border: '1px solid black', textAlign: 'center', fontWeight: 'bold' }}>TOTAL A PAYER</td>
              <td style={{ border: '1px solid black', textAlign: 'right', fontWeight: 'bold', paddingRight: '2px', whiteSpace: 'nowrap' }}>{total.toLocaleString('fr-FR')}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
