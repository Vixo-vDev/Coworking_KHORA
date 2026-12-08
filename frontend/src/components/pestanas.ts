import { Building, Calendar, Clock, CreditCard, FileText, LayoutDashboard, Users, Wallet } from 'lucide-react';

export const PESTANAS = [
  { id: 'dashboard', etiqueta: 'Mi Dashboard', kanji: '概要', icono: LayoutDashboard },
  { id: 'catalog', etiqueta: 'Catálogo & Reservas 24/7', kanji: '予約', icono: Calendar },
  { id: 'statement', etiqueta: 'Estado de Cuenta & Facturas', kanji: '明細', icono: CreditCard },
  { id: 'staff_calendar', etiqueta: 'Calendario Maestro 24/7', kanji: '予定', icono: Clock },
  { id: 'staff_members', etiqueta: 'Miembros', kanji: '仲間', icono: Users },
  { id: 'staff_payments', etiqueta: 'Registro de Pagos', kanji: '支払', icono: Wallet },
  { id: 'staff_spaces', etiqueta: 'Espacios & Tarifas', kanji: '空間', icono: Building },
  { id: 'staff_billing', etiqueta: 'Facturación', kanji: '請求', icono: FileText },
];

export const NUMERALES = ['一', '二', '三', '四', '五', '六', '七', '八'];
