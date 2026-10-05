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
  Share2
} from 'lucide-react';
import { SuccessStory } from '../types';

export const SuccessStoriesView: React.FC = () => {
  const { successStories, addSuccessStory, toggleLikeStory, currentUser } = useApp();
  const [modalOpen, setModalOpen] = useState(false);

  // Form State
  const [petName, setPetName] = useState('');
  const [beforePhotoURL, setBeforePhotoURL] = useState('https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=600&q=80');
  const [afterPhotoURL, setAfterPhotoURL] = useState('https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=600&q=80');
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!petName.trim() || !storyText.trim()) return;

    addSuccessStory({
      petName,
      adopterName: currentUser.displayName,
      adopterId: currentUser.id,
      beforePhotoURL,
      afterPhotoURL,
      story: storyText
    });

    setModalOpen(false);
    setPetName('');
    setStoryText('');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 rounded-3xl p-6 text-white shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-200" /> Muro de Amor & Esperanza (RF-28)
          </div>
          <h2 className="font-display text-2xl md:text-3xl font-bold">
            Historias de Éxito & Transformación
          </h2>
          <p className="text-white/90 text-xs md:text-sm max-w-xl mt-1">
            Los relatos de familias adoptantes que cambiaron la vida de un animal rescatado para siempre. ¡Inspira a otros compartiendo tu experiencia!
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="px-5 py-3 rounded-2xl bg-white text-stone-900 hover:bg-stone-50 font-bold text-xs md:text-sm flex items-center gap-2 shadow-md transition-all active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4 text-amber-600" />
          <span>Publicar Historia (RF-28)</span>
        </button>
      </div>

      {/* Stories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {successStories.map(story => {
          const isLiked = story.likedBy?.includes(currentUser.id);

          return (
            <article 
              key={story.id} 
              className="bg-white rounded-3xl border border-stone-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                {/* Before & After comparison grid */}
                <div className="grid grid-cols-2 relative bg-stone-100">
                  <div className="relative aspect-square">
                    <img 
                      src={story.beforePhotoURL} 
                      alt="Antes del rescate" 
                      className="w-full h-full object-cover" 
                    />
                    <span className="absolute bottom-2 left-2 text-[10px] font-bold uppercase bg-stone-900/80 text-white px-2 py-0.5 rounded backdrop-blur-xs">
                      El Rescate (Antes)
                    </span>
                  </div>

                  <div className="relative aspect-square">
                    <img 
                      src={story.afterPhotoURL} 
                      alt="En su nuevo hogar" 
                      className="w-full h-full object-cover" 
                    />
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
                Compartir Historia de Éxito (RF-28)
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
                  <img src={beforePhotoURL} alt="" className="w-full h-24 object-cover rounded-xl mb-2" />
                  <label className="py-1 px-2.5 bg-stone-700 hover:bg-stone-800 text-white rounded-lg text-[11px] font-semibold cursor-pointer inline-block">
                    <span>Subir foto</span>
                    <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'before')} className="hidden" />
                  </label>
                </div>

                <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 text-center">
                  <span className="font-semibold text-stone-700 block mb-2">Foto "Ahora en su Hogar"</span>
                  <img src={afterPhotoURL} alt="" className="w-full h-24 object-cover rounded-xl mb-2" />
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
                  Publicar en el Muro (RF-28)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
