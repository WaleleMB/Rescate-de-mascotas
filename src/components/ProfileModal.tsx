import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { X, ShieldCheck, User, Camera, MapPin, Phone, Globe, Clock, Check } from 'lucide-react';

interface ProfileModalProps {
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ onClose }) => {
  const { currentUser, setCurrentUser, addNotification } = useApp();

  const [displayName, setDisplayName] = useState(currentUser.displayName);
  const [photoURL, setPhotoURL] = useState(currentUser.photoURL || '');
  const [phone, setPhone] = useState(currentUser.phone || '');
  const [locationZone, setLocationZone] = useState(currentUser.locationZone || '');

  // Shelter specific fields (RF-4)
  const [shelterName, setShelterName] = useState(currentUser.shelterData?.name || currentUser.displayName);
  const [description, setDescription] = useState(currentUser.shelterData?.description || '');
  const [address, setAddress] = useState(currentUser.shelterData?.address || '');
  const [website, setWebsite] = useState(currentUser.shelterData?.website || '');
  const [schedule, setSchedule] = useState(currentUser.shelterData?.schedule || '');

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

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    if (currentUser.role === 'refugio') {
      setCurrentUser(prev => ({
        ...prev,
        displayName: shelterName,
        photoURL,
        phone,
        locationZone: address,
        shelterData: {
          name: shelterName,
          description,
          address,
          phone,
          website,
          schedule,
          lat: prev.shelterData?.lat || -34.5828,
          lng: prev.shelterData?.lng || -58.4411,
          customQuestions: prev.shelterData?.customQuestions || []
        }
      }));
      addNotification('Perfil institucional actualizado', 'Los datos del refugio han sido guardados con éxito (RF-4).', 'system');
    } else {
      setCurrentUser(prev => ({
        ...prev,
        displayName,
        photoURL,
        phone,
        locationZone
      }));
      addNotification('Perfil de adoptante actualizado', 'Tus datos de residencia y contacto fueron actualizados (RF-3).', 'system');
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs overflow-y-auto">
      <div 
        className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-stone-200 p-6 my-8 animate-in fade-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-stone-400 hover:text-stone-700"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="pb-3 border-b border-stone-100 flex items-center gap-3">
          <div className="relative w-14 h-14 rounded-2xl bg-amber-100 overflow-hidden border border-stone-200 shrink-0">
            {photoURL ? (
              <img src={photoURL} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-amber-700 font-bold text-xl">
                {displayName.charAt(0)}
              </div>
            )}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="font-display text-xl font-bold text-stone-900">
                {currentUser.role === 'refugio' ? 'Perfil Institucional de Refugio (RF-4)' : 'Gestión de Perfil Adoptante (RF-3)'}
              </h3>
            </div>
            <p className="text-xs text-stone-500">
              {currentUser.email} · Rol: <strong className="capitalize">{currentUser.role}</strong>
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-3.5 text-xs">
          {/* Photo upload */}
          <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 flex items-center justify-between">
            <span className="font-semibold text-stone-700">Foto o Logo:</span>
            <label className="py-1.5 px-3 bg-stone-800 hover:bg-stone-900 text-white rounded-xl text-xs font-semibold cursor-pointer flex items-center gap-1">
              <Camera className="w-3.5 h-3.5" />
              <span>Cambiar imagen</span>
              <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>

          {currentUser.role === 'adoptante' ? (
            /* ADOPTER FIELDS (RF-3) */
            <>
              <div>
                <label className="font-semibold text-stone-700 block mb-1">Nombre Completo</label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-stone-300"
                />
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">Teléfono de Contacto (RF-3)</label>
                <input
                  type="tel"
                  required
                  placeholder="+54 9 11 ..."
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-stone-300"
                />
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">Zona de Residencia (Barrio, Ciudad)</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Palermo Soho, CABA"
                  value={locationZone}
                  onChange={(e) => setLocationZone(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-stone-300"
                />
              </div>
            </>
          ) : (
            /* SHELTER FIELDS (RF-4) */
            <>
              <div>
                <label className="font-semibold text-stone-700 block mb-1">Nombre Oficial del Refugio</label>
                <input
                  type="text"
                  required
                  value={shelterName}
                  onChange={(e) => setShelterName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-stone-300"
                />
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">Descripción de la Organización</label>
                <textarea
                  rows={2}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-stone-300"
                />
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">Dirección Física Verificada (RF-4)</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-stone-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-stone-700 block mb-1">Teléfono de Contacto</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-stone-300"
                  />
                </div>
                <div>
                  <label className="font-semibold text-stone-700 block mb-1">Sitio Web / Red Social</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-stone-300"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">Horarios de Atención al Público</label>
                <input
                  type="text"
                  value={schedule}
                  onChange={(e) => setSchedule(e.target.value)}
                  placeholder="Lunes a Sábado de 10 a 18 hs"
                  className="w-full p-2.5 rounded-xl border border-stone-300"
                />
              </div>
            </>
          )}

          <div className="pt-3 flex justify-end gap-2 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-4 rounded-xl border border-stone-300 text-stone-700 font-semibold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="py-2.5 px-5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold shadow-xs"
            >
              Guardar Cambios
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
