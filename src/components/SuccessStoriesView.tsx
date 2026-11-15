import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Heart, 
  Sparkles, 
  Plus, 
  Camera, 
  Upload, 
  CheckCircle2, 
  X, 
  Quote,
  Share2,
  PawPrint
} from 'lucide-react';
import { SuccessStory } from '../types';

export const SuccessStoriesView: React.FC = () => {
  const { successStories, addSuccessStory, toggleLikeStory, currentUser, setAuthModalOpen } = useApp();
  const [modalOpen, setModalOpen] = useState(false);

  // Form State (zero hardcoded images)
  const [petName, setPetName] = useState('');
  const [beforePhotoURL, setBeforePhotoURL] = useState('');
  const [afterPhotoURL, setAfterPhotoURL] = useState('');
  const [storyText, setStoryText] = useState('');

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, target: 'before' | 'after') => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        if (target === 'before') setBeforePhotoURL(event.target.result as string);
        else setAfterPhotoURL(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleOpenModal = () => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    if (!petName.trim() || !storyText.trim()) return;

    await addSuccessStory({
      petName,
      adopterName: currentUser.displayName,
      adopterId: currentUser.id,
      beforePhotoURL,
      afterPhotoURL,
      story: storyText
    });

    setModalOpen(false);
    setPetName('');
    setBeforePhotoURL('');
    setAfterPhotoURL('');
    setStoryText('');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-[#1d3d2a] rounded-3xl p-7 text-white shadow-sm border border-[#162f20] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[#e59b7d] backdrop-blur-md text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5 text-[#e59b7d]" /> Muro de Amor & Esperanza
          </div>
          <h2 className="font-display text-2xl md:text-3xl font-bold">
            Historias de Éxito & Transformación
          </h2>
          <p className="text-white/80 text-xs md:text-sm max-w-xl mt-1">
            Los relatos de familias adoptantes que cambiaron la vida de un animal rescatado para siempre. ¡Inspira a otros compartiendo tu experiencia!
          </p>
        </div>

        <button
          onClick={handleOpenModal}
          className="px-5 py-3 rounded-2xl bg-[#c85a32] text-white hover:bg-[#b04d28] font-bold text-xs md:text-sm flex items-center gap-2 shadow-xs transition-all active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4 text-white" />
          <span>Publicar Historia</span>
        </button>
      </div>

      {/* Stories Grid */}
      {successStories.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-stone-200 space-y-3">
          <PawPrint className="w-10 h-10 text-stone-300 mx-auto" />
          <h3 className="font-display text-xl font-bold text-stone-900">
            Aún no hay historias publicadas
          </h3>
          <p className="text-xs text-stone-500 max-w-md mx-auto">
            ¿Adoptaste a tu compañero a través de Patitas a Casa? Sé el primero en compartir su transformación con la comunidad.
          </p>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {successStories.map(story => {
          const isLiked = currentUser ? story.likedBy?.includes(currentUser.id) : false;

          return (
            <article 
              key={story.id} 
              className="bg-white rounded-3xl border border-stone-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                {/* Before & After comparison grid */}
                <div className="grid grid-cols-2 relative bg-stone-100">
                  <div className="relative aspect-square">
                    {story.beforePhotoURL ? (
                      <img 
                        src={story.beforePhotoURL} 
                        alt="Antes del rescate" 
                        className="w-full h-full object-cover" 
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-stone-300">
                        <PawPrint className="w-10 h-10" />
                      </div>
                    )}
                    <span className="absolute bottom-2 left-2 text-[10px] font-bold uppercase bg-stone-900/80 text-white px-2 py-0.5 rounded backdrop-blur-xs">
                      El Rescate (Antes)
                    </span>
                  </div>

                  <div className="relative aspect-square">
                    {story.afterPhotoURL ? (
                      <img 
                        src={story.afterPhotoURL} 
                        alt="En su nuevo hogar" 
                        className="w-full h-full object-cover" 
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-stone-300">
                        <PawPrint className="w-10 h-10" />
                      </div>
                    )}
                    <span className="absolute bottom-2 right-2 text-[10px] font-bold uppercase bg-amber-600 text-white px-2 py-0.5 rounded shadow-xs">
                      En su Hogar (Ahora ✨)
                    </span>
                  </div>
                </div>

                {/* Content */}
                <div className="p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-display text-xl font-bold text-stone-900">
                        {story.petName}
                      </h3>
                      <p className="text-xs text-stone-500">Adoptado por: <strong>{story.adopterName}</strong></p>
                    </div>
                    <span className="text-[11px] text-stone-400 font-mono">{story.date}</span>
                  </div>

                  <p className="mt-3 text-xs text-stone-700 leading-relaxed italic bg-amber-50/40 p-3.5 rounded-2xl border border-amber-100/70">
                    "{story.story}"
                  </p>
                </div>
              </div>

              {/* Footer */}
              <div className="p-5 pt-0">
                <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
                  <button
                    onClick={() => toggleLikeStory(story.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      isLiked 
                        ? 'bg-rose-50 text-rose-600 border border-rose-200' 
                        : 'text-stone-600 hover:bg-stone-100'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                    <span>{story.likes} me gusta</span>
                  </button>

                  <span className="text-[11px] text-stone-400">
                    Familia Patitas a Casa
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      )}

      {/* CREATE STORY MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full border border-stone-200 shadow-2xl my-8 relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 p-2 text-stone-400 hover:text-stone-700"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="pb-3 border-b border-stone-100">
              <h3 className="font-display text-xl font-bold text-stone-900">
                Compartir Historia de Éxito
              </h3>
              <p className="text-xs text-stone-500">
                Muestra la transformación de tu mascota adoptada
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-stone-700 block mb-1">Nombre de la mascota</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Milo, Luna..."
                  value={petName}
                  onChange={(e) => setPetName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-stone-300"
                />
              </div>

              {/* Photos upload */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 text-center">
                  <span className="font-semibold text-stone-700 block mb-2">Foto "Antes / Rescate"</span>
                  {beforePhotoURL ? (
                    <img src={beforePhotoURL} alt="" className="w-full h-24 object-cover rounded-xl mb-2" />
                  ) : (
                    <div className="w-full h-24 rounded-xl bg-stone-200/70 flex items-center justify-center text-stone-400 mb-2">
                      <Camera className="w-6 h-6" />
                    </div>
                  )}
                  <label className="py-1 px-2.5 bg-stone-700 hover:bg-stone-800 text-white rounded-lg text-[11px] font-semibold cursor-pointer inline-block">
                    <span>Subir foto</span>
                    <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'before')} className="hidden" />
                  </label>
                </div>

                <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 text-center">
                  <span className="font-semibold text-stone-700 block mb-2">Foto "Ahora en su Hogar"</span>
                  {afterPhotoURL ? (
                    <img src={afterPhotoURL} alt="" className="w-full h-24 object-cover rounded-xl mb-2" />
                  ) : (
                    <div className="w-full h-24 rounded-xl bg-stone-200/70 flex items-center justify-center text-stone-400 mb-2">
                      <Camera className="w-6 h-6" />
                    </div>
                  )}
                  <label className="py-1 px-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[11px] font-semibold cursor-pointer inline-block">
                    <span>Subir foto</span>
                    <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'after')} className="hidden" />
                  </label>
                </div>
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">
                  Tu relato de adopción y convivencia
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Cuenta cómo se adaptó a tu hogar, sus travesuras y lo mucho que cambió sus vidas..."
                  value={storyText}
                  onChange={(e) => setStoryText(e.target.value)}
                  className="w-full p-3 rounded-xl border border-stone-300 focus:ring-2 focus:ring-amber-500"
                />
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
                  className="py-2.5 px-5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold shadow-xs"
                >
                  Publicar en el Muro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
