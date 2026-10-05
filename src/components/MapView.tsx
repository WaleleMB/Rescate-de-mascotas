import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { useApp } from '../context/AppContext';
import { Pet, LostPetReport } from '../types';
import { INITIAL_SHELTERS } from '../lib/initialData';
import { MapPin, Navigation, Compass, AlertTriangle, ShieldCheck, Heart, Eye } from 'lucide-react';

interface MapViewProps {
  onSelectPet: (pet: Pet) => void;
  onSelectLostPet: (lostPet: LostPetReport) => void;
}

export const MapView: React.FC<MapViewProps> = ({ onSelectPet, onSelectLostPet }) => {
  const { pets, lostPets, userLocation, requestGeolocation, calculateDistance } = useApp();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const [activeFilter, setActiveFilter] = useState<'all' | 'pets' | 'shelters' | 'lost'>('all');

  // Filter valid pets that haven't been hidden (>4 reports)
  const activePets = pets.filter(p => p.reportsCount < 5 && p.status !== 'adoptado');
  const activeLost = lostPets.filter(p => !p.resolved);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Center coords
    const initialLat = userLocation?.lat || -34.5880;
    const initialLng = userLocation?.lng || -34.4300;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        zoomControl: true,
        scrollWheelZoom: true
      }).setView([initialLat, initialLng], 13);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
      }).addTo(map);

      mapInstanceRef.current = map;
      markersLayerRef.current = L.layerGroup().addTo(map);
    }

    return () => {
      // Keep instance or cleanup on unmount
    };
  }, []);

  // Update markers when filters or locations change
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    // 1. Draw User Location & 5km Geofence Circle (RF-13, RF-23)
    if (userLocation) {
      // User marker
      const userIcon = L.divIcon({
        className: 'user-marker',
        html: `
          <div style="background-color: #2563eb; width: 22px; height: 22px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 10px rgba(37,99,235,0.6); position: relative;">
            <div style="position: absolute; width: 40px; height: 40px; top: -12px; left: -12px; border-radius: 50%; background: rgba(37,99,235,0.15); animation: pulse 2s infinite;"></div>
          </div>
        `,
        iconSize: [22, 22],
        iconAnchor: [11, 11]
      });

      const userMarker = L.marker([userLocation.lat, userLocation.lng], { icon: userIcon })
        .bindPopup(`
          <div class="p-3 text-xs text-stone-800">
            <p class="font-bold text-blue-700">📍 Tu ubicación actual (RF-13)</p>
            <p class="text-stone-500 mt-0.5">${userLocation.city || 'Detectada por GPS'}</p>
            <p class="text-[11px] text-blue-600 mt-1">Círculo: Radio de geofencing de 5 km (RF-23)</p>
          </div>
        `);
      layer.addLayer(userMarker);

      // 5km Geofence circle
      const circle = L.circle([userLocation.lat, userLocation.lng], {
        radius: 5000, // 5 km
        color: '#f59e0b',
        fillColor: '#fef3c7',
        fillOpacity: 0.12,
        weight: 1.5,
        dashArray: '4, 4'
      });
      layer.addLayer(circle);
    }

    // 2. Add Pets in Adoption (Amber/Green paw pins)
    if (activeFilter === 'all' || activeFilter === 'pets') {
      activePets.forEach((pet) => {
        const dist = calculateDistance(pet.location.lat, pet.location.lng);
        const petIcon = L.divIcon({
          className: 'pet-marker',
          html: `
            <div style="background-color: ${pet.isUrgent ? '#dc2626' : '#d97706'}; color: white; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; border: 2.5px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.25); cursor: pointer; transition: transform 0.2s;">
              ${pet.species === 'gato' ? '🐱' : '🐶'}
            </div>
          `,
          iconSize: [34, 34],
          iconAnchor: [17, 17]
        });

        const marker = L.marker([pet.location.lat, pet.location.lng], { icon: petIcon });
        marker.bindPopup(`
          <div class="p-3 max-w-[200px]">
            <img src="${pet.photos[0]}" alt="${pet.name}" class="w-full h-24 object-cover rounded-lg mb-2" />
            <div class="font-bold text-stone-900 text-sm flex items-center justify-between">
              <span>${pet.name}</span>
              <span class="text-xs px-1.5 py-0.5 rounded ${pet.status === 'en_adopcion' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">${pet.status === 'en_adopcion' ? 'En Adopción' : 'En Proceso'}</span>
            </div>
            <p class="text-xs text-stone-500 capitalize">${pet.species} · ${pet.breed}</p>
            <p class="text-[11px] text-stone-600 mt-1">Refugio: <strong>${pet.shelterName}</strong></p>
            ${dist !== null ? `<p class="text-[11px] text-amber-700 font-semibold mt-1">📍 A ${dist} km de ti</p>` : ''}
          </div>
        `);

        marker.on('click', () => {
          // allow opening details
        });

        layer.addLayer(marker);
      });
    }

    // 3. Add Verified Shelters (Blue pins)
    if (activeFilter === 'all' || activeFilter === 'shelters') {
      INITIAL_SHELTERS.forEach((shelter) => {
        if (!shelter.shelterData) return;
        const sIcon = L.divIcon({
          className: 'shelter-marker',
          html: `
            <div style="background-color: #059669; color: white; width: 34px; height: 34px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 16px; border: 2.5px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.25);">
              🏠
            </div>
          `,
          iconSize: [34, 34],
          iconAnchor: [17, 17]
        });

        const sMarker = L.marker([shelter.shelterData.lat, shelter.shelterData.lng], { icon: sIcon });
        sMarker.bindPopup(`
          <div class="p-3 max-w-[220px]">
            <span class="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">Refugio Verificado (RF-4)</span>
            <h4 class="font-bold text-stone-900 text-sm mt-1.5">${shelter.shelterData.name}</h4>
            <p class="text-xs text-stone-600 mt-1">${shelter.shelterData.address}</p>
            <p class="text-[11px] text-stone-500 mt-1">📞 ${shelter.shelterData.phone}</p>
            <p class="text-[11px] text-stone-500">⏰ ${shelter.shelterData.schedule}</p>
          </div>
        `);
        layer.addLayer(sMarker);
      });
    }

    // 4. Add Lost Pets SOS (Red blinking pins) (RF-22, RF-23)
    if (activeFilter === 'all' || activeFilter === 'lost') {
      activeLost.forEach((lost) => {
        const dist = calculateDistance(lost.lastSeenLocation.lat, lost.lastSeenLocation.lng);
        const isNearby = dist !== null && dist <= 5;

        const lostIcon = L.divIcon({
          className: 'lost-marker',
          html: `
            <div style="background-color: #e11d48; color: white; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 16px; border: 3px solid white; box-shadow: 0 0 12px rgba(225,29,72,0.8); animation: bounce 1.5s infinite;">
              🚨
            </div>
          `,
          iconSize: [36, 36],
          iconAnchor: [18, 18]
        });

        const lostMarker = L.marker([lost.lastSeenLocation.lat, lost.lastSeenLocation.lng], { icon: lostIcon });
        lostMarker.bindPopup(`
          <div class="p-3 max-w-[220px]">
            <div class="bg-rose-100 text-rose-700 text-[10px] font-bold uppercase px-2 py-0.5 rounded inline-block">SOS Mascota Perdida (RF-22)</div>
            <img src="${lost.photoURL}" alt="${lost.petName}" class="w-full h-24 object-cover rounded-lg my-2" />
            <h4 class="font-bold text-stone-900 text-sm">Se busca a ${lost.petName}</h4>
            <p class="text-xs text-stone-600">${lost.breed} · Visto: ${lost.lastSeenDate}</p>
            <p class="text-xs text-rose-600 font-semibold mt-1">📞 Contacto: ${lost.contactPhone}</p>
            ${dist !== null ? `<p class="text-xs ${isNearby ? 'text-rose-700 font-bold bg-rose-50 p-1 rounded mt-1' : 'text-stone-500'}">📍 A ${dist} km de ti ${isNearby ? '(Dentro de radio 5km)' : ''}</p>` : ''}
          </div>
        `);
        layer.addLayer(lostMarker);
      });
    }

  }, [activePets, activeLost, userLocation, activeFilter]);

  const centerOnUser = () => {
    requestGeolocation();
    if (mapInstanceRef.current && userLocation) {
      mapInstanceRef.current.setView([userLocation.lat, userLocation.lng], 14, { animate: true });
    }
  };

  return (
    <div className="relative w-full h-[650px] rounded-3xl overflow-hidden border border-stone-200 shadow-md">
      {/* Map Element */}
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* Floating Controls Bar */}
      <div className="absolute top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {/* Interactive Filter Pills */}
        <div className="pointer-events-auto flex items-center bg-white/95 backdrop-blur-md p-1.5 rounded-2xl shadow-md border border-stone-200/80 text-xs font-medium">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-3 py-1.5 rounded-xl transition-colors ${
              activeFilter === 'all' ? 'bg-amber-600 text-white shadow-xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Todos ({activePets.length + activeLost.length + INITIAL_SHELTERS.length})
          </button>
          <button
            onClick={() => setActiveFilter('pets')}
            className={`px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1 ${
              activeFilter === 'pets' ? 'bg-amber-600 text-white shadow-xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <span>🐾 Mascotas</span>
            <span className="text-[10px] opacity-75">({activePets.length})</span>
          </button>
          <button
            onClick={() => setActiveFilter('shelters')}
            className={`px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1 ${
              activeFilter === 'shelters' ? 'bg-emerald-600 text-white shadow-xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <span>🏠 Refugios</span>
            <span className="text-[10px] opacity-75">({INITIAL_SHELTERS.length})</span>
          </button>
          <button
            onClick={() => setActiveFilter('lost')}
            className={`px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1 ${
              activeFilter === 'lost' ? 'bg-rose-600 text-white shadow-xs' : 'text-stone-600 hover:text-rose-700'
            }`}
          >
            <span>🚨 SOS Perdidos</span>
            <span className="text-[10px] opacity-75">({activeLost.length})</span>
          </button>
        </div>

        {/* Center on device location button (RF-13) */}
        <button
          onClick={centerOnUser}
          className="pointer-events-auto flex items-center gap-1.5 px-3.5 py-2 bg-white/95 hover:bg-white text-stone-800 text-xs font-semibold rounded-2xl shadow-md border border-stone-200 backdrop-blur-md transition-all active:scale-95"
        >
          <Navigation className="w-3.5 h-3.5 text-blue-600" />
          <span>Mi Ubicación</span>
        </button>
      </div>

      {/* Geofencing Radius Indicator Banner (RF-23) */}
      <div className="absolute bottom-4 left-4 right-4 z-20 pointer-events-none flex justify-center">
        <div className="pointer-events-auto max-w-md bg-stone-900/85 text-white backdrop-blur-md px-4 py-2 rounded-2xl text-xs flex items-center gap-2.5 shadow-lg border border-stone-700">
          <Compass className="w-4 h-4 text-amber-400 shrink-0" />
          <p className="text-[11px] leading-tight">
            <strong>Geofencing 5 km activo:</strong> El radio punteado amarillo alerta automáticamente si hay mascotas perdidas cerca de tus coordenadas.
          </p>
        </div>
      </div>
    </div>
  );
};
