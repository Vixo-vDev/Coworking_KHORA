import React from 'react';

export const Hanko: React.FC<{ texto?: string; size?: number; escala?: number }> = ({
  texto = '間',
  size = 38,
  escala = 0.6,
}) => (
  <span
    className="jp-hanko"
    style={{ '--size': `${size}px`, '--hanko-scale': escala } as React.CSSProperties}
    aria-hidden="true"
  >
    <span lang="ja">{texto}</span>
  </span>
);

export const Enso: React.FC = () => (
  <svg className="jp-enso" viewBox="0 0 200 200" aria-hidden="true">
    <path
      pathLength={1}
      d="M150 40 C 118 14, 58 18, 34 62 C 12 104, 36 160, 92 170 C 146 180, 184 140, 178 92 C 175 70, 166 56, 156 46"
    />
  </svg>
);

export const Trazo: React.FC = () => (
  <svg className="jp-brush" viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true">
    <path d="M3 13 C 40 6, 90 5, 130 9 S 185 14, 197 8" />
  </svg>
);

interface EyebrowProps {
  numeral: string;
  etiqueta: string;
  kanji: string;
}

export const Eyebrow: React.FC<EyebrowProps> = ({ numeral, etiqueta, kanji }) => (
  <p className="jp-eyebrow">
    <span className="jp-numeral" aria-hidden="true">
      {numeral}
    </span>
    <span className="jp-rule" aria-hidden="true" />
    <span>{etiqueta}</span>
    <span className="jp-kanji" lang="ja">
      {kanji}
    </span>
  </p>
);
