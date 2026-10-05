import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Heart, 
  MapPin, 
  AlertCircle, 
  MessageSquare, 
  Share2, 
  Flag, 
  CheckCircle2, 
  ShieldCheck,
  Calendar,
  Sparkles
} from 'lucide-react';
import { Pet } from '../types';

interface PetCardProps {
  pet: Pet;
  onOpenDetail: (pet: Pet) => void;
  onOpenAdopt: (pet: Pet) => void;
  onOpenReport: (pet: Pet) => void;
}

export const PetCard: React.FC<PetCardProps> = ({ pet, onOpenDetail, onOpenAdopt, onOpenReport }) => {
  const { isFavorite, toggleFavorite, calculateDistance, startChatWithShelter, currentUser } = useApp();
  const [imageLoaded, setImageLoaded] = useState(false);

  const distance = calculateDistance(pet.location.lat, pet.location.lng);
  const favorited = isFavorite(pet.id);

  // Status badge styling
  const statusConfig = {
    en_adopcion: { label: 'En Adopción', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    en_proceso: { label: 'En Proceso', bg: 'bg-amber-50 text-amber-700 border-amber-200' },
    adoptado: { label: '¡Adoptado!', bg: 'bg-stone-100 text-stone-600 border-stone-200' }
  }[pet.status];

  return (
    <article className="group relative flex flex-col bg-white rounded-2xl border border-stone-200/80 overflow-hidden shadow-xs hover:shadow-md transition-all duration-300">
      {/* Image container */}
      <div className="relative aspect-4/3 overflow-hidden bg-stone-100">
        <img
          src={pet.photos[0] || 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=80'}
          alt={pet.name}
          onLoad={() => setImageLoaded(true)}
          className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
            imageLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Favorite Button (RF-24) */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(pet.id);
          }}
          aria-label={favorited ? "Quitar de favoritos" : "Guardar en favoritos"}
          className={`absolute top-3 right-3 p-2.5 rounded-full backdrop-blur-md transition-transform active:scale-90 ${
            favorited
              ? 'bg-rose-500 text-white shadow-sm'
              : 'bg-white/85 text-stone-600 hover:text-rose-500 hover:bg-white shadow-xs'
          }`}
        >
          <Heart className={`w-4 h-4 ${favorited ? 'fill-current' : ''}`} />
        </button>

        {/* Urgent tag or Status tag */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start">
          {pet.isUrgent && pet.status === 'en_adopcion' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md bg-rose-600 text-white shadow-sm">
              <AlertCircle className="w-3.5 h-3.5" /> Caso Urgente
            </span>
          )}
          <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-md border ${statusConfig.bg}`}>
            {statusConfig.label}
          </span>
        </div>

        {/* Distance Badge (RF-13) */}
        {distance !== null && (
          <div className="absolute bottom-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-stone-900/75 text-white backdrop-blur-xs">
            <MapPin className="w-3 h-3 text-amber-400" />
            <span>a {distance} km</span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 p-4 flex flex-col justify-between">
        <div>
          {/* Header */}
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 
                onClick={() => onOpenDetail(pet)}
                className="font-display text-xl font-bold text-stone-900 cursor-pointer hover:text-amber-700 transition-colors"
              >
                {pet.name}
              </h3>
              <p className="text-xs text-stone-500 capitalize">
                {pet.species} · {pet.breed}
              </p>
            </div>
            <span className="text-xs font-medium text-stone-600 bg-stone-100 px-2 py-1 rounded-md">
              {pet.gender === 'macho' ? '♂ Macho' : '♀ Hembra'}
            </span>
          </div>

          {/* Quick Info Grid */}
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-stone-600 bg-stone-50/80 p-2.5 rounded-xl border border-stone-100">
            <div>
              <span className="text-stone-400 block">Edad:</span>
              <span className="font-semibold text-stone-800">
                {pet.ageYears > 0 ? `${pet.ageYears} a` : ''} {pet.ageMonths > 0 ? `${pet.ageMonths} m` : ''}
              </span>
            </div>
            <div>
              <span className="text-stone-400 block">Tamaño:</span>
              <span className="font-semibold text-stone-800 capitalize">{pet.size}</span>
            </div>
            <div>
              <span className="text-stone-400 block">Energía:</span>
              <span className="font-semibold text-stone-800">{pet.energyLevel}</span>
            </div>
            <div>
              <span className="text-stone-400 block">Castrado:</span>
              <span className="font-semibold text-stone-800">
                {pet.medicalHistory.castrated ? 'Sí ✓' : 'No'}
              </span>
            </div>
          </div>

          {/* Compatibility hints */}
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-stone-500">
            <span className="text-stone-400">Apto con:</span>
            {pet.compatibility.children && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-medium">Niños</span>
            )}
            {pet.compatibility.dogs && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-medium">Perros</span>
            )}
            {pet.compatibility.cats && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 font-medium">Gatos</span>
            )}
            {!pet.compatibility.children && !pet.compatibility.dogs && !pet.compatibility.cats && (
              <span className="text-stone-400 italic">Hogar único</span>
            )}
          </div>

          {/* Shelter name */}
          <div className="mt-2.5 pt-2 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
            <div className="flex items-center gap-1 truncate">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate font-medium text-stone-700">{pet.shelterName}</span>
            </div>
            <button
              onClick={() => onOpenReport(pet)}
              title="Reportar publicación sospechosa"
              className="text-stone-400 hover:text-rose-600 transition-colors p-1"
            >
              <Flag className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-4 pt-2 flex items-center gap-2">
          <button
            onClick={() => onOpenDetail(pet)}
            className="flex-1 py-2 px-3 text-xs font-semibold rounded-xl border border-stone-300 text-stone-700 hover:bg-stone-50 transition-colors"
          >
            Ficha Médica
          </button>

          {pet.status === 'en_adopcion' && (
            <button
              onClick={() => onOpenAdopt(pet)}
              className="flex-1 py-2 px-3 text-xs font-semibold rounded-xl bg-amber-600 hover:bg-amber-700 text-white shadow-xs transition-colors"
            >
              Postularme
            </button>
          )}

          {currentUser.role === 'adoptante' && (
            <button
              onClick={() => startChatWithShelter(pet)}
              title="Chatear con el refugio"
              className="p-2 rounded-xl border border-stone-200 text-stone-600 hover:text-amber-700 hover:bg-amber-50/50 transition-colors"
            >
              <MessageSquare className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
