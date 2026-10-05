import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { X, Flag, AlertTriangle, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { Pet } from '../types';

interface ReportModalProps {
  pet: Pet | null;
  onClose: () => void;
}

export const ReportModal: React.FC<ReportModalProps> = ({ pet, onClose }) => {
  const { reportPet } = useApp();
  const [reason, setReason] = useState('Maltrato o condiciones negligentes');
  const [comments, setComments] = useState('');
  const [result, setResult] = useState<{ success: boolean; message: string; autoHidden: boolean } | null>(null);

  if (!pet) return null;

  const handleReport = (e: React.FormEvent) => {
    e.preventDefault();
    const res = reportPet(pet.id, `${reason} - ${comments}`);
    setResult(res);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs">
      <div 
        className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-stone-200 p-6 animate-in fade-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-stone-400 hover:text-stone-700"
        >
          <X className="w-5 h-5" />
        </button>

        {result ? (
          <div className="text-center py-4">
            <div className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3 ${
              result.autoHidden ? 'bg-amber-100 text-amber-600' : 'bg-rose-100 text-rose-600'
            }`}>
              {result.autoHidden ? <ShieldAlert className="w-8 h-8" /> : <CheckCircle2 className="w-8 h-8" />}
            </div>
            <h3 className="font-display text-xl font-bold text-stone-900">
              {result.autoHidden ? 'Publicación Ocultada (RF-26)' : 'Denuncia Recibida (RF-25)'}
            </h3>
            <p className="mt-2 text-stone-600 text-xs leading-relaxed">
              {result.message}
            </p>
            {result.autoHidden && (
              <div className="mt-3 p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800">
                La publicación ha alcanzado 5 denuncias y ha sido retirada del feed público de forma automatizada hasta una auditoría manual.
              </div>
            )}
            <button
              onClick={onClose}
              className="mt-5 w-full py-2.5 px-4 rounded-xl bg-stone-800 hover:bg-stone-900 text-white font-medium text-xs transition-colors"
            >
              Cerrar
            </button>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-2.5 pb-3 border-b border-stone-100">
              <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
                <Flag className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-stone-900">
                  Denunciar publicación
                </h3>
                <p className="text-xs text-stone-500">Mascota: {pet.name} ({pet.shelterName})</p>
              </div>
            </div>

            <div className="mt-3 p-3 bg-rose-50/70 border border-rose-100 rounded-xl text-xs text-rose-800 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>
                <strong>Moderación automatizada (RF-26):</strong> Toda publicación que acumule 5 o más denuncias será ocultada preventivamente del catálogo para proteger el bienestar animal y a la comunidad.
              </span>
            </div>

            <form onSubmit={handleReport} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Motivo de la denuncia:
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl bg-stone-50 border border-stone-300 text-stone-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                  <option value="Maltrato o negligencia evidente">Maltrato o negligencia evidente</option>
                  <option value="Cobro ilegal o sospecha de estafa económica">Cobro ilegal o sospecha de estafa económica</option>
                  <option value="Información falsa o fotos robadas de internet">Información falsa o fotos robadas de internet</option>
                  <option value="Venta encubierta de animales de raza">Venta encubierta de animales de raza</option>
                  <option value="Mascota ya no disponible o fallecida">Mascota ya no disponible o fallecida</option>
                  <option value="Otro motivo urgente">Otro motivo urgente</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Detalles adicionales (opcional):
                </label>
                <textarea
                  rows={3}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Explica qué irregularidad observaste..."
                  className="w-full text-xs p-2.5 rounded-xl bg-white border border-stone-300 text-stone-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 px-3 rounded-xl border border-stone-300 text-stone-700 text-xs font-medium hover:bg-stone-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs"
                >
                  Confirmar Denuncia (RF-25)
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
