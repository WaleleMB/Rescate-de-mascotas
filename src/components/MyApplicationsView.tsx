import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  FileText, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  MessageSquare, 
  ShieldCheck, 
  Calendar,
  Lock,
  PawPrint
} from 'lucide-react';

interface MyApplicationsViewProps {
  onStartChat: (petId: string) => void;
  onNavigateFeed: () => void;
}

export const MyApplicationsView: React.FC<MyApplicationsViewProps> = ({ onStartChat, onNavigateFeed }) => {
  const { applications, currentUser, pets, startChatWithShelter, setAuthModalOpen } = useApp();

  if (!currentUser) {
    return (
      <div className="bg-white rounded-3xl p-12 text-center border border-stone-200 shadow-xs space-y-4 max-w-xl mx-auto">
        <div className="w-16 h-16 rounded-full bg-amber-50 text-[#C85A32] flex items-center justify-center mx-auto border border-amber-200">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="font-serif text-2xl font-bold text-stone-900">
          Inicia sesión para ver tus postulaciones
        </h2>
        <p className="text-xs text-stone-600 leading-relaxed">
          Aquí podrás consultar el estado de tus solicitudes de adopción y recibir actualizaciones de los refugios.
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

  const myApps = applications.filter(a => a.adopterId === currentUser.id);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-bold tracking-wider text-amber-600">Seguimiento Formal</span>
          <h2 className="font-display text-2xl font-bold text-stone-900">
            Mis Solicitudes de Adopción
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Consulta el dictamen en tiempo real emitido por cada refugio.
          </p>
        </div>

        <button
          onClick={onNavigateFeed}
          className="py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs"
        >
          Postularme a otra mascota
        </button>
      </div>

      {myApps.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-stone-200 space-y-3">
          <FileText className="w-12 h-12 text-stone-300 mx-auto" />
          <h3 className="font-display text-xl font-bold text-stone-900">
            No tienes solicitudes enviadas
          </h3>
          <p className="text-xs text-stone-500 max-w-sm mx-auto">
            Cuando encuentres a tu compañero ideal en el feed, haz clic en "Postularme" para enviar el formulario oficial al refugio.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {myApps.map(app => {
            const pet = pets.find(p => p.id === app.petId);

            const statusConfig = {
              en_revision: {
                label: 'En Revisión por el Refugio',
                icon: Clock,
                badge: 'bg-amber-50 text-amber-800 border-amber-200',
                desc: 'El equipo del refugio está evaluando tus respuestas y condiciones del hogar.'
              },
              aceptada: {
                label: '¡Postulación Aceptada! 🎉',
                icon: CheckCircle2,
                badge: 'bg-emerald-50 text-emerald-800 border-emerald-200 font-bold',
                desc: '¡Felicitaciones! El refugio ha aprobado tu solicitud de adopción responsable.'
              },
              rechazada: {
                label: 'No Seleccionada',
                icon: XCircle,
                badge: 'bg-rose-50 text-rose-800 border-rose-200',
                desc: 'En esta ocasión se seleccionó a otro hogar más acorde a las necesidades del animal.'
              }
            }[app.status];

            const StatusIcon = statusConfig.icon;

            return (
              <div 
                key={app.id} 
                className="bg-white rounded-3xl p-6 border border-stone-200/90 shadow-xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
                  <div className="flex items-center gap-3.5">
                    {app.petPhoto ? (
                      <img
                        src={app.petPhoto}
                        alt={app.petName}
                        className="w-14 h-14 rounded-2xl object-cover border border-stone-200 shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-2xl bg-stone-100 border border-stone-200 flex items-center justify-center shrink-0">
                        <PawPrint className="w-6 h-6 text-stone-400" />
                      </div>
                    )}
                    <div>
                      <h4 className="font-display text-lg font-bold text-stone-900">
                        {app.petName}
                      </h4>
                      <p className="text-xs text-stone-500">
                        Enviada el: {new Date(app.createdAt).toLocaleDateString()} · ID: {app.id.substring(0, 10)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full border ${statusConfig.badge}`}>
                      <StatusIcon className="w-3.5 h-3.5" />
                      <span>{statusConfig.label}</span>
                    </span>
                  </div>
                </div>

                <div className="bg-stone-50/70 p-4 rounded-2xl border border-stone-100 text-xs space-y-2">
                  <p className="text-stone-700">
                    <strong>Estado actual:</strong> {statusConfig.desc}
                  </p>

                  {app.resolutionNotes && (
                    <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 font-medium">
                      <strong>Mensaje directo del Refugio:</strong> "{app.resolutionNotes}"
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-stone-400">
                    Notificaciones push inmediatas activas ante cualquier cambio de estado.
                  </span>

                  {pet && (
                    <button
                      onClick={async () => {
                        const channelId = await startChatWithShelter(pet);
                        if (channelId) onStartChat(pet.id);
                      }}
                      className="py-2 px-3.5 rounded-xl border border-stone-300 hover:bg-stone-50 text-stone-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <MessageSquare className="w-4 h-4 text-amber-600" />
                      <span>Escribir al Refugio</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
