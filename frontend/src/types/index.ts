export type AppGroup = 'miembro' | 'admin' | 'finanzas';

export type MembershipTier = 'none' | 'flex' | 'professional' | 'business';

export interface FiscalData {
  rfc: string;
  razonSocial: string;
  regimenFiscal: string;
  codigoPostal: string;
  usoCfdi: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  membership: MembershipTier;
  deskCredits: number;
  monthlyCredits: number;
  fiscalData: FiscalData;
}

export interface FinancialAccount {
  id: string;
  name: string;
  email: string;
  membership: MembershipTier;
  totalCharges: number;
  totalPayments: number;
  netBalance: number;
}

export type SpaceType = 'basic' | 'medium' | 'premium' | 'individual' | 'desk';

export interface Space {
  id: string;
  name: string;
  code: string;
  type: SpaceType;
  typeLabel: string;
  capacity: number;
  hourlyRate: number;
  features: string[];
  status: 'active' | 'maintenance';
  floor: string;
  description: string;
  imageUrl: string;
}

export interface ExtraItem {
  id: string;
  name: string;
  unitCost: number;
  chargeType: 'per_booking' | 'per_hour';
  description: string;
  category: 'tech' | 'catering' | 'comfort';
}

export interface BookingExtra {
  extraId: string;
  name: string;
  unitCost: number;
  chargeType: 'per_booking' | 'per_hour';
  quantity: number;
  calculatedCost: number;
}

export interface Booking {
  id: string;
  code: string;
  userId: string;
  userName: string;
  userEmail: string;
  spaceId: string;
  spaceName: string;
  spaceType: SpaceType;
  startDateTime: string; // ISO 8601 en UTC
  endDateTime: string; // ISO 8601 en UTC
  durationHours: number;
  extras: BookingExtra[];
  baseCost: number;
  extrasCost: number;
  subtotal: number;
  membershipDiscountPercent: number;
  membershipDiscountAmount: number;
  creditsUsed: number;
  totalCalculado: number;
  status: 'confirmed' | 'cancelled';
  createdAt: string;
  notes?: string;
}

export type TransactionType =
  | 'booking_charge'
  | 'booking_reversal'
  | 'membership_charge'
  | 'invoice_tax'
  | 'manual_payment';

export type PaymentMethod = 'transfer' | 'pos_terminal' | 'cash' | 'check';

export interface Transaction {
  id: string;
  userId: string;
  userName: string;
  type: TransactionType;
  amount: number; // siempre positivo
  signedAmount: number; // positivo aumenta la deuda, negativo la reduce
  date: string;
  description: string;
  referenceId?: string;
  paymentMethod?: PaymentMethod;
  folioComprobante?: string;
  staffName?: string;
  notes?: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  userId: string;
  userName: string;
  userRfc: string;
  userRazonSocial: string;
  period: string;
  issueDate: string;
  subtotal: number;
  ivaRate: number;
  ivaAmount: number;
  retencionIva: number;
  retencionIsr: number;
  total: number;
  status: 'generated' | 'paid';
  items: InvoiceItem[];
}

export interface BillingConfig {
  cutOffDay: number;
  autoGenerateInvoices: boolean;
  applyRetentionMoral: boolean;
  lastExecutionDate?: string;
}

export interface BillingPreview {
  period: string;
  usersCount: number;
  subtotal: number;
  iva: number;
  retIva: number;
  retIsr: number;
  total: number;
}
