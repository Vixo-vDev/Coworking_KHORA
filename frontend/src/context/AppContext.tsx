import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { api, estaApagado, mensajeApi } from '../lib/api';
import {
  FISCAL_VACIO,
  aConfig,
  aCuenta,
  aEspacio,
  aExtra,
  aFactura,
  aFiscal,
  aMovimiento,
  aPrevia,
  aReserva,
  aUsuario,
  deEspacio,
  deFiscal,
} from '../lib/adaptadores';
import {
  BillingConfig,
  BillingPreview,
  Booking,
  ExtraItem,
  FinancialAccount,
  FiscalData,
  Invoice,
  MembershipTier,
  PaymentMethod,
  Space,
  Transaction,
  User,
} from '../types';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fila = Record<string, any>;

export interface Resultado {
  success: boolean;
  error?: string;
}

export interface NuevaReserva {
  spaceId: string;
  startIso: string;
  endIso: string;
  extras: string[];
  useCredits: boolean;
  notes: string;
}

export interface NuevoPago {
  paymentId: string;
  userId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  folioComprobante?: string;
  notes?: string;
}

interface Saldo {
  totalCharges: number;
  totalPayments: number;
  netBalance: number;
}

interface AppContextType {
  cargando: boolean;
  errorCarga: string | null;
  operativaDisponible: boolean;
  recargar: () => Promise<void>;
  currentUser: User;
  allUsers: User[];
  accounts: FinancialAccount[];
  spaces: Space[];
  extras: ExtraItem[];
  bookings: Booking[];
  transactions: Transaction[];
  payments: Transaction[];
  invoices: Invoice[];
  billingConfig: BillingConfig;
  getUserBalance: (userId: string) => Saldo;
  consultarOcupados: (spaceId: string, fecha: string) => Promise<{ inicio: string; fin: string }[]>;
  createBooking: (reserva: NuevaReserva) => Promise<Resultado>;
  cancelBooking: (bookingId: string) => Promise<Resultado>;
  recordManualPayment: (pago: NuevoPago) => Promise<Resultado>;
  previewInvoices: (periodo: string) => Promise<BillingPreview>;
  generatePeriodInvoices: (periodo: string) => Promise<Resultado & { count?: number; totalBilled?: number }>;
  saveBillingConfig: (config: BillingConfig) => Promise<Resultado>;
  updateFiscalData: (datos: FiscalData) => Promise<Resultado>;
  assignMembership: (userId: string, plan: MembershipTier) => Promise<Resultado>;
  updateSpace: (space: Space) => Promise<Resultado>;
  addSpace: (space: Omit<Space, 'id'>) => Promise<Resultado>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const SALDO_CERO: Saldo = { totalCharges: 0, totalPayments: 0, netBalance: 0 };
const CONFIG_INICIAL: BillingConfig = {
  cutOffDay: 28,
  autoGenerateInvoices: false,
  applyRetentionMoral: false,
};

const fallo = (error: unknown): Resultado => ({ success: false, error: mensajeApi(error) });

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { session } = useAuth();
  const grupos = session?.groups ?? [];
  const esMiembro = grupos.includes('miembro');
  const esAdmin = grupos.includes('admin');
  const esFinanzas = grupos.includes('finanzas');
  const claveGrupos = grupos.join(',');
  const sub = session?.sub ?? '';
  const montado = useRef(true);

  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [operativaDisponible, setOperativaDisponible] = useState(true);
  const [perfil, setPerfil] = useState<User | null>(null);
  const [fiscal, setFiscal] = useState<FiscalData>(FISCAL_VACIO);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [extras, setExtras] = useState<ExtraItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [payments, setPayments] = useState<Transaction[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [saldo, setSaldo] = useState<Saldo>(SALDO_CERO);
  const [billingConfig, setBillingConfig] = useState<BillingConfig>(CONFIG_INICIAL);

  const cargarOperativa = useCallback(async () => {
    if (!esMiembro && !esAdmin) return;
    const [me, espacios, catalogoExtras, reservas, usuarios] = await Promise.all([
      api<Fila>('/me'),
      api<Fila[]>('/espacios'),
      api<Fila[]>('/extras'),
      api<Fila[]>('/reservas'),
      esAdmin ? api<Fila[]>('/usuarios') : Promise.resolve([] as Fila[]),
    ]);
    if (!montado.current) return;
    setPerfil(aUsuario(me));
    setSpaces(espacios.map(aEspacio));
    setExtras(catalogoExtras.map(aExtra));
    setBookings(reservas.map(aReserva));
    setAllUsers(usuarios.map((fila) => aUsuario(fila)));
    setOperativaDisponible(true);
  }, [esMiembro, esAdmin]);

  const cargarFinanzas = useCallback(async () => {
    const tareas: Promise<void>[] = [];
    if (esMiembro) {
      tareas.push(
        Promise.all([
          api<Fila>('/finanzas/estado-cuenta'),
          api<Fila | null>('/finanzas/datos-fiscales'),
        ]).then(([cuenta, datosFiscales]) => {
          if (!montado.current) return;
          setSaldo({
            totalCharges: cuenta.cargos_centavos / 100,
            totalPayments: cuenta.pagos_centavos / 100,
            netBalance: cuenta.saldo_centavos / 100,
          });
          setTransactions(
            cuenta.movimientos.map((fila: Fila) => aMovimiento(fila, sub, cuenta.nombre ?? '')),
          );
          if (!esFinanzas) setInvoices(cuenta.facturas.map(aFactura));
          setFiscal(aFiscal(datosFiscales));
        }),
      );
    }
    if (esFinanzas) {
      tareas.push(
        Promise.all([
          api<Fila[]>('/finanzas/usuarios'),
          api<Fila[]>('/finanzas/pagos'),
          api<Fila[]>('/finanzas/facturas'),
          api<Fila>('/finanzas/configuracion'),
        ]).then(([cuentas, pagos, facturas, config]) => {
          if (!montado.current) return;
          setAccounts(cuentas.map(aCuenta));
          setPayments(pagos.map((fila) => aMovimiento(fila, fila.id_usuario, fila.nombre)));
          setInvoices(facturas.map(aFactura));
          setBillingConfig(aConfig(config));
        }),
      );
    }
    await Promise.all(tareas);
  }, [esMiembro, esFinanzas, sub]);

  const recargar = useCallback(async () => {
    setCargando(true);
    setErrorCarga(null);
    const [operativa, finanzas] = await Promise.allSettled([cargarOperativa(), cargarFinanzas()]);
    if (!montado.current) return;
    if (operativa.status === 'rejected') {
      if (estaApagado(operativa.reason)) setOperativaDisponible(false);
      else setErrorCarga(mensajeApi(operativa.reason));
    }
    if (finanzas.status === 'rejected') setErrorCarga(mensajeApi(finanzas.reason));
    setCargando(false);
  }, [cargarOperativa, cargarFinanzas]);

  useEffect(() => {
    montado.current = true;
    // Limpia los datos de demostración que guardaba la versión anterior.
    Object.keys(localStorage)
      .filter((clave) => clave.startsWith('khora_'))
      .forEach((clave) => localStorage.removeItem(clave));
    recargar();
    return () => {
      montado.current = false;
    };
  }, [recargar, sub, claveGrupos]);

  // El cargo llega a DynamoDB por evento, con un pequeño retraso.
  const refrescarFinanzasDiferido = useCallback(() => {
    [1200, 3500].forEach((espera) => {
      window.setTimeout(() => {
        if (montado.current) cargarFinanzas().catch(() => undefined);
      }, espera);
    });
  }, [cargarFinanzas]);

  const currentUser: User = perfil
    ? { ...perfil, fiscalData: fiscal }
    : {
        id: sub,
        name: session?.nombre || session?.email || '',
        email: session?.email ?? '',
        membership: 'none',
        deskCredits: 0,
        monthlyCredits: 0,
        fiscalData: fiscal,
      };

  const getUserBalance = (userId: string): Saldo => {
    if (userId === sub && esMiembro) return saldo;
    return accounts.find((cuenta) => cuenta.id === userId) ?? SALDO_CERO;
  };

  const consultarOcupados = async (spaceId: string, fecha: string) => {
    const respuesta = await api<{ ocupados: { inicio: string; fin: string }[] }>(
      `/espacios/${encodeURIComponent(spaceId)}/disponibilidad?fecha=${fecha}`,
    );
    return respuesta.ocupados;
  };

  const createBooking = async (reserva: NuevaReserva): Promise<Resultado> => {
    try {
      await api('/reservas', {
        method: 'POST',
        body: {
          id_espacio: reserva.spaceId,
          inicio: reserva.startIso,
          fin: reserva.endIso,
          extras: reserva.extras,
          usar_creditos: reserva.useCredits,
          notas: reserva.notes,
        },
      });
      await cargarOperativa();
      refrescarFinanzasDiferido();
      return { success: true };
    } catch (error) {
      return fallo(error);
    }
  };

  const cancelBooking = async (bookingId: string): Promise<Resultado> => {
    try {
      await api(`/reservas/${bookingId}/cancelar`, { method: 'PATCH' });
      await cargarOperativa();
      refrescarFinanzasDiferido();
      return { success: true };
    } catch (error) {
      return fallo(error);
    }
  };

  const recordManualPayment = async (pago: NuevoPago): Promise<Resultado> => {
    try {
      await api('/finanzas/pagos', {
        method: 'POST',
        body: {
          id_pago: pago.paymentId,
          id_usuario: pago.userId,
          monto: pago.amount,
          metodo: pago.paymentMethod,
          folio: pago.folioComprobante,
          notas: pago.notes,
        },
      });
      await cargarFinanzas();
      return { success: true };
    } catch (error) {
      return fallo(error);
    }
  };

  const previewInvoices = async (periodo: string) =>
    aPrevia(await api<Fila>(`/finanzas/facturas/previsualizar?periodo=${periodo}`));

  const generatePeriodInvoices = async (periodo: string) => {
    try {
      const resultado = await api<Fila>('/finanzas/facturas/generar', {
        method: 'POST',
        body: { periodo },
      });
      await cargarFinanzas();
      return {
        success: true,
        count: Number(resultado.generadas),
        totalBilled: Number(resultado.total_centavos) / 100,
      };
    } catch (error) {
      return fallo(error);
    }
  };

  const saveBillingConfig = async (config: BillingConfig): Promise<Resultado> => {
    try {
      const guardada = await api<Fila>('/finanzas/configuracion', {
        method: 'PUT',
        body: {
          dia_corte: config.cutOffDay,
          facturacion_automatica: config.autoGenerateInvoices,
          aplicar_retenciones: config.applyRetentionMoral,
        },
      });
      setBillingConfig(aConfig(guardada));
      return { success: true };
    } catch (error) {
      return fallo(error);
    }
  };

  const updateFiscalData = async (datos: FiscalData): Promise<Resultado> => {
    try {
      const guardados = await api<Fila>('/finanzas/datos-fiscales', {
        method: 'PUT',
        body: deFiscal(datos),
      });
      setFiscal(aFiscal(guardados));
      return { success: true };
    } catch (error) {
      return fallo(error);
    }
  };

  const assignMembership = async (userId: string, plan: MembershipTier): Promise<Resultado> => {
    try {
      await api(`/usuarios/${userId}/membresia`, { method: 'PATCH', body: { membresia: plan } });
      await cargarOperativa();
      return { success: true };
    } catch (error) {
      return fallo(error);
    }
  };

  const updateSpace = async (space: Space): Promise<Resultado> => {
    try {
      const { id, ...datos } = space;
      await api(`/espacios/${encodeURIComponent(id)}`, { method: 'PUT', body: deEspacio(datos) });
      await cargarOperativa();
      return { success: true };
    } catch (error) {
      return fallo(error);
    }
  };

  const addSpace = async (space: Omit<Space, 'id'>): Promise<Resultado> => {
    try {
      await api('/espacios', { method: 'POST', body: deEspacio(space) });
      await cargarOperativa();
      return { success: true };
    } catch (error) {
      return fallo(error);
    }
  };

  return (
    <AppContext.Provider
      value={{
        cargando,
        errorCarga,
        operativaDisponible,
        recargar,
        currentUser,
        allUsers,
        accounts,
        spaces,
        extras,
        bookings,
        transactions,
        payments,
        invoices,
        billingConfig,
        getUserBalance,
        consultarOcupados,
        createBooking,
        cancelBooking,
        recordManualPayment,
        previewInvoices,
        generatePeriodInvoices,
        saveBillingConfig,
        updateFiscalData,
        assignMembership,
        updateSpace,
        addSpace,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
