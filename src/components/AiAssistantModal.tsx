import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Sparkles, 
  X, 
  Send, 
  Bot, 
  Compass, 
  HeartHandshake, 
  CheckCircle2, 
  HelpCircle,
  ArrowRight,
  ShieldCheck,
  PawPrint
} from 'lucide-react';
import { getAiAdoptionAdvice, getAiMatchmaking } from '../lib/gemini';
import { Pet } from '../types';

interface AiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPet: (pet: Pet) => void;
}

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  isOpen,
  onClose,
  onSelectPet
}) => {
  const { pets } = useApp();
  const [activeTab, setActiveTab] = useState<'chat' | 'matchmaker'>('chat');

  // Chat State
  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'ai'; text: string }>>([
    {
      sender: 'ai',
      text: '¡Hola! Soy PatitasBot, tu asistente inteligente de adopción responsable impulsado por Google AI Studio. ¿En qué te puedo asesorar hoy? Puedo ayudarte a elegir la mascota ideal según tu rutina, darte pautas de adaptación para tu hogar o responder dudas veterinarias básicas.'
    }
  ]);
  const [inputQuery, setInputQuery] = useState('');
  const [loadingChat, setLoadingChat] = useState(false);

  // Matchmaker Quiz State
  const [homeType, setHomeType] = useState('Departamento');
  const [hasYard, setHasYard] = useState(false);
  const [hoursAlone, setHoursAlone] = useState('4 a 6 horas');
  const [hasChildren, setHasChildren] = useState(false);
  const [hasOtherPets, setHasOtherPets] = useState(false);
  const [activityLevel] = useState('Moderado');
  const [loadingMatch, setLoadingMatch] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [matches, setMatches] = useState<Array<{ petId: string; matchScore: number; reason: string }> | null>(null);

  if (!isOpen) return null;

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputQuery.trim() || loadingChat) return;

    const userText = inputQuery.trim();
    setInputQuery('');
    setMessages(prev => [...prev, { sender: 'user', text: userText }]);
    setLoadingChat(true);

    try {
      const aiReply = await getAiAdoptionAdvice(userText, pets);
      setMessages(prev => [...prev, { sender: 'ai', text: aiReply }]);
    } catch {
      setMessages(prev => [
        ...prev,
        {
          sender: 'ai',
          text: 'Lo siento, hubo un problema al consultar la IA. Por favor intenta de nuevo.'
        }
      ]);
    } finally {
      setLoadingChat(false);
    }
  };

  const handleRunMatchmaker = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingMatch(true);
    setMatchError(null);
    setMatches(null);

    try {
      const results = await getAiMatchmaking(
        {
          homeType,
          hasYard,
          hoursAlone,
          hasChildren,
          hasOtherPets,
          activityLevel
        },
        pets
      );
      setMatches(results);
    } catch (err: any) {
      setMatchError(err?.message || 'No se pudo completar el análisis con Gemini AI.');
    } finally {
      setLoadingMatch(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-900/60 backdrop-blur-xs overflow-y-auto">
      <div 
        className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-[#e8e2d5] overflow-hidden my-2 sm:my-8 flex flex-col h-[min(650px,90dvh)] animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with AI Studio Branding */}
        <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 p-4 px-6 text-white flex items-center justify-between border-b border-white/20 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center text-white text-xl shadow-xs">
              🐾
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display font-extrabold text-lg text-white">PatitasBot AI</h3>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/25 text-white uppercase tracking-wider">
                  Google AI Studio / Gemini
                </span>
              </div>
              <p className="text-[11px] text-white/90 font-medium">
                Asistente inteligente de compatibilidad y adopción responsable
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/20 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switch between Chat and Matchmaker Quiz */}
        <div className="flex bg-amber-50/70 border-b border-amber-200/60 p-2 gap-2 shrink-0">
          <button
            onClick={() => setActiveTab('chat')}
            className={`flex-1 py-2 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'chat' 
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-xs' 
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Chat con Asistente IA</span>
          </button>

          <button
            onClick={() => setActiveTab('matchmaker')}
            className={`flex-1 py-2 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'matchmaker' 
                ? 'bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-xs' 
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Matchmaker Inteligente</span>
          </button>
        </div>

        {/* Content Area */}
        {activeTab === 'chat' ? (
          <div className="flex-1 flex flex-col min-h-0 bg-amber-50/20">
            {/* Messages Scroll Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <span className="text-[10px] text-stone-400 mb-0.5 px-1 font-bold">
                    {m.sender === 'user' ? 'Tú' : 'PatitasBot (Gemini)'}
                  </span>
                  <div
                    className={`max-w-[85%] rounded-2xl p-3.5 shadow-2xs leading-relaxed whitespace-pre-line ${
                      m.sender === 'user'
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white font-medium rounded-tr-xs'
                        : 'bg-white text-stone-800 border border-amber-200/80 rounded-tl-xs'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              {loadingChat && (
                <div className="flex items-center gap-2 text-stone-500 text-xs p-2">
                  <Sparkles className="w-4 h-4 animate-spin text-orange-500" />
                  <span>PatitasBot está analizando con Gemini AI...</span>
                </div>
              )}
            </div>

            {/* Quick suggested questions */}
            <div className="px-4 py-2 border-t border-amber-100 bg-white flex items-center gap-2 overflow-x-auto text-[11px] shrink-0">
              <span className="text-stone-400 shrink-0 font-bold">Sugerencias:</span>
              <button
                type="button"
                onClick={() => setInputQuery('¿Qué mascota me recomiendas para un depto pequeño con niños?')}
                className="px-2.5 py-1 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 shrink-0 border border-amber-200 font-medium"
              >
                ¿Qué mascota me conviene para depto?
              </button>
              <button
                type="button"
                onClick={() => setInputQuery('¿Cuáles son los primeros cuidados al llegar a casa?')}
                className="px-2.5 py-1 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 shrink-0 border border-amber-200 font-medium"
              >
                Cuidados primeros días
              </button>
            </div>

            {/* Input Form */}
            <form onSubmit={handleSendChat} className="p-3 bg-white border-t border-amber-100 flex items-center gap-2 shrink-0">
              <input
                type="text"
                placeholder="Pregúntale a la IA sobre compatibilidad, cuidados o requisitos..."
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                className="flex-1 text-xs p-3 rounded-2xl border border-amber-200 focus:outline-none focus:ring-2 focus:ring-orange-400 text-stone-800 font-medium placeholder:text-stone-400"
              />
              <button
                type="submit"
                disabled={!inputQuery.trim() || loadingChat}
                className="p-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 disabled:opacity-50 text-white shadow-xs transition-all active:scale-95"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        ) : (
          /* MATCHMAKER QUIZ TAB */
          <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-white">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#c85a32]">
                Análisis de Perfil con Gemini AI
              </span>
              <h4 className="font-display text-xl font-bold text-stone-900">
                Encuentra tu Compañero Ideal
              </h4>
              <p className="text-xs text-stone-500 mt-0.5">
                La Inteligencia Artificial cruzará tus condiciones de vida con el temperamento, energía y requerimientos de las mascotas rescatadas.
              </p>
            </div>

            <form onSubmit={handleRunMatchmaker} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-stone-700 block mb-1">Tipo de Vivienda</label>
                  <select
                    value={homeType}
                    onChange={(e) => setHomeType(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-stone-300 bg-[#faf7f2]"
                  >
                    <option value="Departamento">Departamento</option>
                    <option value="Casa con patio cerrado">Casa con patio cerrado</option>
                    <option value="PH sin patio">PH sin patio</option>
                    <option value="Casa en country / campo">Casa en country / campo</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-stone-700 block mb-1">Horas que el animal pasaría solo</label>
                  <select
                    value={hoursAlone}
                    onChange={(e) => setHoursAlone(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-stone-300 bg-[#faf7f2]"
                  >
                    <option value="Menos de 2 horas (Home office)">Menos de 2 horas (Home office)</option>
                    <option value="4 a 6 horas">4 a 6 horas</option>
                    <option value="8 horas o más">8 horas o más</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex items-center gap-2 p-3 rounded-xl border border-stone-200 bg-[#faf7f2] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasChildren}
                    onChange={(e) => setHasChildren(e.target.checked)}
                    className="rounded text-[#c85a32]"
                  />
                  <span>Hay niños en el hogar</span>
                </label>

                <label className="flex items-center gap-2 p-3 rounded-xl border border-stone-200 bg-[#faf7f2] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasOtherPets}
                    onChange={(e) => setHasOtherPets(e.target.checked)}
                    className="rounded text-[#c85a32]"
                  />
                  <span>Tengo otras mascotas</span>
                </label>

                <label className="flex items-center gap-2 p-3 rounded-xl border border-stone-200 bg-[#faf7f2] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasYard}
                    onChange={(e) => setHasYard(e.target.checked)}
                    className="rounded text-[#c85a32]"
                  />
                  <span>Tiene patio / jardín</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={loadingMatch}
                className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:from-amber-600 hover:to-orange-600 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-orange-500/25 flex items-center justify-center gap-2 transition-all active:scale-95"
              >
                <Sparkles className="w-4 h-4" />
                <span>{loadingMatch ? 'Analizando catálogo con Gemini AI Studio...' : 'Calcular Compatibilidad con IA'}</span>
              </button>
            </form>

            {/* Error / Empty / Results */}
            {matchError && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {matchError}
              </div>
            )}

            {matches && (
              <div className="space-y-3 pt-4 border-t border-amber-100">
                <h5 className="font-extrabold text-xs uppercase tracking-wider text-orange-900">
                  Mascotas Recomendadas para ti por Gemini:
                </h5>

                {matches.length === 0 ? (
                  <p className="text-xs text-stone-500">
                    No hay mascotas disponibles en este momento para evaluar compatibilidad.
                  </p>
                ) : (
                matches.map((m, idx) => {
                  const targetPet = pets.find(p => p.id === m.petId);
                  if (!targetPet) return null;

                  return (
                    <div
                      key={idx}
                      className="p-4 rounded-3xl bg-amber-50/60 border border-amber-200/80 flex items-start justify-between gap-4 shadow-xs"
                    >
                      <div className="flex items-start gap-3">
                        {targetPet.photos[0] ? (
                          <img
                            src={targetPet.photos[0]}
                            alt={targetPet.name}
                            className="w-14 h-14 rounded-2xl object-cover shrink-0 border border-amber-200"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-2xl bg-amber-100 flex items-center justify-center shrink-0 border border-amber-200">
                            <PawPrint className="w-6 h-6 text-amber-700" />
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-display font-extrabold text-sm text-stone-900">{targetPet.name}</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                              {m.matchScore}% Match
                            </span>
                          </div>
                          <p className="text-xs text-stone-600 mt-1 leading-relaxed font-medium">
                            {m.reason}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          onClose();
                          onSelectPet(targetPet);
                        }}
                        className="py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 text-white text-[11px] font-bold shadow-xs shrink-0 active:scale-95 transition-all"
                      >
                        Ver ficha
                      </button>
                    </div>
                  );
                })
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
