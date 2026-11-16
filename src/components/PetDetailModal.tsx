import React, { useState, useEffect } from 'react';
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
  Flag,
  MessageSquare,
  AlertCircle,
  PawPrint
} from 'lucide-react';
import { Pet } from '../types';

interface PetDetailModalProps {
  pet: Pet | null;
  onClose: () => void;
  onOpenAdopt: (pet: Pet) => void;
  onOpenReport: (pet: Pet) => void;
  onStartChat?: () => void;
}

export const PetDetailModal: React.FC<PetDetailModalProps> = ({ pet, onClose, onOpenAdopt, onOpenReport, onStartChat }) => {
  const { isFavorite, toggleFavorite, calculateDistance, startChatWithShelter, currentUser, incrementPetView, setAuthModalOpen } = useApp();
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  useEffect(() => {
    if (pet?.id) {
      setActivePhotoIdx(0);
      incrementPetView(pet.id);
    }
  }, [pet?.id]);

  if (!pet) return null;

  const distance = calculateDistance(pet.location.lat, pet.location.lng);
  const favorited = isFavorite(pet.id);
  const activePhoto = pet.photos[activePhotoIdx] || pet.photos[0] || '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs overflow-y-auto">
      <div
        className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-[#e8e2d5] overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2.5 rounded-full bg-white/90 hover:bg-white text-stone-700 shadow-xs backdrop-blur-md transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Photos column */}
          <div className="bg-[#f7f4ee] p-5 flex flex-col justify-between border-r border-[#ece6d9]">
            <div>
              <div className="relative aspect-square rounded-2xl overflow-hidden shadow-xs bg-stone-200">
                {activePhoto ? (
                  <img
                    src={activePhoto}
                    alt={pet.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-[#FAF7F2] flex flex-col items-center justify-center text-stone-400">
                    <PawPrint className="w-10 h-10 text-stone-300" />
                    <span className="text-xs mt-1">{pet.name}</span>
                  </div>
                )}
                {pet.isUrgent && pet.status === 'en_adopcion' && (
                  <div className="absolute top-3 left-3 bg-[#b83824] text-white text-xs font-bold px-3 py-1 rounded-lg shadow-sm flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> Caso Urgente
                  </div>
                )}
              </div>

              {pet.photos.length > 1 && (
                <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
                  {pet.photos.map((ph, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActivePhotoIdx(idx)}
                      className={`relative w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                        activePhotoIdx === idx ? 'border-[#c85a32] scale-105 shadow-xs' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={ph} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Shelter mini-card */}
            <div className="mt-4 p-3.5 bg-white rounded-2xl border border-[#e8e2d5] shadow-2xs">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#246135] shrink-0" />
                <div>
                  <h4 className="text-xs font-bold text-stone-900">{pet.shelterName}</h4>
                  <p className="text-[11px] text-stone-500">{pet.location.address || 'Ubicación registrada'}</p>
                </div>
              </div>
              {distance !== null && (
                <div className="mt-2 text-xs text-[#8c3629] bg-[#fdf2ee] px-2.5 py-1 rounded-lg font-medium flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#c85a32]" /> Distancia calculada: {distance} km
                </div>
              )}
            </div>
          </div>

          {/* Details & Medical Passport Column */}
          <div className="p-6 flex flex-col justify-between max-h-[85vh] overflow-y-auto">
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="font-serif text-3xl font-bold text-stone-900">{pet.name}</h2>
                  <p className="text-xs text-stone-500 capitalize mt-0.5">
                    {pet.species} · {pet.breed} · {pet.gender === 'macho' ? 'Macho' : 'Hembra'} · {pet.ageYears} años
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => toggleFavorite(pet.id)}
                    className={`p-2.5 rounded-full border transition-colors cursor-pointer ${
                      favorited ? 'bg-[#fdf2ee] border-[#f5d0c2] text-[#c85a32]' : 'border-stone-200 text-stone-500 hover:text-[#c85a32]'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${favorited ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    onClick={() => onOpenReport(pet)}
                    title="Reportar"
                    className="p-2.5 rounded-full border border-stone-200 text-stone-400 hover:text-rose-600 transition-colors cursor-pointer"
                  >
                    <Flag className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="mt-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block mb-1">Historia del Rescate</span>
                <p className="text-xs sm:text-sm text-stone-700 leading-relaxed bg-[#faf7f2] p-3.5 rounded-2xl border border-[#ece6d9]">
                  {pet.description}
                </p>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {pet.temperament.map((temp, i) => (
                  <span key={i} className="px-2.5 py-1 text-xs font-medium bg-[#f0ebd9] text-stone-800 rounded-lg">
                    {temp}
                  </span>
                ))}
              </div>

              <div className="mt-5">
                <div className="flex items-center gap-1.5 text-stone-900 font-semibold text-xs uppercase tracking-wider mb-2.5">
                  <Activity className="w-4 h-4 text-[#246135]" />
                  <span>Pasaporte Sanitario & Cuidados</span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between p-2.5 bg-[#faf7f2] rounded-xl border border-[#ece6d9]">
                    <div className="flex items-center gap-2">
                      <Scissors className="w-4 h-4 text-stone-500" />
                      <span className="font-medium text-stone-800">Castración / Esterilización</span>
                    </div>
                    <span className={`font-semibold ${pet.medicalHistory.castrated ? 'text-emerald-800' : 'text-[#8c3629]'}`}>
                      {pet.medicalHistory.castrated
                        ? `Sí ${pet.medicalHistory.castrationDate ? `(${pet.medicalHistory.castrationDate})` : '✓'}`
                        : 'Pendiente'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 bg-[#faf7f2] rounded-xl border border-[#ece6d9]">
                    <div className="flex items-center gap-2">
                      <Pill className="w-4 h-4 text-stone-500" />
                      <span className="font-medium text-stone-800">Desparasitación</span>
                    </div>
                    <span className={`font-semibold ${pet.medicalHistory.dewormed ? 'text-emerald-800' : 'text-stone-500'}`}>
                      {pet.medicalHistory.dewormed
                        ? `Al día ${pet.medicalHistory.dewormingDate ? `(${pet.medicalHistory.dewormingDate})` : '✓'}`
                        : 'No registrada'}
                    </span>
                  </div>

                  <div className="p-2.5 bg-[#faf7f2] rounded-xl border border-[#ece6d9]">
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

                  {pet.medicalHistory.currentTreatments && pet.medicalHistory.currentTreatments.length > 0 && (
                    <div className="p-2.5 bg-[#fdf2ee] rounded-xl border border-[#f5d0c2]">
                      <span className="font-medium text-[#8c3629] block mb-1">Tratamientos o Cuidados Especiales:</span>
                      <ul className="list-disc list-inside text-[#8c3629] space-y-0.5">
                        {pet.medicalHistory.currentTreatments.map((tr, i) => (
                          <li key={i}>{tr}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#ece6d9] flex items-center gap-3">
              {pet.status === 'en_adopcion' ? (
                <button
                  onClick={() => {
                    onClose();
                    if (!currentUser) {
                      setAuthModalOpen(true);
                      return;
                    }
                    onOpenAdopt(pet);
                  }}
                  className="flex-1 py-3 px-4 rounded-xl bg-[#c85a32] hover:bg-[#b04d28] text-white font-semibold text-xs shadow-xs transition-colors text-center cursor-pointer"
                >
                  Postularme para Adoptar
                </button>
              ) : (
                <div className="flex-1 py-3 px-4 rounded-xl bg-stone-100 text-stone-600 text-center text-xs font-semibold">
                  Mascota {pet.status === 'en_proceso' ? 'en proceso de adopción' : 'adoptada'}
                </div>
              )}

              {(!currentUser || currentUser.id !== pet.shelterId) && (
                <button
                  onClick={async () => {
                    if (!currentUser) {
                      onClose();
                      setAuthModalOpen(true);
                      return;
                    }
                    const chId = await startChatWithShelter(pet);
                    onClose();
                    if (chId) onStartChat?.();
                  }}
                  className="py-3 px-4 rounded-xl border border-stone-300 hover:bg-[#faf7f2] text-stone-700 font-semibold text-xs flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4 text-[#c85a32]" />
                  <span>Mensaje al Refugio</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
