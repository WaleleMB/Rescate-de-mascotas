import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  className = ''
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        title="Instalar Patitas a Casa en tu dispositivo"
        className={`flex items-center justify-center gap-1.5 rounded-xl bg-[#C85A32] hover:bg-[#B34E27] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-all active:scale-95 cursor-pointer whitespace-nowrap ${className}`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{compact ? 'Instalar' : 'Instalar App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          title="Cómo instalar en iPhone o iPad"
          className={`flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white hover:bg-[#F3EFE8] px-3 py-1.5 text-xs font-semibold text-stone-800 transition-colors cursor-pointer whitespace-nowrap ${className}`}
        >
          <Smartphone className="w-3.5 h-3.5 text-[#C85A32] shrink-0" />
          <span>{compact ? 'Instalar' : 'Instalar en iOS'}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-xs p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="relative w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-stone-200"
              onClick={e => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="absolute top-4 right-4 p-1.5 text-stone-400 hover:text-stone-700 cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
              <h3 className="font-serif text-lg font-bold text-stone-900">
                Instalar en iPhone / iPad
              </h3>
              <p className="mt-2 text-xs text-stone-600 leading-relaxed">
                1. Tocá el botón <strong>Compartir</strong> en la barra de Safari.<br />
                2. Deslizá hacia abajo y elegí <strong>Agregar a inicio</strong>.<br />
                3. Confirmá tocando <strong>Agregar</strong> para abrir Patitas a Casa como app.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded-xl bg-[#FAF7F2] hover:bg-stone-200 border border-stone-200 py-2.5 text-xs font-semibold text-stone-800 cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
