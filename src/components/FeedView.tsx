import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { PetCard } from './PetCard';
import { Pet } from '../types';
import heroRescuedPetsImg from '../assets/images/hero_rescued_pets_1793501746053.jpg';
import adoptionHappyFamilyImg from '../assets/images/adoption_happy_family_1793501746410.jpg';
import shelterVolunteerCareImg from '../assets/images/shelter_volunteer_care_1793501748965.jpg';
import {
  Search,
  RotateCcw,
  Compass,
  Heart,
  LayoutGrid,
  List,
  ShieldCheck,
  MapPin,
  ArrowRight,
  AlertCircle,
  PawPrint
} from 'lucide-react';

interface FeedViewProps {
  onOpenDetail: (pet: Pet) => void;
  onOpenAdopt: (pet: Pet) => void;
  onOpenReport: (pet: Pet) => void;
  onNavigateMap: () => void;
  onNavigateStories?: () => void;
}

export const FeedView: React.FC<FeedViewProps> = ({
  onOpenDetail,
  onOpenAdopt,
  onOpenReport,
  onNavigateMap,
  onNavigateStories
}) => {
  const { pets, shelters, successStories, userLocation, calculateDistance } = useApp();

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpecies, setSelectedSpecies] = useState<string>('all');
  const [selectedSize, setSelectedSize] = useState<string>('all');
  const [selectedGender, setSelectedGender] = useState<string>('all');
  const [filterUrgentOnly, setFilterUrgentOnly] = useState(false);
  const [filterChildFriendly, setFilterChildFriendly] = useState(false);
  const [filterDogFriendly, setFilterDogFriendly] = useState(false);
  const [filterCatFriendly, setFilterCatFriendly] = useState(false);
  const [sortByDistance, setSortByDistance] = useState(false);

  // Layout view mode: Grid vs List
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Exclude posts that accumulated 5 or more reports (auto-hidden)
  const visiblePets = useMemo(() => {
    return pets.filter(p => p.reportsCount < 5);
  }, [pets]);

  // Dynamic live metrics computed directly from Firestore collections
  const metrics = useMemo(() => {
    const total = visiblePets.length;
    const adoptable = visiblePets.filter(p => p.status === 'en_adopcion').length;
    const adopted = visiblePets.filter(p => p.status === 'adoptado').length;
    const vetReadyCount = visiblePets.filter(
      p => p.medicalHistory?.castrated || (p.medicalHistory?.vaccines?.length || 0) > 0
    ).length;
    const vetPercent = total > 0 ? Math.round((vetReadyCount / total) * 100) : 0;

    return {
      total,
      adoptable,
      adopted,
      sheltersCount: shelters.length,
      vetPercent
    };
  }, [visiblePets, shelters.length]);

  // Urgent cases
  const urgentPets = useMemo(() => {
    return visiblePets.filter(p => p.isUrgent && p.status === 'en_adopcion');
  }, [visiblePets]);

  // Filtered & sorted pets
  const filteredPets = useMemo(() => {
    return visiblePets
      .filter(pet => {
        if (searchTerm) {
          const query = searchTerm.toLowerCase();
          const matchesName = pet.name.toLowerCase().includes(query);
          const matchesBreed = pet.breed.toLowerCase().includes(query);
          const matchesShelter = pet.shelterName.toLowerCase().includes(query);
          if (!matchesName && !matchesBreed && !matchesShelter) return false;
        }

        if (selectedSpecies !== 'all' && pet.species !== selectedSpecies) return false;
        if (selectedSize !== 'all' && pet.size !== selectedSize) return false;
        if (selectedGender !== 'all' && pet.gender !== selectedGender) return false;
        if (filterUrgentOnly && !pet.isUrgent) return false;
        if (filterChildFriendly && !pet.compatibility.children) return false;
        if (filterDogFriendly && !pet.compatibility.dogs) return false;
        if (filterCatFriendly && !pet.compatibility.cats) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortByDistance) {
          const distA = calculateDistance(a.location.lat, a.location.lng) ?? 9999;
          const distB = calculateDistance(b.location.lat, b.location.lng) ?? 9999;
          return distA - distB;
        }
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

  const scrollToCatalog = () => {
    const el = document.getElementById('catalogo-adopciones');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const featuredStory = successStories[0] || null;

  return (
    <div className="space-y-12">
      {/* Animal Shelter Hero Banner */}
      <section className="bg-white rounded-3xl border border-stone-200/90 p-6 md:p-10 lg:p-12 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Editorial Headline & Actions */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#C85A32] tracking-wider uppercase">
              <span>Refugio & Rescate Comunitario</span>
              <span aria-hidden="true">·</span>
              <span>Adopción Responsable</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold text-stone-900 leading-[1.18] tracking-tight">
              Dales una segunda oportunidad y encontrá a tu compañero de vida.
            </h1>

            <p className="text-stone-600 text-sm md:text-base leading-relaxed max-w-xl">
              Brindamos cobijo, atención veterinaria garantizada y una red segura para conectar a familias comprometidas con animales rescatados en situación de vulnerabilidad.
            </p>

            {/* Primary Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={scrollToCatalog}
                className="py-3 px-6 rounded-2xl bg-[#C85A32] hover:bg-[#B34E27] text-white text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer"
              >
                Ver Mascotas Disponibles
              </button>

              <button
                onClick={onNavigateMap}
                className="py-3 px-5 rounded-2xl border border-stone-300 hover:bg-[#FAF7F2] text-stone-800 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-[#C85A32]" />
                <span>Explorar Mapa de Refugios</span>
              </button>
            </div>

            {/* Real-Time Dynamic Metrics Strip */}
            <div className="pt-6 border-t border-stone-100 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <span className="font-serif text-2xl md:text-3xl font-bold text-stone-900 block tabular-nums">
                  {metrics.adoptable}
                </span>
                <span className="text-xs text-stone-500 font-medium">En adopción activa</span>
              </div>
              <div>
                <span className="font-serif text-2xl md:text-3xl font-bold text-[#C85A32] block tabular-nums">
                  {metrics.adopted}
                </span>
                <span className="text-xs text-stone-500 font-medium">Adoptados en la red</span>
              </div>
              <div>
                <span className="font-serif text-2xl md:text-3xl font-bold text-stone-900 block tabular-nums">
                  {metrics.sheltersCount}
                </span>
                <span className="text-xs text-stone-500 font-medium">Refugios registrados</span>
              </div>
              <div>
                <span className="font-serif text-2xl md:text-3xl font-bold text-[#2B3E32] block tabular-nums">
                  {metrics.vetPercent}%
                </span>
                <span className="text-xs text-stone-500 font-medium">Con control sanitario</span>
              </div>
            </div>
          </div>

          {/* Right Column: Hero High-Fidelity Asset */}
          <div className="lg:col-span-5 relative">
            <div className="relative aspect-4/3 rounded-3xl overflow-hidden border border-stone-200/90 shadow-md">
              <img
                src={heroRescuedPetsImg}
                alt="Perro y gato rescatados descansando juntos en el refugio"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-stone-900/60 via-transparent to-transparent pointer-events-none" />

              <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md rounded-2xl p-3.5 border border-white/60 shadow-xs flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-[#FAF7F2] text-[#C85A32] flex items-center justify-center shrink-0">
                  <Heart className="w-4 h-4 fill-current" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-stone-900 block truncate">
                    Cada rescate es una vida que cambia
                  </span>
                  <span className="text-[11px] text-stone-500 block truncate">
                    Fichas médicas transparentes y seguimiento por refugio
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Adoption Roadmap (4-Step Process) */}
      <section className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs uppercase tracking-wider font-semibold text-[#C85A32]">
            Paso a Paso
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
            ¿Cómo funciona el proceso de adopción?
          </h2>
          <p className="text-xs sm:text-sm text-stone-600">
            Nuestro proceso está diseñado para garantizar el bienestar integral de la mascota y la compatibilidad con tu estilo de vida.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-3xl p-5 border border-stone-200/80 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FAF7F2] text-[#C85A32] flex items-center justify-center font-bold text-sm">
              01
            </div>
            <h3 className="font-serif text-base font-bold text-stone-900">
              Explorá el catálogo
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              Filtrá por especie, tamaño, temperamento y compatibilidad con niños u otros animales según tu dinámica hogareña.
            </p>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-stone-200/80 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FAF7F2] text-[#C85A32] flex items-center justify-center font-bold text-sm">
              02
            </div>
            <h3 className="font-serif text-base font-bold text-stone-900">
              Completá el cuestionario
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              Enviá tu postulación con respuestas claras sobre el espacio de tu vivienda, tiempo disponible y experiencia previa.
            </p>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-stone-200/80 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FAF7F2] text-[#C85A32] flex items-center justify-center font-bold text-sm">
              03
            </div>
            <h3 className="font-serif text-base font-bold text-stone-900">
              Entrevista y visita
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              Coordiná con el refugio un encuentro presencial o virtual para interactuar y confirmar la conexión mutua con la mascota.
            </p>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-stone-200/80 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FAF7F2] text-[#C85A32] flex items-center justify-center font-bold text-sm">
              04
            </div>
            <h3 className="font-serif text-base font-bold text-stone-900">
              Bienvenida al hogar
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              Firmá el compromiso de tenencia responsable con seguimiento periódico y llevate a tu nuevo compañero a su hogar definitivo.
            </p>
          </div>
        </div>
      </section>

      {/* Urgent Rescues Banner */}
      {urgentPets.length > 0 && !filterUrgentOnly && (
        <section className="bg-[#FAF4F0] rounded-3xl p-6 border border-[#E8D4C8] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-2xl bg-[#C85A32] text-white flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-serif text-lg font-bold text-stone-900">
                  Casos de Adopción Prioritaria
                </h2>
                <p className="text-xs text-stone-600">
                  Animales que necesitan un hogar urgente por cierre de espacio o cuidados especiales.
                </p>
              </div>
            </div>

            <button
              onClick={() => setFilterUrgentOnly(true)}
              className="text-xs font-semibold text-[#C85A32] hover:text-[#B34E27] flex items-center gap-1 cursor-pointer self-start sm:self-auto"
            >
              <span>Ver todos los urgentes ({urgentPets.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {urgentPets.slice(0, 3).map(p => (
              <div
                key={p.id}
                onClick={() => onOpenDetail(p)}
                className="bg-white rounded-2xl p-3 border border-stone-200 flex items-center gap-3 cursor-pointer hover:border-[#C85A32] hover:shadow-sm transition-all"
              >
                {p.photos[0] ? (
                  <img src={p.photos[0]} alt={p.name} className="w-14 h-14 rounded-xl object-cover shrink-0" />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-stone-100 flex items-center justify-center text-stone-400 shrink-0">
                    <PawPrint className="w-5 h-5" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-serif font-bold text-stone-900 text-sm truncate">{p.name}</span>
                    <span className="text-[10px] uppercase font-bold text-[#C85A32]">Urgente</span>
                  </div>
                  <span className="text-xs text-stone-500 block truncate">{p.breed}</span>
                  <span className="text-[11px] text-stone-600 block mt-0.5 truncate">{p.shelterName}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Catalog & Filter Navigation */}
      <section id="catalogo-adopciones" className="space-y-6">
        <div className="bg-white rounded-3xl p-5 md:p-6 border border-stone-200/90 shadow-xs space-y-4">
          {/* Top Search + View Mode Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                placeholder="Buscar por nombre, raza o refugio..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-xs pl-10 pr-4 py-3 rounded-2xl bg-[#FAF7F2] border border-stone-200 focus:outline-none focus:ring-2 focus:ring-[#C85A32] text-stone-800 placeholder:text-stone-400 font-medium"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-stone-400 hover:text-stone-700"
                >
                  ×
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setSortByDistance(!sortByDistance)}
                className={`py-2.5 px-3.5 rounded-2xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  sortByDistance
                    ? 'bg-[#C85A32] text-white shadow-xs'
                    : 'bg-[#FAF7F2] hover:bg-[#F3EFE8] text-stone-800 border border-stone-200'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Más cercanos</span>
              </button>

              <div className="flex items-center bg-[#FAF7F2] p-1 rounded-2xl border border-stone-200">
                <button
                  onClick={() => setViewMode('grid')}
                  title="Vista en cuadrícula"
                  className={`p-1.5 rounded-xl transition-all cursor-pointer ${
                    viewMode === 'grid' ? 'bg-white shadow-xs text-[#C85A32]' : 'text-stone-400 hover:text-stone-700'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  title="Vista en lista detallada"
                  className={`p-1.5 rounded-xl transition-all cursor-pointer ${
                    viewMode === 'list' ? 'bg-white shadow-xs text-[#C85A32]' : 'text-stone-400 hover:text-stone-700'
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>

              {hasActiveFilters && (
                <button
                  onClick={resetFilters}
                  title="Restablecer filtros"
                  className="p-2.5 rounded-2xl border border-stone-200 hover:bg-[#FAF7F2] text-stone-600 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Species / Size / Gender Tabs */}
          <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-stone-500 font-semibold">Especie:</span>
              <div className="flex bg-[#FAF7F2] p-1 rounded-xl border border-stone-200">
                {[
                  { id: 'all', label: 'Todos' },
                  { id: 'perro', label: 'Perros' },
                  { id: 'gato', label: 'Gatos' },
                  { id: 'conejo', label: 'Otros' }
                ].map(sp => (
                  <button
                    key={sp.id}
                    onClick={() => setSelectedSpecies(sp.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      selectedSpecies === sp.id
                        ? 'bg-[#C85A32] text-white shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {sp.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-stone-500 font-semibold">Tamaño:</span>
              <div className="flex bg-[#FAF7F2] p-1 rounded-xl border border-stone-200">
                {[
                  { id: 'all', label: 'Todos' },
                  { id: 'pequeño', label: 'Pequeño' },
                  { id: 'mediano', label: 'Mediano' },
                  { id: 'grande', label: 'Grande' }
                ].map(sz => (
                  <button
                    key={sz.id}
                    onClick={() => setSelectedSize(sz.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      selectedSize === sz.id
                        ? 'bg-[#C85A32] text-white shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {sz.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-stone-500 font-semibold">Género:</span>
              <div className="flex bg-[#FAF7F2] p-1 rounded-xl border border-stone-200">
                {[
                  { id: 'all', label: 'Todos' },
                  { id: 'macho', label: 'Macho' },
                  { id: 'hembra', label: 'Hembra' }
                ].map(g => (
                  <button
                    key={g.id}
                    onClick={() => setSelectedGender(g.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      selectedGender === g.id
                        ? 'bg-[#C85A32] text-white shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Compatibility Filters */}
          <div className="pt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-stone-500 font-semibold mr-1">Compatibilidad:</span>

            <button
              onClick={() => setFilterChildFriendly(!filterChildFriendly)}
              className={`px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                filterChildFriendly
                  ? 'bg-[#2B3E32] border-[#2B3E32] text-white font-semibold'
                  : 'bg-[#FAF7F2] border-stone-200 text-stone-700 hover:text-stone-900'
              }`}
            >
              Apto con Niños {filterChildFriendly && '✓'}
            </button>

            <button
              onClick={() => setFilterDogFriendly(!filterDogFriendly)}
              className={`px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                filterDogFriendly
                  ? 'bg-[#2B3E32] border-[#2B3E32] text-white font-semibold'
                  : 'bg-[#FAF7F2] border-stone-200 text-stone-700 hover:text-stone-900'
              }`}
            >
              Apto con Perros {filterDogFriendly && '✓'}
            </button>

            <button
              onClick={() => setFilterCatFriendly(!filterCatFriendly)}
              className={`px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                filterCatFriendly
                  ? 'bg-[#2B3E32] border-[#2B3E32] text-white font-semibold'
                  : 'bg-[#FAF7F2] border-stone-200 text-stone-700 hover:text-stone-900'
              }`}
            >
              Apto con Gatos {filterCatFriendly && '✓'}
            </button>

            <button
              onClick={() => setFilterUrgentOnly(!filterUrgentOnly)}
              className={`px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                filterUrgentOnly
                  ? 'bg-[#C85A32] border-[#C85A32] text-white font-semibold'
                  : 'bg-[#FAF7F2] border-stone-200 text-stone-700 hover:text-stone-900'
              }`}
            >
              Solo Urgentes {filterUrgentOnly && '✓'}
            </button>
          </div>
        </div>

        {/* Section Heading & Counter */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl font-bold text-stone-900">
              Mascotas Esperando un Hogar
            </h2>
            <p className="text-xs text-stone-500">
              Mostrando {filteredPets.length} animales rescatados {userLocation ? `con cálculo de distancia desde ${userLocation.city || 'tu ubicación'}` : ''}
            </p>
          </div>

          {hasActiveFilters && (
            <span className="text-xs text-stone-700 font-semibold bg-[#F3EFE8] px-3.5 py-1 rounded-full border border-stone-200">
              Filtros activos ({filteredPets.length})
            </span>
          )}
        </div>

        {/* Catalog Grid or List */}
        {filteredPets.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-stone-200 shadow-xs space-y-3">
            <Heart className="w-10 h-10 text-stone-300 mx-auto" />
            <h3 className="font-serif text-xl font-bold text-stone-800">
              {visiblePets.length === 0
                ? 'Aún no hay mascotas publicadas en el catálogo'
                : 'No se encontraron mascotas con estos filtros'}
            </h3>
            <p className="text-xs text-stone-500 max-w-sm mx-auto">
              {visiblePets.length === 0
                ? 'Los refugios registrados pueden publicar sus rescates desde el Panel de Refugio para que aparezcan aquí.'
                : 'Probá restablecer o ampliar los criterios de búsqueda para conocer a otros animales rescatados.'}
            </p>
            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="py-2.5 px-5 rounded-2xl bg-[#C85A32] hover:bg-[#B34E27] text-white text-xs font-semibold transition-all cursor-pointer"
              >
                Restablecer filtros
              </button>
            )}
          </div>
        ) : viewMode === 'grid' ? (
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
        ) : (
          <div className="space-y-4">
            {filteredPets.map(pet => {
              const dist = calculateDistance(pet.location.lat, pet.location.lng);
              return (
                <div
                  key={pet.id}
                  className="bg-white rounded-3xl border border-stone-200 p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs hover:border-stone-300 transition-all"
                >
                  <div className="flex items-center gap-4">
                    {pet.photos[0] ? (
                      <img
                        src={pet.photos[0]}
                        alt={pet.name}
                        onClick={() => onOpenDetail(pet)}
                        className="w-20 h-20 rounded-2xl object-cover cursor-pointer shrink-0 border border-stone-200 hover:scale-105 transition-transform"
                      />
                    ) : (
                      <div
                        onClick={() => onOpenDetail(pet)}
                        className="w-20 h-20 rounded-2xl bg-stone-100 flex items-center justify-center text-stone-400 cursor-pointer shrink-0 border border-stone-200"
                      >
                        <PawPrint className="w-6 h-6" />
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <h3
                          onClick={() => onOpenDetail(pet)}
                          className="font-serif text-xl font-bold text-stone-900 cursor-pointer hover:text-[#C85A32] transition-colors"
                        >
                          {pet.name}
                        </h3>
                        {pet.isUrgent && (
                          <span className="text-[10px] font-bold bg-[#C85A32] text-white px-2 py-0.5 rounded-full">
                            Urgente
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-stone-600 mt-0.5">
                        <span className="capitalize">{pet.species}</span>
                        <span aria-hidden="true">·</span>
                        <span>{pet.breed}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{pet.gender}</span>
                        <span aria-hidden="true">·</span>
                        <span>{pet.ageYears}a {pet.ageMonths}m</span>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-stone-500 mt-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{pet.shelterName}</span>
                        {dist !== null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#C85A32]">a {dist} km</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                    <button
                      onClick={() => onOpenDetail(pet)}
                      className="py-2 px-4 rounded-2xl border border-stone-300 bg-white hover:bg-[#FAF7F2] text-stone-800 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Ficha Médica
                    </button>
                    {pet.status === 'en_adopcion' && (
                      <button
                        onClick={() => onOpenAdopt(pet)}
                        className="py-2 px-5 rounded-2xl bg-[#C85A32] hover:bg-[#B34E27] text-white text-xs font-semibold shadow-xs active:scale-95 transition-all cursor-pointer"
                      >
                        Postularme
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Dynamic Featured Adoption Story Section */}
      <section className="bg-white rounded-3xl border border-stone-200/90 p-8 md:p-10 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 relative">
            <div className="relative aspect-16/9 rounded-2xl overflow-hidden border border-stone-200 shadow-xs">
              <img
                src={featuredStory?.afterPhotoURL || adoptionHappyFamilyImg}
                alt={featuredStory ? `Historia de ${featuredStory.petName}` : 'Familia junto a su mascota adoptada'}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <span className="text-xs uppercase tracking-wider font-semibold text-[#C85A32]">
              Historias que inspiran
            </span>
            {featuredStory ? (
              <>
                <h2 className="font-serif text-2xl md:text-3xl font-bold text-stone-900 leading-snug">
                  {featuredStory.petName}: una nueva vida en familia.
                </h2>
                <p className="text-xs md:text-sm text-stone-600 italic leading-relaxed">
                  "{featuredStory.story}"
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="text-xs text-stone-500 font-medium">
                    — {featuredStory.adopterName} · {featuredStory.date}
                  </div>
                  {onNavigateStories && (
                    <button
                      onClick={onNavigateStories}
                      className="text-xs font-semibold text-[#C85A32] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>Ver todas las historias ({successStories.length})</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <h2 className="font-serif text-2xl md:text-3xl font-bold text-stone-900 leading-snug">
                  Compartí el final feliz de tu compañero rescatado.
                </h2>
                <p className="text-xs md:text-sm text-stone-600 leading-relaxed">
                  Cuando una familia adopta a través de la plataforma, puede publicar fotos del antes y después junto a su testimonio real para inspirar a nuevos adoptantes.
                </p>
                {onNavigateStories && (
                  <button
                    onClick={onNavigateStories}
                    className="py-2.5 px-5 rounded-2xl bg-[#FAF7F2] hover:bg-[#F3EFE8] border border-stone-200 text-stone-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>Ir al Muro de Historias</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#C85A32]" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {/* Volunteer / Shelter Partnership Callout */}
      <section className="bg-[#2B3E32] text-white rounded-3xl p-8 md:p-10 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="text-xs uppercase tracking-wider font-semibold text-amber-300">
              Red Solidaria Gratuita
            </span>
            <h2 className="font-serif text-2xl md:text-3xl font-bold text-white leading-snug">
              ¿Administrás un refugio o sos rescatista independiente?
            </h2>
            <p className="text-xs md:text-sm text-stone-200 leading-relaxed max-w-xl">
              Publicá animales, gestioná formularios de postulación personalizados, accedé a fichas médicas dinámicas y conectá con adoptantes en tu zona.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <span className="text-xs text-stone-300">✓ Sin comisiones</span>
              <span aria-hidden="true" className="text-stone-500">·</span>
              <span className="text-xs text-stone-300">✓ Formularios personalizables</span>
              <span aria-hidden="true" className="text-stone-500">·</span>
              <span className="text-xs text-stone-300">✓ Seguimiento de solicitudes</span>
            </div>
          </div>

          <div className="lg:col-span-5 relative">
            <div className="aspect-4/3 rounded-2xl overflow-hidden border border-white/20 shadow-md">
              <img
                src={shelterVolunteerCareImg}
                alt="Voluntaria abrazando a cachorro rescatado en el refugio"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
