export const mockLivraisons = [
  { id: 'LIV-2039', client: 'Boutique Alpha', status: 'En cours', date: 'Aujourd\'hui', amount: '1 250 €' },
  { id: 'LIV-2038', client: 'Tech Solutions', status: 'Livré', date: 'Hier', amount: '3 400 €' },
  { id: 'LIV-2037', client: 'Cabinet Dubois', status: 'En retard', date: '23 Juin 2026', amount: '850 €' },
  { id: 'LIV-2036', client: 'Restaurant Le Parisien', status: 'Livré', date: '21 Juin 2026', amount: '420 €' },
];

export const mockFactures = [
  { id: 'FAC-2026-06-12', client: 'Tech Solutions', status: 'Payée', date: '10 Juin 2026', amount: '3 400 €' },
  { id: 'FAC-2026-06-13', client: 'Boutique Alpha', status: 'En attente', date: '15 Juin 2026', amount: '1 250 €' },
  { id: 'FAC-2026-06-14', client: 'Cabinet Dubois', status: 'En retard', date: '01 Juin 2026', amount: '2 100 €' },
];

export const mockDevis = [
  { id: 'DEV-901', client: 'Startup Nation', status: 'En attente', date: '25 Juin 2026', amount: '5 600 €' },
  { id: 'DEV-900', client: 'Boulangerie Martin', status: 'Accepté', date: '20 Juin 2026', amount: '1 150 €' },
  { id: 'DEV-899', client: 'Agence Créative', status: 'Refusé', date: '18 Juin 2026', amount: '8 900 €' },
];

export const mockDepenses = [
  { id: 'DEP-101', category: 'Logiciels', description: 'Abonnement Cloud', date: '25 Juin 2026', amount: '- 120 €' },
  { id: 'DEP-102', category: 'Matériel', description: 'Écrans PC', date: '22 Juin 2026', amount: '- 850 €' },
  { id: 'DEP-103', category: 'Déplacement', description: 'Billets de train', date: '15 Juin 2026', amount: '- 145 €' },
  { id: 'DEP-104', category: 'Marketing', description: 'Campagne Réseaux', date: '10 Juin 2026', amount: '- 400 €' },
];
