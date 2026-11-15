import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Heart,
  MapPin,
  AlertCircle,
  MessageSquare,
  Flag,
  ShieldCheck,
  CheckCircle2,
  PawPrint
} from 'lucide-react';
import { Pet } from '../types';

interface PetCardProps {
  pet: Pet;
  onOpenDetail: (pet: Pet) => void;
  onOpenAdopt: (pet: Pet) => void;
  onOpenReport: (pet: Pet) => void;
}

export const PetCard: React.FC<PetCardProps> = ({ pet, onOpenDetail, onOpenAdopt, onOpenReport }) => {
  const { isFavorite, toggleFavorite, calculateDistance, startChatWithShelter, currentUser, setAuthModalOpen } = useApp();
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  const distance = calculateDistance(pet.location.lat, pet.location.lng);
  const favorited = isFavorite(pet.id);
  const primaryPhoto = pet.photos && pet.photos[0] ? pet.photos[0] : '';

  const statusStyles = {
    en_adopcion: { label: 'En Adopción', dot: 'bg-emerald-500', text: 'text-emerald-800' },
    en_proceso: { label: 'En Proceso', dot: 'bg-amber-500', text: 'text-amber-800' },
    adoptado: { label: 'Adoptado', dot: 'bg-stone-400', text: 'text-stone-600' }
  }[pet.status];

  const ageString = pet.ageYears > 0
    ? `${pet.ageYears} ${pet.ageYears === 1 ? 'año' : 'años'}`
    : `${pet.ageMonths} meses`;

  return (
    <article className="group relative flex flex-col bg-white rounded-3xl border border-stone-200/90 overflow-hidden shadow-xs hover:shadow-xl hover:-translate-y-1 hover:border-stone-300 transition-all duration-300">
      {/* Image container */}
      <div
        onClick={() => onOpenDetail(pet)}
        className="relative aspect-4/3 overflow-hidden bg-stone-100 cursor-pointer"
      >
        {primaryPhoto && !imageError ? (
          <img
            src={primaryPhoto}
            alt={pet.name}
            referrerPolicy="no-referrer"
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageError(true)}
            className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-[#FAF7F2] to-[#F3EFE8] flex flex-col items-center justify-center text-stone-400 gap-1">
            <PawPrint className="w-8 h-8 text-stone-300" />
            <span className="text-[11px] font-medium text-stone-400">{pet.name}</span>
          </div>
        )}

        {/* Favorite Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(pet.id);
          }}
          aria-label={favorited ? 'Quitar de favoritos' : 'Guardar en favoritos'}
          className={`absolute top-3.5 right-3.5 p-2.5 rounded-full backdrop-blur-md transition-all active:scale-90 cursor-pointer ${
            favorited
              ? 'bg-[#C85A32] text-white shadow-md shadow-[#C85A32]/30'
              : 'bg-white/90 text-stone-700 hover:text-[#C85A32] hover:bg-white shadow-xs'
          }`}
        >
          <Heart className={`w-4 h-4 ${favorited ? 'fill-current' : ''}`} />
        </button>

        {/* Top Badges */}
        <div className="absolute top-3.5 left-3.5 flex flex-col gap-1.5 items-start">
          {pet.isUrgent && pet.status === 'en_adopcion' && (
            <span className="inline-flex items-center gap-1 px-3 py-1 text-xs font-bold rounded-xl bg-[#C85A32] text-white shadow-md shadow-[#C85A32]/30">
              <AlertCircle className="w-3.5 h-3.5" /> Caso Urgente
            </span>
          )}

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-stone-900/80 backdrop-blur-md text-white text-[11px] font-semibold">
            <span className={`w-2 h-2 rounded-full ${statusStyles.dot}`} />
            <span>{statusStyles.label}</span>
          </div>
        </div>

        {/* Distance Badge */}
        {distance !== null && (
          <div className="absolute bottom-3.5 left-3.5 inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-xl bg-stone-900/80 text-stone-100 backdrop-blur-xs">
            <MapPin className="w-3 h-3 text-amber-300" />
            <span>a {distance} km</span>
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="flex-1 p-5 flex flex-col justify-between">
        <div>
          {/* Header */}
          <div className="flex items-baseline justify-between gap-2">
            <h3
              onClick={() => onOpenDetail(pet)}
              className="font-serif text-2xl font-bold text-stone-900 cursor-pointer hover:text-[#C85A32] transition-colors"
            >
              {pet.name}
            </h3>
            <span className="text-xs font-semibold text-stone-500">
              {pet.gender === 'macho' ? 'Macho' : 'Hembra'}
            </span>
          </div>

          {/* Clean Unboxed Metadata with Typographic Separators */}
          <div className="mt-1 flex items-center flex-wrap gap-1 text-xs text-stone-600 font-medium">
            <span className="capitalize">{pet.species}</span>
            <span aria-hidden="true" className="text-stone-300">·</span>
            <span>{pet.breed}</span>
            <span aria-hidden="true" className="text-stone-300">·</span>
            <span>{ageString}</span>
            <span aria-hidden="true" className="text-stone-300">·</span>
            <span className="capitalize">{pet.size}</span>
          </div>

          {/* Quick Veterinary & Energy Checklist */}
          <div className="mt-3.5 py-2 px-3 rounded-2xl bg-[#FAF7F2] border border-stone-200/80 text-[11px] text-stone-700 flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{pet.medicalHistory.castrated ? 'Castrado' : 'No castrado'}</span>
              <span aria-hidden="true" className="text-stone-300">·</span>
              <span>{pet.medicalHistory.vaccines?.length ? `${pet.medicalHistory.vaccines.length} vacunas` : 'Sin vacunas'}</span>
            </div>
            <span className="text-stone-500 text-[11px]">Energía: <strong className="text-stone-800">{pet.energyLevel}</strong></span>
          </div>

          {/* Compatibility */}
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-stone-500">
            <span className="text-stone-400 font-semibold">Apto con:</span>
            <div className="flex items-center gap-1 text-stone-800 font-semibold">
              {pet.compatibility.children && <span>Niños</span>}
              {pet.compatibility.children && (pet.compatibility.dogs || pet.compatibility.cats) && <span className="text-stone-300">/</span>}
              {pet.compatibility.dogs && <span>Perros</span>}
              {pet.compatibility.dogs && pet.compatibility.cats && <span className="text-stone-300">/</span>}
              {pet.compatibility.cats && <span>Gatos</span>}
              {!pet.compatibility.children && !pet.compatibility.dogs && !pet.compatibility.cats && (
                <span className="text-stone-400 font-medium italic">Hogar sin otras mascotas</span>
              )}
            </div>
          </div>

          {/* Shelter name & Report button */}
          <div className="mt-3.5 pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
            <div className="flex items-center gap-1.5 truncate">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="truncate font-semibold text-stone-800">{pet.shelterName}</span>
            </div>
            <button
              onClick={() => onOpenReport(pet)}
              title="Reportar publicación"
              className="text-stone-400 hover:text-rose-600 transition-colors p-1 cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-4 pt-2 flex items-center gap-2">
          <button
            onClick={() => onOpenDetail(pet)}
            className="flex-1 py-2.5 px-3 text-xs font-semibold rounded-2xl border border-stone-300/80 bg-white hover:bg-[#F3EFE8] text-stone-800 transition-colors text-center cursor-pointer"
          >
            Ficha Médica
          </button>

          {pet.status === 'en_adopcion' && (
            <button
              onClick={() => {
                if (!currentUser) {
                  setAuthModalOpen(true);
                  return;
                }
                onOpenAdopt(pet);
              }}
              className="flex-1 py-2.5 px-3 text-xs font-semibold rounded-2xl bg-[#C85A32] hover:bg-[#B34E27] text-white shadow-xs active:scale-95 transition-all text-center cursor-pointer"
            >
              Postularme
            </button>
          )}

          {currentUser?.role === 'adoptante' && (
            <button
              onClick={() => startChatWithShelter(pet)}
              title="Chatear con el refugio"
              className="p-2.5 rounded-2xl border border-stone-200 bg-[#FAF7F2] text-stone-700 hover:bg-[#F3EFE8] transition-colors cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
