import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useApp } from '../context/AppContext';
import { Pet, LostPetReport, UserProfile } from '../types';
import { geocodeAddress, reverseGeocodeCoords, GeocodeResult } from '../lib/geocode';
import {
  Navigation,
  Compass,
  MapPin,
  Loader2,
  AlertCircle,
  Plus,
  Minus,
  Maximize2,
  X,
  ExternalLink,
  PawPrint,
  ShieldCheck,
  Radio,
  Search,
  Layers
} from 'lucide-react';

interface MapViewProps {
  onSelectPet: (pet: Pet) => void;
  onSelectLostPet: (lostPet: LostPetReport) => void;
}

type SelectedItem =
  | { type: 'pet'; data: Pet }
  | { type: 'shelter'; data: UserProfile }
  | { type: 'lost'; data: LostPetReport }
  | null;

type MapStyleMode = 'streets' | 'detailed' | 'satellite';

const DEFAULT_CENTER: [number, number] = [-34.6037, -58.3816];
const DEFAULT_ZOOM = 13;

const QUICK_ZONES = [
  { label: 'Buenos Aires (CABA)', lat: -34.6037, lng: -58.3816 },
  { label: 'GBA Norte (Vicente López / San Isidro)', lat: -34.495, lng: -58.515 },
  { label: 'GBA Sur (Avellaneda / Quilmes)', lat: -34.7203, lng: -58.2546 },
  { label: 'GBA Oeste (Morón / Ramos Mejía)', lat: -34.6534, lng: -58.6198 },
  { label: 'La Plata', lat: -34.9205, lng: -57.9536 },
  { label: 'Córdoba', lat: -31.4201, lng: -64.1888 },
  { label: 'Rosario', lat: -32.9442, lng: -60.6505 },
  { label: 'Mendoza', lat: -32.8895, lng: -68.8458 },
  { label: 'Montevideo', lat: -34.9011, lng: -56.1645 },
  { label: 'Santiago de Chile', lat: -33.4489, lng: -70.6693 },
  { label: 'Bogotá', lat: 4.711, lng: -74.0721 },
  { label: 'Ciudad de México', lat: 19.4326, lng: -99.1332 },
  { label: 'Madrid', lat: 40.4168, lng: -3.7038 }
];

const TILE_PROVIDERS: Record<
  MapStyleMode,
  {
    url: string;
    attribution: string;
    subdomains?: string;
    maxZoom: number;
  }
> = {
  streets: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri, HERE, Garmin, OpenStreetMap contributors',
    maxZoom: 19
  },
  detailed: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri World Street Map',
    maxZoom: 19
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri World Imagery',
    maxZoom: 19
  }
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const pendingGpsPanRef = useRef(false);
  const pickModeRef = useRef(false);
  const tileErrorCountRef = useRef(0);
  const hasUserInteractedRef = useRef(false);
  const hasAutoCenteredRef = useRef(false);

  const [activeFilter, setActiveFilter] = useState<'all' | 'pets' | 'shelters' | 'lost'>('all');
  const [mapStyle, setMapStyle] = useState<MapStyleMode>('streets');
  const [pickLocationMode, setPickLocationMode] = useState(false);
  const [selectedItem, setSelectedItem] = useState<SelectedItem>(null);
  const [selectedZone, setSelectedZone] = useState('');

  // Address search state (free Photon/Nominatim without API keys)
  const [searchQuery, setSearchQuery] = useState('');
  const [searchingAddress, setSearchingAddress] = useState(false);
  const [searchResults, setSearchResults] = useState<GeocodeResult[]>([]);
  const [searchMessage, setSearchMessage] = useState<string | null>(null);

  useEffect(() => {
    pickModeRef.current = pickLocationMode;
  }, [pickLocationMode]);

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

  const visiblePets = activeFilter === 'all' || activeFilter === 'pets' ? activePets : [];
  const visibleShelters = activeFilter === 'all' || activeFilter === 'shelters' ? activeShelters : [];
  const visibleLost = activeFilter === 'all' || activeFilter === 'lost' ? activeLost : [];
  const totalPins = activePets.length + activeLost.length + activeShelters.length;

  // Initialize real interactive street map (Leaflet + key-free Carto/Esri tiles)
  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el || mapInstanceRef.current) return;

    const initialCenter: [number, number] = userLocation
      ? [userLocation.lat, userLocation.lng]
      : activePets[0]
      ? [activePets[0].location.lat, activePets[0].location.lng]
      : activeShelters[0]?.shelterData
      ? [activeShelters[0].shelterData.lat, activeShelters[0].shelterData.lng]
      : activeLost[0]
      ? [activeLost[0].lastSeenLocation.lat, activeLost[0].lastSeenLocation.lng]
      : DEFAULT_CENTER;

    if (userLocation || activePets[0] || activeShelters[0]?.shelterData || activeLost[0]) {
      hasAutoCenteredRef.current = true;
    }

    const map = L.map(el, {
      center: initialCenter,
      zoom: DEFAULT_ZOOM,
      zoomControl: false,
      attributionControl: true
    });

    const markersLayer = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = markersLayer;

    map.on('dragstart zoomstart', () => {
      hasUserInteractedRef.current = true;
    });

    map.on('click', async (ev: L.LeafletMouseEvent) => {
      if (!pickModeRef.current) {
        setSelectedItem(null);
        return;
      }
      const { lat, lng } = ev.latlng;
      hasUserInteractedRef.current = true;
      setPickLocationMode(false);
      setManualLocation({
        lat,
        lng,
        city: `Punto marcado (${lat.toFixed(3)}, ${lng.toFixed(3)})`
      });
      map.flyTo([lat, lng], Math.max(map.getZoom(), 14), { duration: 0.6 });

      const resolvedCity = await reverseGeocodeCoords(lat, lng);
      if (resolvedCity) {
        setManualLocation({ lat, lng, city: resolvedCity });
      }
    });

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(el);
    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-center once when initial pins/user location arrive asynchronously
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || hasAutoCenteredRef.current || hasUserInteractedRef.current) return;

    const target: [number, number] | null = userLocation
      ? [userLocation.lat, userLocation.lng]
      : activePets[0]
      ? [activePets[0].location.lat, activePets[0].location.lng]
      : activeShelters[0]?.shelterData
      ? [activeShelters[0].shelterData.lat, activeShelters[0].shelterData.lng]
      : activeLost[0]
      ? [activeLost[0].lastSeenLocation.lat, activeLost[0].lastSeenLocation.lng]
      : null;

    if (target) {
      hasAutoCenteredRef.current = true;
      map.setView(target, DEFAULT_ZOOM);
    }
  }, [userLocation, activePets, activeShelters, activeLost]);

  // Switch map tile layer (Streets / Detailed / Satellite) with automatic fallback
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
      tileLayerRef.current = null;
    }

    tileErrorCountRef.current = 0;
    const provider = TILE_PROVIDERS[mapStyle];
    const layer = L.tileLayer(provider.url, {
      attribution: provider.attribution,
      subdomains: provider.subdomains || 'abc',
      maxZoom: provider.maxZoom
    });

    layer.on('tileerror', () => {
      tileErrorCountRef.current += 1;
      if (tileErrorCountRef.current >= 4 && mapStyle === 'streets') {
        setMapStyle('detailed');
      }
    });

    layer.addTo(map);
    tileLayerRef.current = layer;
  }, [mapStyle]);

  // Auto-center when GPS geolocation finishes
  useEffect(() => {
    if (pendingGpsPanRef.current && userLocation && mapInstanceRef.current) {
      pendingGpsPanRef.current = false;
      mapInstanceRef.current.flyTo([userLocation.lat, userLocation.lng], 14, { duration: 0.7 });
    }
  }, [userLocation]);

  // Render pins & 5 km / 2 km geofencing rings
  useEffect(() => {
    const layer = markersLayerRef.current;
    const map = mapInstanceRef.current;
    if (!layer || !map) return;

    layer.clearLayers();

    // User location pin & 5 km / 2 km rings
    if (userLocation) {
      L.circle([userLocation.lat, userLocation.lng], {
        radius: 5000,
        color: '#C85A32',
        weight: 2,
        dashArray: '6 5',
        fillColor: '#C85A32',
        fillOpacity: 0.08,
        interactive: false
      }).addTo(layer);

      L.circle([userLocation.lat, userLocation.lng], {
        radius: 2000,
        color: '#1d3d2a',
        weight: 1,
        dashArray: '3 4',
        fill: false,
        interactive: false
      }).addTo(layer);

      const userIcon = L.divIcon({
        className: 'custom-user-pin',
        html: `
          <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);">
            <span style="width:18px;height:18px;border-radius:9999px;background:#1d3d2a;border:3px solid #ffffff;box-shadow:0 2px 10px rgba(0,0,0,0.35),0 0 0 5px rgba(29,61,42,0.2);"></span>
            <span style="margin-top:4px;padding:2px 7px;border-radius:6px;background:#1d3d2a;color:#ffffff;font-size:10px;font-weight:700;white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,0.2);">Tu ubicación</span>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0]
      });

      L.marker([userLocation.lat, userLocation.lng], {
        icon: userIcon,
        interactive: false,
        zIndexOffset: 300
      }).addTo(layer);
    }

    // Shelter pins
    visibleShelters.forEach(shelter => {
      if (!shelter.shelterData) return;
      const isSelected = selectedItem?.type === 'shelter' && selectedItem.data.id === shelter.id;
      const scale = isSelected ? 'transform:translate(-50%,-100%) scale(1.15);' : 'transform:translate(-50%,-100%);';
      const shelterIcon = L.divIcon({
        className: 'custom-shelter-pin',
        html: `
          <div style="display:flex;flex-direction:column;align-items:center;cursor:pointer;${scale}transition:transform 0.15s;">
            <span style="width:36px;height:36px;border-radius:12px;background:#1d3d2a;color:#ffffff;border:2px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.25);display:flex;align-items:center;justify-content:center;font-size:16px;">🏠</span>
            <span style="margin-top:2px;padding:1px 6px;border-radius:6px;background:rgba(255,255,255,0.96);color:#1d3d2a;border:1px solid #e2dcd0;font-size:10px;font-weight:700;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,0.12);">${escapeHtml(shelter.shelterData.name)}</span>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0]
      });

      const marker = L.marker([shelter.shelterData.lat, shelter.shelterData.lng], {
        icon: shelterIcon,
        zIndexOffset: isSelected ? 700 : 200
      }).addTo(layer);

      marker.on('click', () => {
        setSelectedItem({ type: 'shelter', data: shelter });
      });
    });

    // Pet pins
    visiblePets.forEach(pet => {
      const isSelected = selectedItem?.type === 'pet' && selectedItem.data.id === pet.id;
      const scale = isSelected ? 'transform:translate(-50%,-100%) scale(1.15);' : 'transform:translate(-50%,-100%);';
      const bg = pet.isUrgent ? '#b83824' : '#c85a32';
      const emoji = pet.species === 'gato' ? '🐱' : '🐶';
      const petIcon = L.divIcon({
        className: 'custom-pet-pin',
        html: `
          <div style="display:flex;flex-direction:column;align-items:center;cursor:pointer;${scale}transition:transform 0.15s;">
            <span style="width:36px;height:36px;border-radius:9999px;background:${bg};color:#ffffff;border:2px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.25);display:flex;align-items:center;justify-content:center;font-size:16px;">${emoji}</span>
            <span style="margin-top:2px;padding:1px 6px;border-radius:6px;background:rgba(255,255,255,0.96);color:#292524;border:1px solid #e2dcd0;font-size:10px;font-weight:700;max-width:95px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,0.12);">${escapeHtml(pet.name)}</span>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0]
      });

      const marker = L.marker([pet.location.lat, pet.location.lng], {
        icon: petIcon,
        zIndexOffset: isSelected ? 700 : 400
      }).addTo(layer);

      marker.on('click', () => {
        setSelectedItem({ type: 'pet', data: pet });
      });
    });

    // Lost pet SOS pins
    visibleLost.forEach(lost => {
      const isSelected = selectedItem?.type === 'lost' && selectedItem.data.id === lost.id;
      const scale = isSelected ? 'transform:translate(-50%,-100%) scale(1.15);' : 'transform:translate(-50%,-100%);';
      const lostIcon = L.divIcon({
        className: 'custom-lost-pin',
        html: `
          <div style="display:flex;flex-direction:column;align-items:center;cursor:pointer;${scale}transition:transform 0.15s;">
            <span style="width:36px;height:36px;border-radius:9999px;background:#b83824;color:#ffffff;border:2px solid #ffffff;box-shadow:0 4px 14px rgba(184,56,36,0.45),0 0 0 4px rgba(244,63,94,0.28);display:flex;align-items:center;justify-content:center;font-size:16px;">🚨</span>
            <span style="margin-top:2px;padding:1px 6px;border-radius:6px;background:#be123c;color:#ffffff;font-size:10px;font-weight:700;max-width:100px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,0.25);">SOS ${escapeHtml(lost.petName)}</span>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0]
      });

      const marker = L.marker([lost.lastSeenLocation.lat, lost.lastSeenLocation.lng], {
        icon: lostIcon,
        zIndexOffset: isSelected ? 750 : 500
      }).addTo(layer);

      marker.on('click', () => {
        setSelectedItem({ type: 'lost', data: lost });
      });
    });
  }, [userLocation, visiblePets, visibleShelters, visibleLost, selectedItem]);

  const fitAllPoints = () => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const pts: Array<[number, number]> = [];
    if (userLocation) pts.push([userLocation.lat, userLocation.lng]);
    visiblePets.forEach(p => pts.push([p.location.lat, p.location.lng]));
    visibleShelters.forEach(s => {
      if (s.shelterData) pts.push([s.shelterData.lat, s.shelterData.lng]);
    });
    visibleLost.forEach(l => pts.push([l.lastSeenLocation.lat, l.lastSeenLocation.lng]));

    if (pts.length === 0) {
      map.flyTo(DEFAULT_CENTER, DEFAULT_ZOOM, { duration: 0.6 });
      return;
    }

    if (pts.length === 1) {
      map.flyTo(pts[0], 14, { duration: 0.6 });
      return;
    }

    map.fitBounds(L.latLngBounds(pts), { padding: [60, 60], maxZoom: 15 });
  };

  const handleZoneChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const label = e.target.value;
    setSelectedZone(label);
    const zone = QUICK_ZONES.find(z => z.label === label);
    if (!zone) return;
    setManualLocation({ lat: zone.lat, lng: zone.lng, city: zone.label });
    mapInstanceRef.current?.flyTo([zone.lat, zone.lng], 13, { duration: 0.7 });
  };

  const handleSearchAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearchingAddress(true);
    setSearchMessage(null);
    setSearchResults([]);
    try {
      const results = await geocodeAddress(q);
      if (results.length === 0) {
        setSearchMessage('No se encontraron resultados. Probá agregando ciudad o país, o elegí una zona.');
      } else if (results.length === 1) {
        const hit = results[0];
        setManualLocation({ lat: hit.lat, lng: hit.lng, city: hit.displayName });
        mapInstanceRef.current?.flyTo([hit.lat, hit.lng], 14, { duration: 0.7 });
        setSearchResults([]);
      } else {
        setSearchResults(results);
      }
    } catch {
      setSearchMessage('No pudimos buscar la dirección en este momento.');
    } finally {
      setSearchingAddress(false);
    }
  };

  const handleSelectSearchResult = (hit: GeocodeResult) => {
    setManualLocation({ lat: hit.lat, lng: hit.lng, city: hit.displayName });
    mapInstanceRef.current?.flyTo([hit.lat, hit.lng], 14, { duration: 0.7 });
    setSearchResults([]);
    setSearchMessage(null);
  };

  const handleCenterOnGps = () => {
    pendingGpsPanRef.current = true;
    requestGeolocation();
    if (userLocation && mapInstanceRef.current) {
      pendingGpsPanRef.current = false;
      mapInstanceRef.current.flyTo([userLocation.lat, userLocation.lng], 14, { duration: 0.7 });
    }
  };

  const flyToPoint = (lat: number, lng: number) => {
    mapInstanceRef.current?.flyTo([lat, lng], 15, { duration: 0.6 });
  };

  return (
    <div className="space-y-3">
      {/* Toolbar: Search Address + Quick Zone + Pick on Map + GPS */}
      <div className="bg-white rounded-2xl border border-[#e8e2d5] p-3 shadow-xs space-y-2.5">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
          <form onSubmit={handleSearchAddress} className="relative flex-1 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Buscar calle, barrio o ciudad (ej: Palermo, Buenos Aires)..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-stone-200 bg-[#FAF7F2] text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#C85A32]/30 focus:border-[#C85A32]"
              />
            </div>
            <button
              type="submit"
              disabled={searchingAddress || !searchQuery.trim()}
              className="px-3.5 py-2 rounded-xl bg-[#1d3d2a] hover:bg-[#152d1f] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
            >
              {searchingAddress ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              <span>Buscar</span>
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedZone}
              onChange={handleZoneChange}
              aria-label="Elegir ciudad o zona rápida"
              className="px-3 py-2 text-xs rounded-xl border border-stone-200 bg-[#FAF7F2] text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#C85A32]/30 focus:border-[#C85A32]"
            >
              <option value="">Ciudad rápida...</option>
              {QUICK_ZONES.map(z => (
                <option key={z.label} value={z.label}>
                  {z.label}
                </option>
              ))}
            </select>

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
              onClick={handleCenterOnGps}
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

        {searchResults.length > 0 && (
          <div className="rounded-xl border border-stone-200 bg-[#FAF7F2] divide-y divide-stone-200 overflow-hidden">
            {searchResults.map((res, idx) => (
              <button
                key={`${res.lat}-${res.lng}-${idx}`}
                type="button"
                onClick={() => handleSelectSearchResult(res)}
                className="w-full px-3 py-2 text-left text-xs text-stone-700 hover:bg-white flex items-center gap-2 transition-colors cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-[#C85A32] shrink-0" />
                <span className="truncate">{res.displayName}</span>
              </button>
            ))}
          </div>
        )}

        {searchMessage && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            {searchMessage}
          </p>
        )}
      </div>

      {geoError && (
        <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>{geoError}</span>
        </div>
      )}

      {totalPins === 0 && (
        <div className="p-3 rounded-2xl bg-[#FAF7F2] border border-[#e8e2d5] text-stone-700 text-xs">
          Todavía no hay refugios, mascotas o alertas SOS con coordenadas guardadas. Los refugios pueden cargar sus coordenadas desde <strong>Perfil</strong> (con GPS o dirección) para aparecer en el mapa.
        </div>
      )}

      {/* Real Interactive Street & Satellite Map Canvas (Zero API keys required) */}
      <div
        className={`relative w-full h-[460px] sm:h-[600px] rounded-3xl overflow-hidden border border-[#e2dcd0] shadow-md ${
          pickLocationMode ? 'ring-2 ring-[#C85A32]' : ''
        }`}
      >
        <div
          ref={mapContainerRef}
          className={`w-full h-full ${pickLocationMode ? 'cursor-crosshair' : ''}`}
        />

        {/* Top Filter Bar */}
        <div className="absolute top-4 left-4 right-16 z-[400] flex flex-wrap items-center gap-2 pointer-events-none">
          <div className="pointer-events-auto flex flex-wrap items-center bg-[#faf7f2]/95 backdrop-blur-md p-1.5 rounded-2xl shadow-md border border-[#e2dcd0] text-xs font-medium">
            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              className={`px-3 py-1.5 rounded-xl transition-colors cursor-pointer ${
                activeFilter === 'all' ? 'bg-[#1d3d2a] text-white shadow-xs' : 'text-stone-700 hover:text-stone-900'
              }`}
            >
              Todos ({totalPins})
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('pets')}
              className={`px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1 cursor-pointer ${
                activeFilter === 'pets' ? 'bg-[#c85a32] text-white shadow-xs' : 'text-stone-700 hover:text-stone-900'
              }`}
            >
              <span>Mascotas</span>
              <span className="text-[10px] opacity-80">({activePets.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('shelters')}
              className={`px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1 cursor-pointer ${
                activeFilter === 'shelters' ? 'bg-[#1d3d2a] text-white shadow-xs' : 'text-stone-700 hover:text-stone-900'
              }`}
            >
              <span>Refugios</span>
              <span className="text-[10px] opacity-80">({activeShelters.length})</span>
            </button>
            <button
              type="button"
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

        {/* Zoom & Fit Controls */}
        <div className="absolute top-4 right-4 z-[400] flex flex-col gap-1.5 bg-white/95 backdrop-blur-md p-1.5 rounded-2xl shadow-md border border-[#e2dcd0]">
          <button
            type="button"
            onClick={() => mapInstanceRef.current?.zoomIn()}
            title="Acercar"
            className="w-8 h-8 rounded-xl hover:bg-stone-100 text-stone-700 flex items-center justify-center cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => mapInstanceRef.current?.zoomOut()}
            title="Alejar"
            className="w-8 h-8 rounded-xl hover:bg-stone-100 text-stone-700 flex items-center justify-center cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={fitAllPoints}
            title="Ajustar vista a todos los puntos"
            className="w-8 h-8 rounded-xl hover:bg-stone-100 text-[#1d3d2a] flex items-center justify-center cursor-pointer border-t border-stone-200 pt-1"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Map / Satellite Layer Switcher (Google Maps-style) */}
        <div className="absolute bottom-16 left-4 z-[400] flex items-center gap-1 bg-white/95 backdrop-blur-md p-1 rounded-xl shadow-md border border-[#e2dcd0] text-[11px] font-semibold">
          <Layers className="w-3.5 h-3.5 text-stone-500 ml-1.5 mr-0.5" />
          <button
            type="button"
            onClick={() => setMapStyle('streets')}
            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
              mapStyle === 'streets' ? 'bg-[#1d3d2a] text-white' : 'text-stone-700 hover:bg-stone-100'
            }`}
          >
            Mapa
          </button>
          <button
            type="button"
            onClick={() => setMapStyle('detailed')}
            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
              mapStyle === 'detailed' ? 'bg-[#1d3d2a] text-white' : 'text-stone-700 hover:bg-stone-100'
            }`}
          >
            Calles
          </button>
          <button
            type="button"
            onClick={() => setMapStyle('satellite')}
            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
              mapStyle === 'satellite' ? 'bg-[#1d3d2a] text-white' : 'text-stone-700 hover:bg-stone-100'
            }`}
          >
            Satélite
          </button>
        </div>

        {/* Selected Pin Floating Detail Card */}
        {selectedItem && (
          <div className="absolute bottom-28 sm:bottom-16 left-4 right-4 sm:left-auto sm:right-4 sm:w-80 z-[450] bg-white rounded-2xl shadow-xl border border-stone-200 p-4 animate-in fade-in zoom-in-95">
            <button
              type="button"
              onClick={() => setSelectedItem(null)}
              className="absolute top-3 right-3 p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
              aria-label="Cerrar tarjeta"
            >
              <X className="w-4 h-4" />
            </button>

            {selectedItem.type === 'pet' && (() => {
              const pet = selectedItem.data;
              const dist = calculateDistance(pet.location.lat, pet.location.lng);
              return (
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center gap-3">
                    {pet.photos[0] ? (
                      <img src={pet.photos[0]} alt={pet.name} className="w-14 h-14 rounded-xl object-cover shrink-0 border border-stone-200" />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-[#FAF7F2] border border-stone-200 flex items-center justify-center shrink-0">
                        <PawPrint className="w-5 h-5 text-stone-400" />
                      </div>
                    )}
                    <div className="min-w-0 pr-5">
                      <h4 className="font-bold text-sm text-stone-900 truncate">{pet.name}</h4>
                      <p className="text-stone-500 capitalize">{pet.species} · {pet.breed}</p>
                      <p className="text-[11px] text-stone-600 truncate">Refugio: {pet.shelterName}</p>
                    </div>
                  </div>
                  {dist !== null && (
                    <p className="text-[11px] font-semibold text-[#c85a32]">A {dist} km de tu ubicación</p>
                  )}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onSelectPet(pet)}
                      className="flex-1 py-2 px-3 rounded-xl bg-[#c85a32] hover:bg-[#b04d28] text-white font-semibold cursor-pointer"
                    >
                      Ver ficha de adopción
                    </button>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${pet.location.lat},${pet.location.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50"
                      title="Abrir ubicación en Google Maps"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              );
            })()}

            {selectedItem.type === 'shelter' && selectedItem.data.shelterData && (() => {
              const s = selectedItem.data.shelterData;
              const dist = calculateDistance(s.lat, s.lng);
              return (
                <div className="space-y-2 text-xs pr-4">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#1d3d2a] bg-[#edf4ee] px-2 py-0.5 rounded">
                    <ShieldCheck className="w-3 h-3" /> Refugio Verificado
                  </span>
                  <h4 className="font-bold text-sm text-stone-900">{s.name}</h4>
                  <p className="text-stone-600">{s.address || 'Dirección registrada'}</p>
                  {s.phone && <p className="text-[11px] text-stone-500">Tel: {s.phone}</p>}
                  {s.schedule && <p className="text-[11px] text-stone-500">Horario: {s.schedule}</p>}
                  {dist !== null && (
                    <p className="text-[11px] font-semibold text-[#1d3d2a]">A {dist} km de tu ubicación</p>
                  )}
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${s.lat},${s.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1d3d2a] hover:underline pt-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Cómo llegar en Google Maps</span>
                  </a>
                </div>
              );
            })()}

            {selectedItem.type === 'lost' && (() => {
              const lost = selectedItem.data;
              const dist = calculateDistance(lost.lastSeenLocation.lat, lost.lastSeenLocation.lng);
              return (
                <div className="space-y-2.5 text-xs">
                  <span className="inline-flex items-center gap-1 bg-rose-100 text-[#b83824] text-[10px] font-bold uppercase px-2 py-0.5 rounded">
                    <Radio className="w-3 h-3" /> SOS Mascota Perdida
                  </span>
                  <div className="flex items-center gap-3">
                    {lost.photoURL && (
                      <img src={lost.photoURL} alt={lost.petName} className="w-12 h-12 rounded-xl object-cover shrink-0 border border-stone-200" />
                    )}
                    <div className="min-w-0 pr-4">
                      <h4 className="font-bold text-sm text-stone-900">Se busca a {lost.petName}</h4>
                      <p className="text-stone-500">{lost.breed} · Visto: {lost.lastSeenDate}</p>
                      <p className="text-[#b83824] font-semibold">Tel: {lost.contactPhone}</p>
                    </div>
                  </div>
                  {dist !== null && (
                    <p className="text-[11px] font-semibold text-[#b83824]">
                      A {dist} km de ti {dist <= 5 ? '(Dentro de radio 5 km)' : ''}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectLostPet(lost)}
                    className="w-full py-2 px-3 rounded-xl bg-[#b83824] hover:bg-[#992d1c] text-white font-semibold cursor-pointer"
                  >
                    Ver alerta SOS
                  </button>
                </div>
              );
            })()}
          </div>
        )}

        {/* Bottom Status Pill */}
        <div className="absolute bottom-4 left-4 right-4 z-[350] pointer-events-none flex justify-center">
          <div className="pointer-events-auto max-w-xl bg-[#1d3d2a]/92 text-white backdrop-blur-md px-4 py-2 rounded-2xl text-xs flex items-center gap-2.5 shadow-lg border border-white/10">
            <Compass className="w-4 h-4 text-[#e59b7d] shrink-0" />
            <p className="text-[11px] leading-tight text-white/90">
              {userLocation ? (
                <>
                  <strong>Radio de cercanía 5 km activo:</strong> {userLocation.city || `${userLocation.lat.toFixed(3)}, ${userLocation.lng.toFixed(3)}`}. Tocá cualquier pin para ver detalles.
                </>
              ) : (
                <>
                  <strong>Mapa interactivo de calles y satélite:</strong> Buscá tu barrio, usá tu GPS o tocá "Marcar en el mapa" para ver mascotas y refugios cerca tuyo.
                </>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Directory list below the map */}
      {totalPins > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {visiblePets.slice(0, 6).map(pet => {
            const dist = calculateDistance(pet.location.lat, pet.location.lng);
            return (
              <button
                key={`card-pet-${pet.id}`}
                type="button"
                onClick={() => {
                  flyToPoint(pet.location.lat, pet.location.lng);
                  setSelectedItem({ type: 'pet', data: pet });
                }}
                className="bg-white hover:bg-[#FAF7F2] rounded-2xl p-3 border border-[#e8e2d5] text-left flex items-center gap-3 transition-colors cursor-pointer"
              >
                <span className="w-9 h-9 rounded-full bg-[#c85a32]/15 text-[#c85a32] flex items-center justify-center shrink-0 text-base">
                  {pet.species === 'gato' ? '🐱' : '🐶'}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-stone-900 truncate">{pet.name}</p>
                  <p className="text-[11px] text-stone-500 truncate">{pet.shelterName}</p>
                </div>
                {dist !== null && (
                  <span className="text-[11px] font-semibold text-[#c85a32] shrink-0">{dist} km</span>
                )}
              </button>
            );
          })}
          {visibleShelters.slice(0, 6).map(shelter => {
            if (!shelter.shelterData) return null;
            const dist = calculateDistance(shelter.shelterData.lat, shelter.shelterData.lng);
            return (
              <button
                key={`card-shelter-${shelter.id}`}
                type="button"
                onClick={() => {
                  if (!shelter.shelterData) return;
                  flyToPoint(shelter.shelterData.lat, shelter.shelterData.lng);
                  setSelectedItem({ type: 'shelter', data: shelter });
                }}
                className="bg-white hover:bg-[#FAF7F2] rounded-2xl p-3 border border-[#e8e2d5] text-left flex items-center gap-3 transition-colors cursor-pointer"
              >
                <span className="w-9 h-9 rounded-xl bg-[#1d3d2a]/12 text-[#1d3d2a] flex items-center justify-center shrink-0 text-base">
                  🏠
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-stone-900 truncate">{shelter.shelterData.name}</p>
                  <p className="text-[11px] text-stone-500 truncate">{shelter.shelterData.address || 'Refugio verificado'}</p>
                </div>
                {dist !== null && (
                  <span className="text-[11px] font-semibold text-[#1d3d2a] shrink-0">{dist} km</span>
                )}
              </button>
            );
          })}
          {visibleLost.slice(0, 6).map(lost => {
            const dist = calculateDistance(lost.lastSeenLocation.lat, lost.lastSeenLocation.lng);
            return (
              <button
                key={`card-lost-${lost.id}`}
                type="button"
                onClick={() => {
                  flyToPoint(lost.lastSeenLocation.lat, lost.lastSeenLocation.lng);
                  setSelectedItem({ type: 'lost', data: lost });
                }}
                className="bg-white hover:bg-rose-50/50 rounded-2xl p-3 border border-rose-200 text-left flex items-center gap-3 transition-colors cursor-pointer"
              >
                <span className="w-9 h-9 rounded-full bg-rose-100 text-[#b83824] flex items-center justify-center shrink-0 text-base">
                  🚨
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-stone-900 truncate">SOS {lost.petName}</p>
                  <p className="text-[11px] text-stone-500 truncate">{lost.breed} · {lost.lastSeenDate}</p>
                </div>
                {dist !== null && (
                  <span className="text-[11px] font-semibold text-[#b83824] shrink-0">{dist} km</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
