import React, { useEffect, useMemo, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { allowedTabs } from './auth/cognito';
import { Redirigir, useRuta } from './lib/ruta';
import { Landing } from './components/landing/Landing';
import { AccessScreen } from './components/AccessScreen';
import { PrivacyPage } from './components/PrivacyPage';
import { Navbar } from './components/Navbar';
import { NUMERALES, PESTANAS } from './components/pestanas';
import { AvisoApagado, AvisoError, Cargando } from './components/ui/Estados';
import { Eyebrow } from './components/ui/Motivos';
import { CoworkerDashboard } from './components/coworker/CoworkerDashboard';
import { SpaceCatalog } from './components/coworker/SpaceCatalog';
import { AccountStatement } from './components/coworker/AccountStatement';
import { StaffDashboard } from './components/staff/StaffDashboard';
import { PaymentManager } from './components/staff/PaymentManager';
import { SpacesManager } from './components/staff/SpacesManager';
import { BillingModule } from './components/staff/BillingModule';
import { MembersManager } from './components/staff/MembersManager';

const REQUIEREN_OPERATIVA = ['dashboard', 'catalog', 'staff_calendar', 'staff_spaces', 'staff_members'];

function MainApp({ tabs }: { tabs: string[] }) {
  const { cargando, errorCarga, operativaDisponible, recargar } = useApp();
  const [activeTab, setActiveTab] = useState<string>(tabs[0]);
  const visibles = PESTANAS.filter((tab) => tabs.includes(tab.id));
  const pestana = visibles.find((tab) => tab.id === activeTab);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab]);

  const selectTab = (tab: string) => {
    if (tabs.includes(tab)) setActiveTab(tab);
  };

  return (
    <div className="jp-app jp-shell">
      <Navbar currentTab={activeTab} allowedTabs={tabs} onSelectTab={selectTab} />

      <div className="jp-main">
      <main className="jp-page">
        {pestana && (
          <div className="jp-page-eyebrow">
            <Eyebrow
              numeral={NUMERALES[visibles.indexOf(pestana)]}
              etiqueta={pestana.etiqueta}
              kanji={pestana.kanji}
            />
          </div>
        )}

        {cargando ? (
          <Cargando />
        ) : errorCarga ? (
          <AvisoError mensaje={errorCarga} onReintentar={recargar} />
        ) : !operativaDisponible && REQUIEREN_OPERATIVA.includes(activeTab) ? (
          <AvisoApagado onReintentar={recargar} />
        ) : (
          <div key={activeTab} className="jp-view">
            {activeTab === 'dashboard' && <CoworkerDashboard onNavigateTab={selectTab} />}
            {activeTab === 'catalog' && <SpaceCatalog />}
            {activeTab === 'statement' && <AccountStatement />}
            {activeTab === 'staff_calendar' && <StaffDashboard />}
            {activeTab === 'staff_members' && <MembersManager />}
            {activeTab === 'staff_payments' && <PaymentManager />}
            {activeTab === 'staff_spaces' && <SpacesManager />}
            {activeTab === 'staff_billing' && <BillingModule />}
          </div>
        )}
      </main>

      <footer className="jp-app-footer">
        <span>KHORA Coworking Spaces · Reservaciones 24/7 y facturación</span>
        <span>IVA 16% según Ley LIVA · Motor anti-traslapes activo</span>
      </footer>
      </div>
    </div>
  );
}

function AuthGate() {
  const ruta = useRuta();
  const { status, session } = useAuth();
  const tabs = useMemo(() => (session ? allowedTabs(session.groups) : []), [session]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm" role="status">
        Cargando sesión...
      </div>
    );
  }

  if (ruta === '/') return <Landing />;
  if (ruta === '/privacidad') return <PrivacyPage />;
  if (ruta === '/acceso' || ruta === '/registro') {
    if (tabs.length > 0) return <Redirigir a="/app" />;
    return <AccessScreen key={ruta} modoInicial={ruta === '/registro' ? 'registro' : 'entrar'} />;
  }
  if (ruta !== '/app') return <Redirigir a="/" />;
  if (!session) return <Redirigir a="/acceso" />;
  if (tabs.length === 0) return <AccessScreen />;

  return (
    <AppProvider key={session.sub}>
      <MainApp tabs={tabs} />
    </AppProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  );
}
