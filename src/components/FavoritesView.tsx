import React from 'react';
import { useApp } from '../context/AppContext';
import { Heart, WifiOff, Sparkles, MapPin, ArrowRight } from 'lucide-react';
import { PetCard } from './PetCard';
import { Pet } from '../types';

interface FavoritesViewProps {
  onOpenDetail: (pet: Pet) => void;
  onOpenAdopt: (pet: Pet) => void;
  onOpenReport: (pet: Pet) => void;
  onNavigateFeed: () => void;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  onOpenDetail,
  onOpenAdopt,
  onOpenReport,
  onNavigateFeed
}) => {
  const { pets, favorites, clearFavorites } = useApp();

  const favoritePets = pets.filter(p => favorites.includes(p.id));

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-2xl font-bold text-stone-900">
              Mascotas Favoritas ({favoritePets.length})
            </h2>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
              <Heart className="w-3 h-3 text-rose-500 fill-current" /> Guardadas en favoritos
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            Realiza un seguimiento cercano de su proceso de adopción.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {favorites.length > 0 && (
            <button
              type="button"
              onClick={clearFavorites}
              className="px-3.5 py-2 rounded-2xl border border-stone-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-stone-600 text-xs font-semibold transition-colors cursor-pointer"
            >
              Limpiar favoritos
            </button>
          )}
          {/* Offline Cache Indicator (RF-29) */}
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-stone-100 text-stone-700 text-xs border border-stone-200">
            <WifiOff className="w-4 h-4 text-stone-500" />
            <span>
              <strong>Caché Offline:</strong> Accesibles sin internet
            </span>
          </div>
        </div>
      </div>

      {favoritePets.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-stone-200 space-y-3">
          <div className="w-16 h-16 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mx-auto">
            <Heart className="w-8 h-8" />
          </div>
          <h3 className="font-display text-xl font-bold text-stone-900">
            Aún no has guardado favoritos
          </h3>
          <p className="text-xs text-stone-500 max-w-sm mx-auto">
            Haz clic en el corazón de cualquier animal en adopción para guardarlo en tu lista y tenerlo siempre a mano, incluso sin conexión.
          </p>
          <div className="pt-2">
            <button
              onClick={onNavigateFeed}
              className="py-2.5 px-5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs inline-flex items-center gap-1.5 shadow-xs"
            >
              <span>Explorar Animales en Adopción</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {favoritePets.map(pet => (
            <PetCard
              key={pet.id}
              pet={pet}
              onOpenDetail={onOpenDetail}
              onOpenAdopt={onOpenAdopt}
              onOpenReport={onOpenReport}
            />
          ))}
        </div>
      )}
    </div>
  );
};
