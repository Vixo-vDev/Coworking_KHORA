import React from 'react';
import { Enlace } from '../lib/ruta';
import { PerfilMenu } from './PerfilMenu';
import { NUMERALES, PESTANAS } from './pestanas';
import { Hanko } from './ui/Motivos';

interface NavbarProps {
  currentTab: string;
  allowedTabs: string[];
  onSelectTab: (tab: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, allowedTabs, onSelectTab }) => {
  const activeTabs = PESTANAS.filter((tab) => allowedTabs.includes(tab.id));

  return (
    <aside className="jp-sidebar">
      <Enlace className="jp-brand jp-sidebar-brand" a="/" aria-label="KHORA, ir a la página principal">
        <Hanko size={36} />
        <span className="jp-wordmark">KHORA</span>
      </Enlace>

      <nav className="jp-side-nav" aria-label="Secciones del panel">
        {activeTabs.map((tab, indice) => {
          const Icon = tab.icono;
          const activa = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={activa ? 'page' : undefined}
            >
              <span className="jp-side-numeral" aria-hidden="true">
                {NUMERALES[indice]}
              </span>
              <Icon className="jp-side-icon" aria-hidden="true" />
              <span className="jp-side-label">{tab.etiqueta}</span>
            </button>
          );
        })}
      </nav>

      <PerfilMenu />
    </aside>
  );
};
