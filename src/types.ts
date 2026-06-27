export type ViewState = 'home' | 'livraisons' | 'facturations' | 'devis' | 'depenses' | 'parametres';

export interface StatCardData {
  title: string;
  value: string;
  trend?: string;
  isPositive?: boolean;
}
