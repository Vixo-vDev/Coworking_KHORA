import { MembershipTier } from '../types';

export const MEMBERSHIP_SPECS: Record<
  MembershipTier,
  { label: string; price: number; roomDiscount: number; monthlyDeskCredits: number; description: string }
> = {
  none: {
    label: 'Sin Membresía (Regular)',
    price: 0,
    roomDiscount: 0,
    monthlyDeskCredits: 0,
    description: 'Acceso por evento o pago por hora standard. Sin compromiso mensual.',
  },
  flex: {
    label: 'Plan Flex',
    price: 1200,
    roomDiscount: 5,
    monthlyDeskCredits: 6,
    description: '5% de descuento en salas y 6 créditos para escritorios con computadora.',
  },
  professional: {
    label: 'Plan Professional',
    price: 2400,
    roomDiscount: 10,
    monthlyDeskCredits: 15,
    description: '10% de descuento en salas, 15 créditos para escritorios y atención prioritaria.',
  },
  business: {
    label: 'Plan Business VIP',
    price: 4500,
    roomDiscount: 15,
    monthlyDeskCredits: 30,
    description: '15% de descuento en salas, 30 créditos para escritorios y catering preferencial.',
  },
};
