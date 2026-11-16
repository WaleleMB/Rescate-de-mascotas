import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useApp } from '../context/AppContext';
import { Pet, LostPetReport } from '../types';
import { geocodeAddress, reverseGeocodeCoords } from '../lib/geocode';
import { Navigation, Compass, Search, MapPin, Loader2, AlertCircle } from 'lucide-react';

interface MapViewProps {
  onSelectPet: (pet: Pet) => void;
  onSelectLostPet: (lostPet: LostPetReport) => void;
}

const DEFAULT_CENTER: [number, number] = [-34.6037, -58.3816];
const DEFAULT_ZOOM = 12;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export const MapView: React.FC<MapViewProps> = ({ onSelectPet, onSelectLostPet }) => {
  const {
    pets,
    shelters,
    lostPets,
    userLocation,
    geoStatus,
    geoError,
    requestGeolocation,
    setManualLocation,
    calculateDistance
  } = useApp();

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const pickModeRef = useRef(false);
  const onSelectPetRef = useRef(onSelectPet);
  const onSelectLostPetRef = useRef(onSelectLostPet);
  const calculateDistanceRef = useRef(calculateDistance);

  const [activeFilter, setActiveFilter] = useState<'all' | 'pets' | 'shelters' | 'lost'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [pickLocationMode, setPickLocationMode] = useState(false);

  useEffect(() => {
    pickModeRef.current = pickLocationMode;
  }, [pickLocationMode]);

  useEffect(() => {
    onSelectPetRef.current = onSelectPet;
    onSelectLostPetRef.current = onSelectLostPet;
    calculateDistanceRef.current = calculateDistance;
  }, [onSelectPet, onSelectLostPet, calculateDistance]);

  const activePets = useMemo(
    () =>
      pets.filter(
        p =>
          p.reportsCount < 5 &&
          p.status !== 'adoptado' &&
          Number.isFinite(p.location?.lat) &&
          Number.isFinite(p.location?.lng) &&
          (p.location.lat !== 0 || p.location.lng !== 0)
      ),
    [pets]
  );

  const activeShelters = useMemo(
    () =>
      shelters.filter(
        s =>
          s.shelterData &&
          Number.isFinite(s.shelterData.lat) &&
          Number.isFinite(s.shelterData.lng) &&
          (s.shelterData.lat !== 0 || s.shelterData.lng !== 0)
      ),
    [shelters]
  );

  const activeLost = useMemo(
    () =>
      lostPets.filter(
        p =>
          !p.resolved &&
          Number.isFinite(p.lastSeenLocation?.lat) &&
          Number.isFinite(p.lastSeenLocation?.lng) &&
          (p.lastSeenLocation.lat !== 0 || p.lastSeenLocation.lng !== 0)
      ),
    [lostPets]
  );

  // Initialize Leaflet map with proper cleanup, ResizeObserver, and tile fallback
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    const initialCoords: [number, number] = userLocation
      ? [userLocation.lat, userLocation.lng]
      : activePets[0]
        ? [activePets[0].location.lat, activePets[0].location.lng]
        : activeShelters[0]?.shelterData
          ? [activeShelters[0].shelterData.lat, activeShelters[0].shelterData.lng]
          : activeLost[0]
            ? [activeLost[0].lastSeenLocation.lat, activeLost[0].lastSeenLocation.lng]
            : DEFAULT_CENTER;

    const initialZoom =
      userLocation || activePets[0] || activeShelters[0] || activeLost[0] ? 13 : DEFAULT_ZOOM;

    const map = L.map(container, {
      zoomControl: true,
      scrollWheelZoom: true
    }).setView(initialCoords, initialZoom);

    let fallbackStep = 0;
    let tileErrors = 0;

    const primaryLayer = L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19
      }
    ).addTo(map);

    primaryLayer.on('tileerror', () => {
      tileErrors += 1;
      if (fallbackStep === 0 && tileErrors >= 3) {
        fallbackStep = 1;
        tileErrors = 0;
        map.removeLayer(primaryLayer);
        const esriLayer = L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
          {
            attribution: 'Tiles &copy; Esri &mdash; OpenStreetMap contributors',
            maxZoom: 19
          }
        ).addTo(map);
        esriLayer.on('tileerror', () => {
          tileErrors += 1;
          if (fallbackStep === 1 && tileErrors >= 3) {
            fallbackStep = 2;
            map.removeLayer(esriLayer);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
              attribution: '&copy; OpenStreetMap contributors',
              maxZoom: 19
            }).addTo(map);
          }
        });
      }
    });

    const markersLayer = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = markersLayer;

    map.on('click', async (e: L.LeafletMouseEvent) => {
      if (!pickModeRef.current) return;
      const { lat, lng } = e.latlng;
      setPickLocationMode(false);
      setSearchError(null);

      const city = await reverseGeocodeCoords(lat, lng);
      setManualLocation({ lat, lng, city });
      map.setView([lat, lng], Math.max(map.getZoom(), 14), { animate: true });
    });

    const rafId = requestAnimationFrame(() => {
      map.invalidateSize();
    });

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Render markers and geofencing circle whenever data or filters change
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    const bounds: [number, number][] = [];

    if (userLocation) {
      bounds.push([userLocation.lat, userLocation.lng]);
      const userIcon = L.divIcon({
        className: 'user-marker',
        html: `
          <div style="background-color: #1d3d2a; width: 22px; height: 22px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 12px rgba(29,61,42,0.6);"></div>
        `,
        iconSize: [22, 22],
        iconAnchor: [11, 11]
      });

      const userMarker = L.marker([userLocation.lat, userLocation.lng], { icon: userIcon }).bindPopup(`
        <div class="p-3 text-xs text-stone-800">
          <p class="font-bold text-[#1d3d2a]">Tu ubicación de referencia</p>
          <p class="text-stone-500 mt-0.5">${escapeHtml(userLocation.city || 'Detectada por GPS')}</p>
          <p class="text-[11px] text-[#c85a32] font-medium mt-1">Radio de cercanía: 5 km</p>
        </div>
      `);
      layer.addLayer(userMarker);

      const circle = L.circle([userLocation.lat, userLocation.lng], {
        radius: 5000,
        color: '#c85a32',
        fillColor: '#fbe9e2',
        fillOpacity: 0.16,
        weight: 1.5,
        dashArray: '5, 5'
      });
      layer.addLayer(circle);
    }

    if (activeFilter === 'all' || activeFilter === 'pets') {
      activePets.forEach(pet => {
        bounds.push([pet.location.lat, pet.location.lng]);
        const dist = calculateDistanceRef.current(pet.location.lat, pet.location.lng);
        const petIcon = L.divIcon({
          className: 'pet-marker',
          html: `
            <div style="background-color: ${pet.isUrgent ? '#b83824' : '#c85a32'}; color: white; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; border: 2.5px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.25); cursor: pointer;">
              ${pet.species === 'gato' ? '🐱' : '🐶'}
            </div>
          `,
          iconSize: [34, 34],
          iconAnchor: [17, 17]
        });

        const marker = L.marker([pet.location.lat, pet.location.lng], { icon: petIcon });
        marker.bindPopup(`
          <div class="p-3 w-[210px]">
            ${pet.photos[0] ? `<img src="${escapeHtml(pet.photos[0])}" alt="${escapeHtml(pet.name)}" class="w-full h-24 object-cover rounded-lg mb-2" />` : ''}
            <div class="font-bold text-stone-900 text-sm flex items-center justify-between gap-1">
              <span>${escapeHtml(pet.name)}</span>
              <span class="text-[10px] px-1.5 py-0.5 rounded ${pet.status === 'en_adopcion' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">${pet.status === 'en_adopcion' ? 'En Adopción' : 'En Proceso'}</span>
            </div>
            <p class="text-xs text-stone-500 capitalize">${escapeHtml(pet.species)} · ${escapeHtml(pet.breed)}</p>
            <p class="text-[11px] text-stone-600 mt-1">Refugio: <strong>${escapeHtml(pet.shelterName)}</strong></p>
            ${dist !== null ? `<p class="text-[11px] text-[#c85a32] font-semibold mt-1">A ${dist} km de ti</p>` : ''}
            <button type="button" data-action="view-pet" class="mt-2.5 w-full py-1.5 px-3 rounded-lg bg-[#c85a32] hover:bg-[#b04d28] text-white text-[11px] font-semibold cursor-pointer">
              Ver ficha de adopción
            </button>
          </div>
        `);
        marker.on('popupopen', e => {
          const btn = e.popup.getElement()?.querySelector('[data-action="view-pet"]');
          if (btn) {
            btn.addEventListener('click', () => onSelectPetRef.current(pet));
          }
        });
        marker.on('dblclick', () => onSelectPetRef.current(pet));
        layer.addLayer(marker);
      });
    }

    if (activeFilter === 'all' || activeFilter === 'shelters') {
      activeShelters.forEach(shelter => {
        if (!shelter.shelterData) return;
        bounds.push([shelter.shelterData.lat, shelter.shelterData.lng]);
        const sIcon = L.divIcon({
          className: 'shelter-marker',
          html: `
            <div style="background-color: #1d3d2a; color: white; width: 34px; height: 34px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 16px; border: 2.5px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.25); cursor: pointer;">
              🏠
            </div>
          `,
          iconSize: [34, 34],
          iconAnchor: [17, 17]
        });

        const sMarker = L.marker([shelter.shelterData.lat, shelter.shelterData.lng], { icon: sIcon });
        sMarker.bindPopup(`
          <div class="p-3 max-w-[220px]">
            <span class="text-[10px] font-bold uppercase tracking-wider text-[#1d3d2a] bg-[#edf4ee] px-2 py-0.5 rounded">Refugio Verificado</span>
            <h4 class="font-bold text-stone-900 text-sm mt-1.5">${escapeHtml(shelter.shelterData.name)}</h4>
            <p class="text-xs text-stone-600 mt-1">${escapeHtml(shelter.shelterData.address || 'Dirección por confirmar')}</p>
            ${shelter.shelterData.phone ? `<p class="text-[11px] text-stone-500 mt-1">Tel: ${escapeHtml(shelter.shelterData.phone)}</p>` : ''}
            ${shelter.shelterData.schedule ? `<p class="text-[11px] text-stone-500">Horario: ${escapeHtml(shelter.shelterData.schedule)}</p>` : ''}
          </div>
        `);
        layer.addLayer(sMarker);
      });
    }

    if (activeFilter === 'all' || activeFilter === 'lost') {
      activeLost.forEach(lost => {
        bounds.push([lost.lastSeenLocation.lat, lost.lastSeenLocation.lng]);
        const dist = calculateDistanceRef.current(lost.lastSeenLocation.lat, lost.lastSeenLocation.lng);
        const isNearby = dist !== null && dist <= 5;

        const lostIcon = L.divIcon({
          className: 'lost-marker',
          html: `
            <div style="background-color: #b83824; color: white; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 16px; border: 3px solid white; box-shadow: 0 0 12px rgba(184,56,36,0.8); cursor: pointer;">
              🚨
            </div>
          `,
          iconSize: [36, 36],
          iconAnchor: [18, 18]
        });

        const lostMarker = L.marker([lost.lastSeenLocation.lat, lost.lastSeenLocation.lng], { icon: lostIcon });
        lostMarker.bindPopup(`
          <div class="p-3 w-[220px]">
            <div class="bg-rose-100 text-[#b83824] text-[10px] font-bold uppercase px-2 py-0.5 rounded inline-block">SOS Mascota Perdida</div>
            ${lost.photoURL ? `<img src="${escapeHtml(lost.photoURL)}" alt="${escapeHtml(lost.petName)}" class="w-full h-24 object-cover rounded-lg my-2" />` : ''}
            <h4 class="font-bold text-stone-900 text-sm">Se busca a ${escapeHtml(lost.petName)}</h4>
            <p class="text-xs text-stone-600">${escapeHtml(lost.breed)} · Visto: ${escapeHtml(lost.lastSeenDate)}</p>
            <p class="text-xs text-[#b83824] font-semibold mt-1">Contacto: ${escapeHtml(lost.contactPhone)}</p>
            ${dist !== null ? `<p class="text-xs ${isNearby ? 'text-[#b83824] font-bold bg-rose-50 p-1 rounded mt-1' : 'text-stone-500'}">A ${dist} km de ti ${isNearby ? '(Radio 5 km)' : ''}</p>` : ''}
            <button type="button" data-action="view-lost" class="mt-2.5 w-full py-1.5 px-3 rounded-lg bg-[#b83824] hover:bg-[#992d1c] text-white text-[11px] font-semibold cursor-pointer">
              Ver reporte SOS
            </button>
          </div>
        `);
        lostMarker.on('popupopen', e => {
          const btn = e.popup.getElement()?.querySelector('[data-action="view-lost"]');
          if (btn) {
            btn.addEventListener('click', () => onSelectLostPetRef.current(lost));
          }
        });
        lostMarker.on('dblclick', () => onSelectLostPetRef.current(lost));
        layer.addLayer(lostMarker);
      });
    }

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [55, 55], maxZoom: 14 });
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 13);
    }
  }, [activePets, activeShelters, activeLost, userLocation, activeFilter]);

  const centerOnUser = () => {
    requestGeolocation();
    if (mapInstanceRef.current && userLocation) {
      mapInstanceRef.current.setView([userLocation.lat, userLocation.lng], 14, { animate: true });
    }
  };

  const handleSearchLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;

    setSearching(true);
    setSearchError(null);

    try {
      const results = await geocodeAddress(query);
      const first = results[0];
      if (!first || !Number.isFinite(first.lat) || !Number.isFinite(first.lng)) {
        setSearchError('No encontramos esa zona. Probá agregando ciudad o país.');
        return;
      }

      const shortCity = first.displayName.split(',').slice(0, 2).join(',').trim();
      setManualLocation({
        lat: first.lat,
        lng: first.lng,
        city: shortCity
      });

      if (mapInstanceRef.current) {
        mapInstanceRef.current.setView([first.lat, first.lng], 13, { animate: true });
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Error al buscar la ubicación.');
    } finally {
      setSearching(false);
    }
  };

  const totalPins = activePets.length + activeLost.length + activeShelters.length;

  return (
    <div className="space-y-3">
      {/* Search & Location Toolbar */}
      <div className="bg-white rounded-2xl border border-[#e8e2d5] p-3 shadow-xs flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
        <form onSubmit={handleSearchLocation} className="flex-1 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar barrio, ciudad o dirección (ej. Palermo, Buenos Aires)..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-stone-200 bg-[#FAF7F2] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C85A32]/30 focus:border-[#C85A32]"
            />
          </div>
          <button
            type="submit"
            disabled={searching || !searchQuery.trim()}
            className="px-4 py-2 rounded-xl bg-[#1d3d2a] hover:bg-[#162f20] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          >
            {searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            <span>Buscar zona</span>
          </button>
        </form>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPickLocationMode(prev => !prev)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer ${
              pickLocationMode
                ? 'bg-[#C85A32] text-white border-[#C85A32]'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>{pickLocationMode ? 'Hacé clic en el mapa...' : 'Marcar en el mapa'}</span>
          </button>

          <button
            type="button"
            onClick={centerOnUser}
            disabled={geoStatus === 'loading'}
            className="px-3.5 py-2 rounded-xl bg-[#FAF7F2] hover:bg-stone-100 text-stone-800 text-xs font-semibold border border-stone-200 flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
          >
            {geoStatus === 'loading' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1d3d2a]" />
            ) : (
              <Navigation className="w-3.5 h-3.5 text-[#1d3d2a]" />
            )}
            <span>Mi Ubicación GPS</span>
          </button>
        </div>
      </div>

      {(searchError || geoError) && (
        <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>{searchError || geoError}</span>
        </div>
      )}

      {totalPins === 0 && (
        <div className="p-3 rounded-2xl bg-[#FAF7F2] border border-[#e8e2d5] text-stone-700 text-xs flex items-center justify-between gap-2">
          <span>
            Todavía no hay refugios, mascotas o alertas SOS con coordenadas guardadas. Los refugios pueden cargar su ubicación desde <strong>Perfil</strong> al editar sus datos.
          </span>
        </div>
      )}

      <div
        className={`relative w-full h-[620px] rounded-3xl overflow-hidden border border-[#e8e2d5] shadow-md bg-[#ede8de] ${
          pickLocationMode ? 'ring-2 ring-[#C85A32] cursor-crosshair' : ''
        }`}
      >
        <div ref={mapContainerRef} className="w-full h-full" />

        <div className="absolute top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto flex flex-wrap items-center bg-[#faf7f2]/95 backdrop-blur-md p-1.5 rounded-2xl shadow-md border border-[#e2dcd0] text-xs font-medium">
            <button
              onClick={() => setActiveFilter('all')}
              className={`px-3 py-1.5 rounded-xl transition-colors cursor-pointer ${
                activeFilter === 'all' ? 'bg-[#1d3d2a] text-white shadow-xs' : 'text-stone-700 hover:text-stone-900'
              }`}
            >
              Todos ({totalPins})
            </button>
            <button
              onClick={() => setActiveFilter('pets')}
              className={`px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1 cursor-pointer ${
                activeFilter === 'pets' ? 'bg-[#c85a32] text-white shadow-xs' : 'text-stone-700 hover:text-stone-900'
              }`}
            >
              <span>Mascotas</span>
              <span className="text-[10px] opacity-80">({activePets.length})</span>
            </button>
            <button
              onClick={() => setActiveFilter('shelters')}
              className={`px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1 cursor-pointer ${
                activeFilter === 'shelters' ? 'bg-[#1d3d2a] text-white shadow-xs' : 'text-stone-700 hover:text-stone-900'
              }`}
            >
              <span>Refugios</span>
              <span className="text-[10px] opacity-80">({activeShelters.length})</span>
            </button>
            <button
              onClick={() => setActiveFilter('lost')}
              className={`px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1 cursor-pointer ${
                activeFilter === 'lost' ? 'bg-[#b83824] text-white shadow-xs' : 'text-stone-700 hover:text-[#b83824]'
              }`}
            >
              <span>SOS Perdidos</span>
              <span className="text-[10px] opacity-80">({activeLost.length})</span>
            </button>
          </div>
        </div>

        <div className="absolute bottom-4 left-4 right-4 z-20 pointer-events-none flex justify-center">
          <div className="pointer-events-auto max-w-lg bg-[#1d3d2a]/90 text-white backdrop-blur-md px-4 py-2 rounded-2xl text-xs flex items-center gap-2.5 shadow-lg border border-white/10">
            <Compass className="w-4 h-4 text-[#e59b7d] shrink-0" />
            <p className="text-[11px] leading-tight text-white/90">
              {userLocation ? (
                <>
                  <strong>Geofencing 5 km activo:</strong> Centro en {userLocation.city || `${userLocation.lat.toFixed(3)}, ${userLocation.lng.toFixed(3)}`}.
                </>
              ) : (
                <>
                  <strong>Sin ubicación activa:</strong> Buscá tu ciudad arriba, usá tu GPS o tocá "Marcar en el mapa" para activar el radio de 5 km.
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
