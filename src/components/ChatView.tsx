import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Send, 
  Image as ImageIcon, 
  Camera, 
  ShieldCheck, 
  User, 
  X, 
  CheckCheck, 
  MessageSquare,
  Lock,
  PawPrint
} from 'lucide-react';

export const ChatView: React.FC = () => {
  const { 
    currentUser, 
    channels, 
    messages, 
    currentChannelId, 
    setCurrentChannelId, 
    sendMessage,
    setAuthModalOpen
  } = useApp();

  const [inputText, setInputText] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Filter strictly to channels where the logged-in user is a participant
  const myChannels = currentUser
    ? channels.filter(ch => ch.adopterId === currentUser.id || ch.shelterId === currentUser.id)
    : [];

  const activeChannel = myChannels.find(ch => ch.id === currentChannelId) || myChannels[0];

  const channelMessages = messages.filter(m => m.channelId === activeChannel?.id);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [channelMessages.length]);

  // RF-21: Handle file/image capture from mobile or web
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setSelectedImage(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChannel) return;
    if (!inputText.trim() && !selectedImage) return;

    sendMessage(activeChannel.id, inputText.trim(), selectedImage || undefined);

    setInputText('');
    setSelectedImage(null);
  };

  if (!currentUser) {
    return (
      <div className="bg-white rounded-3xl p-12 text-center border border-stone-200 shadow-xs space-y-4 max-w-xl mx-auto">
        <div className="w-16 h-16 rounded-full bg-amber-50 text-[#C85A32] flex items-center justify-center mx-auto border border-amber-200">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="font-serif text-2xl font-bold text-stone-900">
          Inicia sesión para chatear con refugios
        </h2>
        <p className="text-xs text-stone-600 leading-relaxed">
          Conéctate directamente con los rescatistas para coordinar visitas y enviar fotos de tu hogar en tiempo real.
        </p>
        <button
          onClick={() => setAuthModalOpen(true)}
          className="py-2.5 px-6 rounded-xl bg-[#C85A32] hover:bg-[#B34E27] text-white text-xs font-semibold shadow-xs cursor-pointer"
        >
          Iniciar Sesión
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-stone-200 shadow-md overflow-hidden grid grid-cols-1 md:grid-cols-12 h-[680px]">
      {/* Channels Sidebar */}
      <div className="md:col-span-4 border-r border-stone-200 bg-stone-50/70 flex flex-col h-full">
        <div className="p-4 border-b border-stone-200/80 bg-white">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-amber-600" />
            <h3 className="font-display text-lg font-bold text-stone-900">
              Mensajes & Fotos
            </h3>
          </div>
          <p className="text-[11px] text-stone-500 mt-0.5">
            Canales directos entre Adoptante y Rescatista
          </p>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-stone-100">
          {myChannels.length === 0 ? (
            <div className="p-6 text-center text-xs text-stone-500 leading-relaxed">
              {currentUser.role === 'refugio'
                ? 'Todavía no tenés conversaciones abiertas. Cuando un adoptante consulte por una mascota o postule a adopción, vas a poder chatear desde acá o desde Panel Refugio → Postulaciones.'
                : 'Todavía no tenés conversaciones abiertas. Entrá a la ficha de cualquier mascota y tocá "Mensaje al Refugio", o escribí desde "Mis Solicitudes".'}
            </div>
          ) : (
            myChannels.map(channel => {
              const isSelected = activeChannel?.id === channel.id;
              return (
                <button
                  key={channel.id}
                  onClick={() => setCurrentChannelId(channel.id)}
                  className={`w-full p-3.5 text-left flex items-start gap-3 transition-colors ${
                    isSelected ? 'bg-amber-100/60 border-l-4 border-amber-600' : 'hover:bg-stone-100/70'
                  }`}
                >
                  {channel.petPhoto ? (
                    <img
                      src={channel.petPhoto}
                      alt={channel.petName}
                      className="w-11 h-11 rounded-xl object-cover border border-stone-200 shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-center shrink-0">
                      <PawPrint className="w-5 h-5 text-stone-400" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-stone-900 truncate">
                        {channel.petName}
                      </span>
                      <span className="text-[10px] text-stone-400">{channel.lastMessageTime}</span>
                    </div>
                    <p className="text-[11px] text-stone-500 truncate mt-0.5">
                      {currentUser.role === 'refugio' ? channel.adopterName : channel.shelterName}
                    </p>
                    <p className="text-[11px] text-stone-600 truncate mt-1">
                      {channel.lastMessage || 'Conversación iniciada'}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="md:col-span-8 flex flex-col h-full bg-stone-50/30">
        {activeChannel ? (
          <>
            {/* Chat Header */}
            <div className="p-3.5 px-5 bg-white border-b border-stone-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {activeChannel.petPhoto ? (
                  <img
                    src={activeChannel.petPhoto}
                    alt={activeChannel.petName}
                    className="w-10 h-10 rounded-xl object-cover border border-stone-200"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-center">
                    <PawPrint className="w-5 h-5 text-stone-400" />
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-1.5">
                    <h4 className="font-bold text-sm text-stone-900">
                      Adopción de {activeChannel.petName}
                    </h4>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Verificado
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-500">
                    {currentUser.role === 'refugio' 
                      ? `Postulante: ${activeChannel.adopterName}`
                      : `Organización: ${activeChannel.shelterName}`}
                  </p>
                </div>
              </div>

              <div className="text-right text-[11px] text-stone-400 hidden sm:block">
                <span>Chat instantáneo cifrado</span>
              </div>
            </div>

            {/* Messages Scroll Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {channelMessages.map(msg => {
                const isMe = msg.senderId === currentUser.id;

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-center gap-1 text-[10px] text-stone-400 mb-1 px-1">
                      <span>{msg.senderName}</span>
                      <span className="capitalize">({msg.senderRole})</span>
                    </div>

                    <div
                      className={`max-w-[78%] rounded-2xl p-3 shadow-xs text-xs space-y-2 ${
                        isMe
                          ? 'bg-amber-600 text-white rounded-tr-xs'
                          : 'bg-white text-stone-800 border border-stone-200/90 rounded-tl-xs'
                      }`}
                    >
                      {msg.imageURL && (
                        <div className="rounded-xl overflow-hidden max-w-sm border border-black/10">
                          <img
                            src={msg.imageURL}
                            alt="Foto adjunta en chat"
                            className="w-full max-h-56 object-cover cursor-pointer hover:opacity-95 transition-opacity"
                            onClick={() => setLightboxImage(msg.imageURL || null)}
                          />
                        </div>
                      )}

                      {msg.text && (
                        <p className="leading-relaxed whitespace-pre-line">{msg.text}</p>
                      )}

                      <div className={`text-[10px] text-right flex items-center justify-end gap-1 ${isMe ? 'text-amber-100' : 'text-stone-400'}`}>
                        <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        {isMe && <CheckCheck className="w-3 h-3 text-amber-200" />}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Image Preview before sending */}
            {selectedImage && (
              <div className="p-3 bg-amber-50 border-t border-amber-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <img src={selectedImage} alt="" className="w-12 h-12 rounded-lg object-cover border border-amber-300" />
                  <div>
                    <span className="text-xs font-semibold text-amber-900 block">Fotografía lista para enviar</span>
                    <span className="text-[10px] text-amber-700">Verificación de condiciones de patio / hogar</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedImage(null)}
                  className="p-1 rounded-full text-stone-400 hover:text-stone-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Input Bar */}
            <form onSubmit={handleSend} className="p-3 bg-white border-t border-stone-200 flex items-center gap-2">
              {/* Camera / Gallery Upload Button */}
              <label 
                title="Adjuntar foto del hogar o animal"
                className="p-2.5 rounded-xl border border-stone-200 hover:bg-stone-50 text-stone-600 hover:text-amber-600 cursor-pointer transition-colors"
              >
                <Camera className="w-5 h-5" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>

              <input
                type="text"
                placeholder="Escribe un mensaje aquí... (o adjunta fotos con la cámara)"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="flex-1 text-xs p-3 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-amber-500 text-stone-800"
              />

              <button
                type="submit"
                disabled={!inputText.trim() && !selectedImage}
                className="p-3 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white shadow-xs transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-stone-400 text-xs p-6 text-center">
            <MessageSquare className="w-12 h-12 text-stone-300 mb-2" />
            <p className="font-semibold text-stone-600 text-sm">Selecciona una conversación</p>
            <p>Conéctate directamente con el rescatista o adoptante en tiempo real.</p>
          </div>
        )}
      </div>

      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div className="relative max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setLightboxImage(null)}
              className="absolute -top-10 right-0 p-2 text-white hover:text-stone-300"
            >
              <X className="w-6 h-6" />
            </button>
            <img src={lightboxImage} alt="Vista ampliada" className="w-full max-h-[80vh] object-contain rounded-2xl shadow-2xl" />
          </div>
        </div>
      )}
    </div>
  );
};
