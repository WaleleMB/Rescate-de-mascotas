import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  X, 
  Heart, 
  MapPin, 
  ShieldCheck, 
  Activity, 
  Syringe, 
  Scissors, 
  Pill, 
  Share2, 
  Flag, 
  MessageSquare,
  AlertCircle
} from 'lucide-react';
import { Pet } from '../types';

interface PetDetailModalProps {
  pet: Pet | null;
  onClose: () => void;
  onOpenAdopt: (pet: Pet) => void;
  onOpenReport: (pet: Pet) => void;
}

export const PetDetailModal: React.FC<PetDetailModalProps> = ({ pet, onClose, onOpenAdopt, onOpenReport }) => {
  const { isFavorite, toggleFavorite, calculateDistance, startChatWithShelter, currentUser } = useApp();
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  if (!pet) return null;

  const distance = calculateDistance(pet.location.lat, pet.location.lng);
  const favorited = isFavorite(pet.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs overflow-y-auto">
      <div 
        className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2 rounded-full bg-white/80 hover:bg-white text-stone-700 shadow-sm backdrop-blur-md transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Photos column */}
          <div className="bg-stone-100 p-4 flex flex-col justify-between">
            <div className="relative aspect-square rounded-2xl overflow-hidden shadow-xs bg-stone-200">
              <img
                src={pet.photos[activePhotoIdx] || pet.photos[0]}
                alt={pet.name}
                className="w-full h-full object-cover"
              />
              {pet.isUrgent && pet.status === 'en_adopcion' && (
                <div className="absolute top-3 left-3 bg-rose-600 text-white text-xs font-bold px-3 py-1 rounded-lg shadow-sm flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> Caso Urgente
                </div>
              )}
            </div>

            {/* Gallery thumbnails */}
            {pet.photos.length > 1 && (
              <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
                {pet.photos.map((ph, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActivePhotoIdx(idx)}
                    className={`relative w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                      activePhotoIdx === idx ? 'border-amber-600 scale-105' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={ph} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* Shelter mini-card */}
            <div className="mt-4 p-3 bg-white rounded-2xl border border-stone-200/80">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <h4 className="text-xs font-semibold text-stone-900">{pet.shelterName}</h4>
                  <p className="text-[11px] text-stone-500">{pet.location.address}</p>
                </div>
              </div>
              {distance !== null && (
                <div className="mt-2 text-xs text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg font-medium flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> Distancia calculada: {distance} km
                </div>
              )}
            </div>
          </div>

          {/* Details & Medical History Column */}
          <div className="p-6 flex flex-col justify-between max-h-[80vh] overflow-y-auto">
            <div>
              {/* Header */}
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="font-display text-2xl font-bold text-stone-900">{pet.name}</h2>
                  <p className="text-xs text-stone-500 capitalize">
                    {pet.species} · {pet.breed} · {pet.gender === 'macho' ? 'Macho' : 'Hembra'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => toggleFavorite(pet.id)}
                    className={`p-2.5 rounded-full border transition-colors ${
                      favorited ? 'bg-rose-50 border-rose-200 text-rose-600' : 'border-stone-200 text-stone-500 hover:text-rose-500'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${favorited ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    onClick={() => onOpenReport(pet)}
                    title="Reportar"
                    className="p-2.5 rounded-full border border-stone-200 text-stone-400 hover:text-rose-600 transition-colors"
                  >
                    <Flag className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Story */}
              <div className="mt-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-1">Historia & Carácter</h4>
                <p className="text-sm text-stone-700 leading-relaxed bg-amber-50/40 p-3 rounded-xl border border-amber-100/60">
                  {pet.description}
                </p>
              </div>

              {/* Temperament Tags */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {pet.temperament.map((temp, i) => (
                  <span key={i} className="px-2.5 py-1 text-xs font-medium bg-stone-100 text-stone-700 rounded-lg">
                    ✨ {temp}
                  </span>
                ))}
              </div>

              {/* RF-7: Historial Médico Flexible */}
              <div className="mt-5">
                <div className="flex items-center gap-1.5 text-stone-900 font-semibold text-sm mb-2.5">
                  <Activity className="w-4 h-4 text-emerald-600" />
                  <span>Historial Médico & Cuidados (RF-7)</span>
                </div>

                <div className="space-y-2 text-xs">
                  {/* Castration Block */}
                  <div className="flex items-center justify-between p-2.5 bg-stone-50 rounded-xl border border-stone-200/60">
                    <div className="flex items-center gap-2">
                      <Scissors className="w-4 h-4 text-stone-500" />
                      <span className="font-medium text-stone-800">Castración / Esterilización</span>
                    </div>
                    <span className={`font-semibold ${pet.medicalHistory.castrated ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {pet.medicalHistory.castrated 
                        ? `Sí ${pet.medicalHistory.castrationDate ? `(${pet.medicalHistory.castrationDate})` : '✓'}`
                        : 'Pendiente'}
                    </span>
                  </div>

                  {/* Deworming Block */}
                  <div className="flex items-center justify-between p-2.5 bg-stone-50 rounded-xl border border-stone-200/60">
                    <div className="flex items-center gap-2">
                      <Pill className="w-4 h-4 text-stone-500" />
                      <span className="font-medium text-stone-800">Desparasitación</span>
                    </div>
                    <span className={`font-semibold ${pet.medicalHistory.dewormed ? 'text-emerald-700' : 'text-stone-500'}`}>
                      {pet.medicalHistory.dewormed 
                        ? `Al día ${pet.medicalHistory.dewormingDate ? `(${pet.medicalHistory.dewormingDate})` : '✓'}`
                        : 'No registrada'}
                    </span>
                  </div>

                  {/* Vaccines Block */}
                  <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-200/60">
                    <div className="flex items-center gap-2 mb-1.5">
                      <Syringe className="w-4 h-4 text-stone-500" />
                      <span className="font-medium text-stone-800">Plan de Vacunación Registrado:</span>
                    </div>
                    {pet.medicalHistory.vaccines && pet.medicalHistory.vaccines.length > 0 ? (
                      <div className="space-y-1 pl-6">
                        {pet.medicalHistory.vaccines.map((v, i) => (
                          <div key={i} className="flex justify-between text-stone-600">
                            <span>• {v.name}</span>
                            <span className="text-stone-400 font-mono text-[11px]">{v.date}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-stone-400 pl-6 italic">Sin vacunas registradas aún</p>
                    )}
                  </div>

                  {/* Current treatments */}
                  {pet.medicalHistory.currentTreatments && pet.medicalHistory.currentTreatments.length > 0 && (
                    <div className="p-2.5 bg-amber-50/70 rounded-xl border border-amber-200/60">
                      <span className="font-medium text-amber-900 block mb-1">Tratamientos o Cuidados Especiales:</span>
                      <ul className="list-disc list-inside text-amber-800 space-y-0.5">
                        {pet.medicalHistory.currentTreatments.map((tr, i) => (
                          <li key={i}>{tr}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="mt-6 pt-4 border-t border-stone-200 flex items-center gap-3">
              {pet.status === 'en_adopcion' ? (
                <button
                  onClick={() => {
                    onClose();
                    onOpenAdopt(pet);
                  }}
                  className="flex-1 py-3 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm shadow-sm transition-colors text-center"
                >
                  Postularme para Adoptar
                </button>
              ) : (
                <div className="flex-1 py-3 px-4 rounded-xl bg-stone-100 text-stone-600 text-center text-sm font-semibold">
                  Mascota {pet.status === 'en_proceso' ? 'en proceso de adopción' : 'adoptada'}
                </div>
              )}

              {currentUser.role === 'adoptante' && (
                <button
                  onClick={() => {
                    onClose();
                    startChatWithShelter(pet);
                  }}
                  className="py-3 px-4 rounded-xl border border-stone-300 hover:bg-stone-50 text-stone-700 font-semibold text-sm flex items-center gap-2 transition-colors"
                >
                  <MessageSquare className="w-4 h-4 text-amber-600" />
                  <span>Mensaje</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
