import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { geocodeAddress } from '../lib/geocode';
import { 
  AlertCircle, 
  MapPin, 
  Phone, 
  Plus, 
  Camera, 
  Upload, 
  CheckCircle2, 
  X, 
  Share2, 
  Radio, 
  ShieldAlert,
  Compass,
  PawPrint,
  Search,
  Loader2
} from 'lucide-react';

export const LostPetsView: React.FC = () => {
  const { 
    lostPets, 
    reportLostPet, 
    resolveLostPet, 
    currentUser, 
    userLocation,
    requestGeolocation,
    calculateDistance,
    setAuthModalOpen
  } = useApp();

  const [modalOpen, setModalOpen] = useState(false);

  // Form State (zero hardcoded data)
  const [petName, setPetName] = useState('');
  const [species, setSpecies] = useState<'perro' | 'gato' | 'otro'>('perro');
  const [breed, setBreed] = useState('');
  const [description, setDescription] = useState('');
  const [distinctiveMarks, setDistinctiveMarks] = useState('');
  const [address, setAddress] = useState(userLocation?.city || '');
  const [lat, setLat] = useState<number>(userLocation?.lat ?? 0);
  const [lng, setLng] = useState<number>(userLocation?.lng ?? 0);
  const [lastSeenDate, setLastSeenDate] = useState('');
  const [contactPhone, setContactPhone] = useState(currentUser?.phone || '');
  const [reward, setReward] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [geocoding, setGeocoding] = useState(false);
  const [geoHint, setGeoHint] = useState<string | null>(null);
  const [awaitingGps, setAwaitingGps] = useState(false);

  useEffect(() => {
    if (awaitingGps && userLocation) {
      setLat(userLocation.lat);
      setLng(userLocation.lng);
      setAwaitingGps(false);
      setGeoHint('GPS capturado.');
    }
  }, [awaitingGps, userLocation]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const sharedTitle = params.get('share_title')?.trim() || '';
    const sharedText = params.get('share_text')?.trim() || '';
    const sharedUrl = params.get('share_url')?.trim() || '';
    if (sharedTitle || sharedText || sharedUrl) {
      if (sharedTitle) setPetName(sharedTitle);
      const combinedDesc = [sharedText, sharedUrl].filter(Boolean).join('\n');
      if (combinedDesc) setDescription(combinedDesc);
      setModalOpen(true);
    }

    const launchQueue = (window as unknown as {
      launchQueue?: {
        setConsumer: (
          cb: (launchParams: { files?: Array<{ getFile: () => Promise<File> }> }) => void
        ) => void;
      };
    }).launchQueue;

    if (launchQueue?.setConsumer) {
      launchQueue.setConsumer(async (launchParams) => {
        const handle = launchParams.files?.[0];
        if (!handle) return;
        const file = await handle.getFile();
        if (!file.type.startsWith('image/')) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          if (ev.target?.result) {
            setPhotoURL(ev.target.result as string);
            setModalOpen(true);
          }
        };
        reader.readAsDataURL(file);
      });
    }
  }, []);

  // Find if there are any urgent lost pets within 5km radius
  const nearbyAlerts = lostPets.filter(p => {
    if (p.resolved) return false;
    const dist = calculateDistance(p.lastSeenLocation.lat, p.lastSeenLocation.lng);
    return dist !== null && dist <= 5;
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setPhotoURL(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleOpenReportModal = () => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    setContactPhone(prev => prev || currentUser.phone || '');
    if (userLocation) {
      setLat(userLocation.lat);
      setLng(userLocation.lng);
    }
    setGeoHint(null);
    setModalOpen(true);
  };

  const handleApplyGps = () => {
    setGeoHint(null);
    if (userLocation) {
      setLat(userLocation.lat);
      setLng(userLocation.lng);
      setGeoHint('Coordenadas GPS aplicadas.');
    } else {
      setAwaitingGps(true);
      requestGeolocation();
    }
  };

  const handleGeocodeAddress = async () => {
    if (!address.trim()) {
      setGeoHint('Ingresá una dirección o esquina primero.');
      return;
    }
    setGeocoding(true);
    setGeoHint(null);
    try {
      const results = await geocodeAddress(address.trim());
      const first = results[0];
      if (!first) {
        setGeoHint('No encontramos esa dirección. Agregá ciudad o provincia.');
        return;
      }
      setLat(first.lat);
      setLng(first.lng);
      setGeoHint(`Ubicado en el mapa (${first.lat.toFixed(3)}, ${first.lng.toFixed(3)}).`);
    } catch {
      setGeoHint('No pudimos geocodificar la dirección.');
    } finally {
      setGeocoding(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }

    let finalLat = Number(lat) || userLocation?.lat || 0;
    let finalLng = Number(lng) || userLocation?.lng || 0;

    if (finalLat === 0 && finalLng === 0 && address.trim()) {
      try {
        const results = await geocodeAddress(address.trim());
        const first = results[0];
        if (first) {
          finalLat = first.lat;
          finalLng = first.lng;
        }
      } catch {
        // Proceed even if offline
      }
    }

    await reportLostPet({
      petName,
      species,
      breed: breed || 'Mestizo',
      description,
      distinctiveMarks,
      lastSeenLocation: {
        address,
        lat: finalLat,
        lng: finalLng
      },
      lastSeenDate,
      contactPhone,
      reward: reward || undefined,
      photoURL,
      reporterId: currentUser.id,
      reporterName: currentUser.displayName
    });

    setModalOpen(false);
    setPetName('');
    setBreed('');
    setDescription('');
    setDistinctiveMarks('');
    setLastSeenDate('');
    setReward('');
    setPhotoURL('');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Header */}
      <div className="bg-[#1d3d2a] rounded-3xl p-7 text-white shadow-sm relative overflow-hidden border border-[#162f20]">
        <div className="absolute -right-16 -top-16 w-80 h-80 rounded-full bg-[#b83824] opacity-15 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[#e59b7d] backdrop-blur-md text-xs font-bold uppercase tracking-wider mb-2">
              <Radio className="w-3.5 h-3.5 text-rose-400 animate-pulse" /> Red Comunitaria SOS
            </div>
            <h2 className="font-display text-2xl md:text-3xl font-bold">
              Mascotas Perdidas & Geofencing 5 km
            </h2>
            <p className="text-white/80 text-xs md:text-sm max-w-xl mt-1">
              Publica reportes con georreferenciación inmediata. Toda la comunidad ubicada en un radio de 5 km recibe una alerta push preventiva para maximizar las chances de reencuentro.
            </p>
          </div>

          <button
            onClick={handleOpenReportModal}
            className="px-5 py-3 rounded-2xl bg-[#c85a32] text-white hover:bg-[#b04d28] font-bold text-xs md:text-sm flex items-center gap-2 shadow-xs transition-all active:scale-95 shrink-0"
          >
            <Plus className="w-4 h-4 text-white" />
            <span>Reportar Mascota Perdida</span>
          </button>
        </div>
      </div>

      {/* Geofencing Active Emergency Banner */}
      {nearbyAlerts.length > 0 && (
        <div className="p-4 bg-[#fdf2ee] border border-[#f0c8ba] rounded-3xl shadow-xs flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-[#b83824] shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#732215] flex items-center gap-2">
              <span>Alerta de Búsqueda Activa:</span>
              <span className="bg-[#b83824] text-white px-2 py-0.2 rounded-full text-[10px]">
                {nearbyAlerts.length} cerca de ti
              </span>
            </h4>
            <p className="text-xs text-[#8c3629] mt-1">
              Hay {nearbyAlerts.length} mascota(s) reportada(s) como extraviada(s) dentro del radio de 5 km de tus coordenadas detectadas. Por favor revisa si las has visto por tu zona.
            </p>
          </div>
        </div>
      )}

      {/* Grid of Lost Pet Cards */}
      {lostPets.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-stone-200 space-y-3">
          <PawPrint className="w-10 h-10 text-stone-300 mx-auto" />
          <h3 className="font-display text-xl font-bold text-stone-900">
            No hay reportes activos de mascotas perdidas
          </h3>
          <p className="text-xs text-stone-500 max-w-md mx-auto">
            Si viste un animal desorientado o perdiste a tu compañero, publica una alerta comunitaria para activar el aviso de 5 km.
          </p>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {lostPets.map(report => {
          const dist = calculateDistance(report.lastSeenLocation.lat, report.lastSeenLocation.lng);
          const isNearby = dist !== null && dist <= 5;

          return (
            <div 
              key={report.id}
              className={`bg-white rounded-3xl border overflow-hidden shadow-xs flex flex-col justify-between transition-all ${
                report.resolved 
                  ? 'opacity-60 border-stone-200' 
                  : isNearby 
                    ? 'border-rose-400 ring-2 ring-rose-200 shadow-md' 
                    : 'border-stone-200 hover:shadow-md'
              }`}
            >
              <div>
                {/* Photo & Geofence Tag */}
                <div className="relative aspect-4/3 bg-stone-100 overflow-hidden">
                  {report.photoURL ? (
                    <img
                      src={report.photoURL}
                      alt={report.petName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-stone-100 text-stone-300">
                      <PawPrint className="w-12 h-12" />
                    </div>
                  )}
                  <div className="absolute top-3 left-3 flex flex-col gap-1 items-start">
                    {report.resolved ? (
                      <span className="px-2.5 py-1 bg-emerald-600 text-white font-bold text-xs rounded-lg shadow-xs flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> ¡Reencontrado!
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 bg-rose-600 text-white font-bold text-xs rounded-lg shadow-xs flex items-center gap-1 animate-pulse">
                        <AlertCircle className="w-3.5 h-3.5" /> Se busca urgente
                      </span>
                    )}

                    {isNearby && !report.resolved && (
                      <span className="px-2 py-0.5 bg-amber-500 text-white font-bold text-[10px] rounded-md shadow-xs flex items-center gap-1">
                        <Compass className="w-3 h-3" /> Radio 5 km (Cerca)
                      </span>
                    )}
                  </div>

                  {report.reward && !report.resolved && (
                    <div className="absolute bottom-3 right-3 bg-stone-900/85 backdrop-blur-xs text-amber-400 font-bold text-xs px-2.5 py-1 rounded-lg">
                      Recompensa: {report.reward}
                    </div>
                  )}

                  {dist !== null && (
                    <div className="absolute bottom-3 left-3 bg-stone-900/80 text-white text-[11px] font-medium px-2 py-1 rounded-md flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-rose-400" />
                      <span>a {dist} km de ti</span>
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-display text-xl font-bold text-stone-900">{report.petName}</h3>
                      <p className="text-xs text-stone-500 capitalize">{report.species} · {report.breed}</p>
                    </div>
                    <span className="text-[11px] text-stone-400 font-mono">{report.lastSeenDate}</span>
                  </div>

                  <div className="mt-3 p-3 bg-stone-50 rounded-2xl border border-stone-100 text-xs space-y-1.5">
                    <div>
                      <span className="text-stone-400 block text-[10px] uppercase font-bold">Último lugar visto:</span>
                      <span className="font-semibold text-stone-800 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                        {report.lastSeenLocation.address}
                      </span>
                    </div>
                    <div>
                      <span className="text-stone-400 block text-[10px] uppercase font-bold">Señas particulares:</span>
                      <span className="text-stone-700">{report.distinctiveMarks}</span>
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-stone-600 line-clamp-2">
                    {report.description}
                  </p>
                </div>
              </div>

              {/* Contact Actions */}
              <div className="p-5 pt-0">
                <div className="pt-3 border-t border-stone-100 flex items-center gap-2">
                  <a
                    href={`tel:${report.contactPhone}`}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Llamar: {report.contactPhone}</span>
                  </a>

                  {!report.resolved && currentUser && (
                    <button
                      onClick={() => resolveLostPet(report.id)}
                      title="Marcar como reencontrado"
                      className="p-2.5 rounded-xl border border-emerald-300 text-emerald-700 hover:bg-emerald-50 transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      )}

      {/* REPORT LOST PET MODAL (RF-22) */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full border border-stone-200 shadow-2xl my-8 relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 p-2 text-stone-400 hover:text-stone-700"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="pb-3 border-b border-stone-100 flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-xl font-bold text-stone-900">
                  Reportar Mascota Perdida
                </h3>
                <p className="text-xs text-stone-500">
                  Emitirá alerta comunitaria con radio de cercanía de 5 km
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-stone-700 block mb-1">Nombre del animal</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Toby"
                    value={petName}
                    onChange={(e) => setPetName(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-stone-300"
                  />
                </div>
                <div>
                  <label className="font-semibold text-stone-700 block mb-1">Especie</label>
                  <select
                    value={species}
                    onChange={(e) => setSpecies(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-stone-300"
                  >
                    <option value="perro">Perro</option>
                    <option value="gato">Gato</option>
                    <option value="otro">Otro</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-stone-700 block mb-1">Raza o cruza</label>
                  <input
                    type="text"
                    placeholder="Ej. Mestizo, Caniche..."
                    value={breed}
                    onChange={(e) => setBreed(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-stone-300"
                  />
                </div>
                <div>
                  <label className="font-semibold text-stone-700 block mb-1">¿Cuándo se perdió?</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Hoy 15:30 hs"
                    value={lastSeenDate}
                    onChange={(e) => setLastSeenDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-stone-300"
                  />
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <label className="font-semibold text-stone-700">Última ubicación vista (Dirección / Cruce de calles)</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleGeocodeAddress}
                      disabled={geocoding}
                      className="text-[11px] font-semibold text-[#1d3d2a] hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      {geocoding ? <Loader2 className="w-3 h-3 animate-spin" /> : <Search className="w-3 h-3" />}
                      <span>Ubicar dirección</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyGps}
                      className="text-[11px] font-semibold text-[#C85A32] hover:underline cursor-pointer"
                    >
                      {lat || lng ? `GPS listo (${lat.toFixed(3)}, ${lng.toFixed(3)})` : 'Capturar GPS actual'}
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Ej. Av. Rivadavia y Callao, Buenos Aires"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-stone-300"
                />
                {geoHint && (
                  <p className="text-[11px] text-[#C85A32] font-medium mt-1">{geoHint}</p>
                )}
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">Señas particulares (Collar, cicatriz, color de manchas)</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Collar rojo con cascabel, mancha blanca en oreja derecha"
                  value={distinctiveMarks}
                  onChange={(e) => setDistinctiveMarks(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-stone-300"
                />
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">Descripción de lo sucedido</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Se asustó con una bocina y salió corriendo hacia la avenida..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-stone-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-stone-700 block mb-1">Teléfono de contacto directo</label>
                  <input
                    type="tel"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-stone-300"
                  />
                </div>
                <div>
                  <label className="font-semibold text-stone-700 block mb-1">Recompensa (opcional)</label>
                  <input
                    type="text"
                    placeholder="Ej. $20.000 ARS"
                    value={reward}
                    onChange={(e) => setReward(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-stone-300"
                  />
                </div>
              </div>

              {/* Photo Upload */}
              <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200">
                <span className="font-semibold text-stone-700 block mb-2">Foto del animal perdido:</span>
                <div className="flex items-center gap-3">
                  {photoURL ? (
                    <img src={photoURL} alt="" className="w-14 h-14 rounded-xl object-cover border border-stone-300" />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-stone-200/70 border border-stone-300 flex items-center justify-center text-stone-400">
                      <Camera className="w-5 h-5" />
                    </div>
                  )}
                  <label className="py-2 px-3 bg-stone-800 hover:bg-stone-900 text-white rounded-xl text-xs font-semibold cursor-pointer">
                    <span>Subir de galería / cámara</span>
                    <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                  </label>
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="py-2.5 px-4 rounded-xl border border-stone-300 text-stone-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="py-2.5 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold shadow-xs"
                >
                  Publicar Alerta Comunitaria
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
