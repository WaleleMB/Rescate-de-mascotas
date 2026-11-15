import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { useApp } from '../context/AppContext';
import { Pet, LostPetReport } from '../types';
import { Navigation, Compass } from 'lucide-react';

interface MapViewProps {
  onSelectPet: (pet: Pet) => void;
  onSelectLostPet: (lostPet: LostPetReport) => void;
}

export const MapView: React.FC<MapViewProps> = ({ onSelectPet, onSelectLostPet }) => {
  const { pets, shelters, lostPets, userLocation, requestGeolocation, calculateDistance } = useApp();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const [activeFilter, setActiveFilter] = useState<'all' | 'pets' | 'shelters' | 'lost'>('all');

  const activePets = pets.filter(
    p => p.reportsCount < 5 && p.status !== 'adoptado' && (p.location.lat !== 0 || p.location.lng !== 0)
  );
  const activeShelters = shelters.filter(
    s => s.shelterData && (s.shelterData.lat !== 0 || s.shelterData.lng !== 0)
  );
  const activeLost = lostPets.filter(
    p => !p.resolved && (p.lastSeenLocation.lat !== 0 || p.lastSeenLocation.lng !== 0)
  );

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const initialCoords: [number, number] = userLocation
        ? [userLocation.lat, userLocation.lng]
        : activePets[0]
          ? [activePets[0].location.lat, activePets[0].location.lng]
          : activeShelters[0]?.shelterData
            ? [activeShelters[0].shelterData.lat, activeShelters[0].shelterData.lng]
            : [0, 0];

      const initialZoom = userLocation || activePets[0] || activeShelters[0] ? 13 : 2;

      const map = L.map(mapContainerRef.current, {
        zoomControl: true,
        scrollWheelZoom: true
      }).setView(initialCoords, initialZoom);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
      }).addTo(map);

      mapInstanceRef.current = map;
      markersLayerRef.current = L.layerGroup().addTo(map);
    }
  }, []);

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
          <div style="background-color: #1d3d2a; width: 22px; height: 22px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 12px rgba(29,61,42,0.6); position: relative;"></div>
        `,
        iconSize: [22, 22],
        iconAnchor: [11, 11]
      });

      const userMarker = L.marker([userLocation.lat, userLocation.lng], { icon: userIcon })
        .bindPopup(`
          <div class="p-3 text-xs text-stone-800">
            <p class="font-bold text-[#1d3d2a]">Tu ubicación actual</p>
            <p class="text-stone-500 mt-0.5">${userLocation.city || 'Detectada por GPS'}</p>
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
      activePets.forEach((pet) => {
        bounds.push([pet.location.lat, pet.location.lng]);
        const dist = calculateDistance(pet.location.lat, pet.location.lng);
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
          <div class="p-3 max-w-[200px]">
            ${pet.photos[0] ? `<img src="${pet.photos[0]}" alt="${pet.name}" class="w-full h-24 object-cover rounded-lg mb-2" />` : ''}
            <div class="font-bold text-stone-900 text-sm flex items-center justify-between">
              <span>${pet.name}</span>
              <span class="text-xs px-1.5 py-0.5 rounded ${pet.status === 'en_adopcion' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">${pet.status === 'en_adopcion' ? 'En Adopción' : 'En Proceso'}</span>
            </div>
            <p class="text-xs text-stone-500 capitalize">${pet.species} · ${pet.breed}</p>
            <p class="text-[11px] text-stone-600 mt-1">Refugio: <strong>${pet.shelterName}</strong></p>
            ${dist !== null ? `<p class="text-[11px] text-[#c85a32] font-semibold mt-1">A ${dist} km de ti</p>` : ''}
          </div>
        `);
        marker.on('dblclick', () => onSelectPet(pet));
        layer.addLayer(marker);
      });
    }

    if (activeFilter === 'all' || activeFilter === 'shelters') {
      activeShelters.forEach((shelter) => {
        if (!shelter.shelterData) return;
        bounds.push([shelter.shelterData.lat, shelter.shelterData.lng]);
        const sIcon = L.divIcon({
          className: 'shelter-marker',
          html: `
            <div style="background-color: #1d3d2a; color: white; width: 34px; height: 34px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 16px; border: 2.5px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.25);">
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
            <h4 class="font-bold text-stone-900 text-sm mt-1.5">${shelter.shelterData.name}</h4>
            <p class="text-xs text-stone-600 mt-1">${shelter.shelterData.address || 'Dirección por confirmar'}</p>
            ${shelter.shelterData.phone ? `<p class="text-[11px] text-stone-500 mt-1">Tel: ${shelter.shelterData.phone}</p>` : ''}
            ${shelter.shelterData.schedule ? `<p class="text-[11px] text-stone-500">Horario: ${shelter.shelterData.schedule}</p>` : ''}
          </div>
        `);
        layer.addLayer(sMarker);
      });
    }

    if (activeFilter === 'all' || activeFilter === 'lost') {
      activeLost.forEach((lost) => {
        bounds.push([lost.lastSeenLocation.lat, lost.lastSeenLocation.lng]);
        const dist = calculateDistance(lost.lastSeenLocation.lat, lost.lastSeenLocation.lng);
        const isNearby = dist !== null && dist <= 5;

        const lostIcon = L.divIcon({
          className: 'lost-marker',
          html: `
            <div style="background-color: #b83824; color: white; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 16px; border: 3px solid white; box-shadow: 0 0 12px rgba(184,56,36,0.8);">
              🚨
            </div>
          `,
          iconSize: [36, 36],
          iconAnchor: [18, 18]
        });

        const lostMarker = L.marker([lost.lastSeenLocation.lat, lost.lastSeenLocation.lng], { icon: lostIcon });
        lostMarker.bindPopup(`
          <div class="p-3 max-w-[220px]">
            <div class="bg-rose-100 text-[#b83824] text-[10px] font-bold uppercase px-2 py-0.5 rounded inline-block">SOS Mascota Perdida</div>
            ${lost.photoURL ? `<img src="${lost.photoURL}" alt="${lost.petName}" class="w-full h-24 object-cover rounded-lg my-2" />` : ''}
            <h4 class="font-bold text-stone-900 text-sm">Se busca a ${lost.petName}</h4>
            <p class="text-xs text-stone-600">${lost.breed} · Visto: ${lost.lastSeenDate}</p>
            <p class="text-xs text-[#b83824] font-semibold mt-1">Contacto: ${lost.contactPhone}</p>
            ${dist !== null ? `<p class="text-xs ${isNearby ? 'text-[#b83824] font-bold bg-rose-50 p-1 rounded mt-1' : 'text-stone-500'}">A ${dist} km de ti ${isNearby ? '(Radio 5 km)' : ''}</p>` : ''}
          </div>
        `);
        lostMarker.on('dblclick', () => onSelectLostPet(lost));
        layer.addLayer(lostMarker);
      });
    }

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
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

  return (
    <div className="relative w-full h-[650px] rounded-3xl overflow-hidden border border-[#e8e2d5] shadow-md">
      <div ref={mapContainerRef} className="w-full h-full" />

      <div className="absolute top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center bg-[#faf7f2]/95 backdrop-blur-md p-1.5 rounded-2xl shadow-md border border-[#e2dcd0] text-xs font-medium">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-3 py-1.5 rounded-xl transition-colors cursor-pointer ${
              activeFilter === 'all' ? 'bg-[#1d3d2a] text-white shadow-xs' : 'text-stone-700 hover:text-stone-900'
            }`}
          >
            Todos ({activePets.length + activeLost.length + activeShelters.length})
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

        <button
          onClick={centerOnUser}
          className="pointer-events-auto flex items-center gap-1.5 px-3.5 py-2 bg-white/95 hover:bg-white text-stone-800 text-xs font-semibold rounded-2xl shadow-md border border-[#e2dcd0] backdrop-blur-md transition-all active:scale-95 cursor-pointer"
        >
          <Navigation className="w-3.5 h-3.5 text-[#1d3d2a]" />
          <span>Mi Ubicación</span>
        </button>
      </div>

      <div className="absolute bottom-4 left-4 right-4 z-20 pointer-events-none flex justify-center">
        <div className="pointer-events-auto max-w-md bg-[#1d3d2a]/90 text-white backdrop-blur-md px-4 py-2 rounded-2xl text-xs flex items-center gap-2.5 shadow-lg border border-white/10">
          <Compass className="w-4 h-4 text-[#e59b7d] shrink-0" />
          <p className="text-[11px] leading-tight text-white/90">
            <strong>Geofencing 5 km activo:</strong> Activa tu ubicación GPS para ver el radio de cercanía y alertas cercanas.
          </p>
        </div>
      </div>
    </div>
  );
};
