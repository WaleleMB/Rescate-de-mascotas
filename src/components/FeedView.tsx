import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { PetCard } from './PetCard';
import { Pet } from '../types';
import { 
  Search, 
  Filter, 
  AlertCircle, 
  Sparkles, 
  SlidersHorizontal, 
  RotateCcw,
  Compass,
  Heart
} from 'lucide-react';

interface FeedViewProps {
  onOpenDetail: (pet: Pet) => void;
  onOpenAdopt: (pet: Pet) => void;
  onOpenReport: (pet: Pet) => void;
  onNavigateMap: () => void;
}

export const FeedView: React.FC<FeedViewProps> = ({
  onOpenDetail,
  onOpenAdopt,
  onOpenReport,
  onNavigateMap
}) => {
  const { pets, userLocation, calculateDistance } = useApp();

  // Filter states (RF-12)
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpecies, setSelectedSpecies] = useState<string>('all');
  const [selectedSize, setSelectedSize] = useState<string>('all');
  const [selectedGender, setSelectedGender] = useState<string>('all');
  const [filterUrgentOnly, setFilterUrgentOnly] = useState(false);
  const [filterChildFriendly, setFilterChildFriendly] = useState(false);
  const [filterDogFriendly, setFilterDogFriendly] = useState(false);
  const [filterCatFriendly, setFilterCatFriendly] = useState(false);
  const [sortByDistance, setSortByDistance] = useState(false);

  // RF-26: Exclude posts that accumulated 5 or more reports (auto-hidden)
  const visiblePets = useMemo(() => {
    return pets.filter(p => p.reportsCount < 5);
  }, [pets]);

  // Urgent cases (RF-11)
  const urgentPets = useMemo(() => {
    return visiblePets.filter(p => p.isUrgent && p.status === 'en_adopcion');
  }, [visiblePets]);

  // Filtered & sorted pets (RF-12 & RF-13)
  const filteredPets = useMemo(() => {
    return visiblePets.filter(pet => {
      // Search
      if (searchTerm) {
        const query = searchTerm.toLowerCase();
        const matchesName = pet.name.toLowerCase().includes(query);
        const matchesBreed = pet.breed.toLowerCase().includes(query);
        const matchesShelter = pet.shelterName.toLowerCase().includes(query);
        if (!matchesName && !matchesBreed && !matchesShelter) return false;
      }

      // Species
      if (selectedSpecies !== 'all' && pet.species !== selectedSpecies) return false;

      // Size
      if (selectedSize !== 'all' && pet.size !== selectedSize) return false;

      // Gender
      if (selectedGender !== 'all' && pet.gender !== selectedGender) return false;

      // Urgent
      if (filterUrgentOnly && !pet.isUrgent) return false;

      // Compatibility
      if (filterChildFriendly && !pet.compatibility.children) return false;
      if (filterDogFriendly && !pet.compatibility.dogs) return false;
      if (filterCatFriendly && !pet.compatibility.cats) return false;

      return true;
    }).sort((a, b) => {
      if (sortByDistance) {
        const distA = calculateDistance(a.location.lat, a.location.lng) ?? 9999;
        const distB = calculateDistance(b.location.lat, b.location.lng) ?? 9999;
        return distA - distB;
      }
      // Default: urgent first, then recent
      if (a.isUrgent && !b.isUrgent) return -1;
      if (!a.isUrgent && b.isUrgent) return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [
    visiblePets,
    searchTerm,
    selectedSpecies,
    selectedSize,
    selectedGender,
    filterUrgentOnly,
    filterChildFriendly,
    filterDogFriendly,
    filterCatFriendly,
    sortByDistance,
    calculateDistance
  ]);

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedSpecies('all');
    setSelectedSize('all');
    setSelectedGender('all');
    setFilterUrgentOnly(false);
    setFilterChildFriendly(false);
    setFilterDogFriendly(false);
    setFilterCatFriendly(false);
    setSortByDistance(false);
  };

  const hasActiveFilters = 
    searchTerm || 
    selectedSpecies !== 'all' || 
    selectedSize !== 'all' || 
    selectedGender !== 'all' || 
    filterUrgentOnly || 
    filterChildFriendly || 
    filterDogFriendly || 
    filterCatFriendly || 
    sortByDistance;

  return (
    <div className="space-y-8">
      {/* RF-11: Hero & Urgent Banner */}
      {urgentPets.length > 0 && (
        <section className="bg-gradient-to-r from-amber-900 via-rose-900 to-amber-950 rounded-3xl p-6 text-white shadow-lg relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center gap-2 text-rose-300 text-xs font-bold uppercase tracking-wider mb-2">
              <AlertCircle className="w-4 h-4 animate-bounce" />
              <span>Atención Prioritaria (RF-11)</span>
            </div>
            <h2 className="font-display text-2xl md:text-3xl font-bold">
              Casos Urgentes que Buscan Hogar Hoy
            </h2>
            <p className="text-white/80 text-xs md:text-sm max-w-xl mt-1">
              Animales rescatados en situación crítica o cuyos hogares de tránsito finalizan pronto. Cada adopción responsable salva una vida.
            </p>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {urgentPets.slice(0, 3).map(p => (
                <div 
                  key={p.id}
                  onClick={() => onOpenDetail(p)}
                  className="bg-white/10 hover:bg-white/15 backdrop-blur-md rounded-2xl p-3 border border-white/15 flex items-center gap-3 cursor-pointer transition-all"
                >
                  <img src={p.photos[0]} alt={p.name} className="w-14 h-14 rounded-xl object-cover" />
                  <div className="flex-1 min-w-0">
                    <span className="font-display font-bold text-white text-base block truncate">{p.name}</span>
                    <span className="text-[11px] text-amber-200 block truncate">{p.breed}</span>
                    <span className="text-[10px] text-white/70 block mt-0.5">{p.shelterName}</span>
                  </div>
                  <span className="text-xs font-semibold bg-rose-600 text-white px-2.5 py-1 rounded-lg shrink-0">
                    Ver caso
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* RF-12: Interactive Search & Filters Bar */}
      <section className="bg-white rounded-3xl p-5 border border-stone-200 shadow-xs space-y-4">
        {/* Search input + Quick Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              placeholder="Buscar por nombre de mascota, raza o nombre del refugio..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-xs pl-10 pr-4 py-3 rounded-2xl bg-stone-50 border border-stone-200 focus:outline-none focus:ring-2 focus:ring-amber-500 text-stone-800"
            />
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm('')} 
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-stone-400 hover:text-stone-600"
              >
                ×
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Sort by distance (RF-13) */}
            <button
              onClick={() => setSortByDistance(!sortByDistance)}
              className={`py-2.5 px-3.5 rounded-2xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                sortByDistance 
                  ? 'bg-amber-600 text-white shadow-xs' 
                  : 'bg-stone-100 hover:bg-stone-200/70 text-stone-700'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Más cercanos (RF-13)</span>
            </button>

            {/* Map shortcut */}
            <button
              onClick={onNavigateMap}
              className="py-2.5 px-3.5 rounded-2xl bg-stone-100 hover:bg-stone-200/70 text-stone-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <span>Ver Mapa</span>
            </button>

            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                title="Limpiar filtros"
                className="p-2.5 rounded-2xl border border-stone-200 hover:bg-stone-50 text-stone-500"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Filter Controls (RF-12) */}
        <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center gap-3 text-xs">
          {/* Species */}
          <div className="flex items-center gap-1">
            <span className="text-stone-400 text-[11px] font-semibold mr-1">Especie:</span>
            {['all', 'perro', 'gato', 'conejo'].map(sp => (
              <button
                key={sp}
                onClick={() => setSelectedSpecies(sp)}
                className={`px-3 py-1.5 rounded-xl capitalize font-medium transition-colors ${
                  selectedSpecies === sp 
                    ? 'bg-amber-600 text-white' 
                    : 'bg-stone-100 text-stone-600 hover:text-stone-900'
                }`}
              >
                {sp === 'all' ? 'Todos' : sp}
              </button>
            ))}
          </div>

          {/* Size */}
          <div className="flex items-center gap-1">
            <span className="text-stone-400 text-[11px] font-semibold mr-1">Tamaño:</span>
            {['all', 'pequeño', 'mediano', 'grande'].map(sz => (
              <button
                key={sz}
                onClick={() => setSelectedSize(sz)}
                className={`px-3 py-1.5 rounded-xl capitalize font-medium transition-colors ${
                  selectedSize === sz 
                    ? 'bg-amber-600 text-white' 
                    : 'bg-stone-100 text-stone-600 hover:text-stone-900'
                }`}
              >
                {sz === 'all' ? 'Todos' : sz}
              </button>
            ))}
          </div>

          {/* Gender */}
          <div className="flex items-center gap-1">
            <span className="text-stone-400 text-[11px] font-semibold mr-1">Sexo:</span>
            {['all', 'macho', 'hembra'].map(g => (
              <button
                key={g}
                onClick={() => setSelectedGender(g)}
                className={`px-3 py-1.5 rounded-xl capitalize font-medium transition-colors ${
                  selectedGender === g 
                    ? 'bg-amber-600 text-white' 
                    : 'bg-stone-100 text-stone-600 hover:text-stone-900'
                }`}
              >
                {g === 'all' ? 'Todos' : g}
              </button>
            ))}
          </div>
        </div>

        {/* Compatibility toggles */}
        <div className="pt-2 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-stone-400 text-[11px] font-semibold mr-1">Compatibilidad (RF-12):</span>
          
          <button
            onClick={() => setFilterChildFriendly(!filterChildFriendly)}
            className={`px-3 py-1 rounded-lg border transition-all ${
              filterChildFriendly 
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold' 
                : 'border-stone-200 text-stone-600'
            }`}
          >
            👶 Apto con Niños {filterChildFriendly && '✓'}
          </button>

          <button
            onClick={() => setFilterDogFriendly(!filterDogFriendly)}
            className={`px-3 py-1 rounded-lg border transition-all ${
              filterDogFriendly 
                ? 'bg-blue-50 border-blue-300 text-blue-800 font-semibold' 
                : 'border-stone-200 text-stone-600'
            }`}
          >
            🐶 Apto con otros Perros {filterDogFriendly && '✓'}
          </button>

          <button
            onClick={() => setFilterCatFriendly(!filterCatFriendly)}
            className={`px-3 py-1 rounded-lg border transition-all ${
              filterCatFriendly 
                ? 'bg-amber-50 border-amber-300 text-amber-800 font-semibold' 
                : 'border-stone-200 text-stone-600'
            }`}
          >
            🐱 Apto con Gatos {filterCatFriendly && '✓'}
          </button>

          <button
            onClick={() => setFilterUrgentOnly(!filterUrgentOnly)}
            className={`px-3 py-1 rounded-lg border transition-all ${
              filterUrgentOnly 
                ? 'bg-rose-50 border-rose-300 text-rose-800 font-semibold' 
                : 'border-stone-200 text-stone-600'
            }`}
          >
            🚨 Solo Casos Urgentes {filterUrgentOnly && '✓'}
          </button>
        </div>
      </section>

      {/* Results Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-2xl font-bold text-stone-900">
            Animales Listos para Adopción
          </h3>
          <p className="text-xs text-stone-500">
            Mostrando {filteredPets.length} compañeros rescatados {userLocation ? `con distancias calculadas desde ${userLocation.city || 'tu ubicación'}` : ''}
          </p>
        </div>

        {hasActiveFilters && (
          <span className="text-xs text-amber-700 font-semibold bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
            Filtros activos ({filteredPets.length} resultados)
          </span>
        )}
      </div>

      {/* Pets Grid */}
      {filteredPets.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-stone-200 space-y-3">
          <Sparkles className="w-10 h-10 text-stone-300 mx-auto" />
          <h4 className="font-display text-lg font-bold text-stone-800">
            No se encontraron mascotas con estos criterios
          </h4>
          <p className="text-xs text-stone-500 max-w-sm mx-auto">
            Prueba relajando algunos filtros de tamaño o compatibilidad para descubrir más rescates.
          </p>
          <button
            onClick={resetFilters}
            className="py-2 px-4 rounded-xl bg-stone-800 text-white text-xs font-semibold"
          >
            Restablecer todos los filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPets.map(pet => (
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
