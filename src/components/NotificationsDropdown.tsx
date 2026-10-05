import React, { useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Bell, CheckCheck, Compass, AlertCircle, FileText, MessageSquare, X } from 'lucide-react';
import { AppNotification } from '../types';

interface NotificationsDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateTab: (tab: string) => void;
}

export const NotificationsDropdown: React.FC<NotificationsDropdownProps> = ({ isOpen, onClose, onNavigateTab }) => {
  const { notifications, unreadNotificationCount, markNotificationAsRead, clearAllNotifications } = useApp();
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div 
      ref={dropdownRef}
      className="absolute top-16 right-4 sm:right-10 z-50 w-80 sm:w-96 bg-white rounded-3xl shadow-2xl border border-stone-200/90 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
    >
      <div className="p-4 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-amber-600" />
          <h4 className="font-bold text-xs text-stone-900 uppercase tracking-wider">
            Notificaciones Push (RF-19, RF-23)
          </h4>
        </div>
        <div className="flex items-center gap-2">
          {notifications.length > 0 && (
            <button
              onClick={clearAllNotifications}
              className="text-[11px] text-stone-500 hover:text-stone-800 transition-colors"
            >
              Limpiar
            </button>
          )}
          <button onClick={onClose} className="p-1 text-stone-400 hover:text-stone-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="max-h-96 overflow-y-auto divide-y divide-stone-100">
        {notifications.length === 0 ? (
          <div className="p-8 text-center text-xs text-stone-400">
            No tienes notificaciones pendientes.
          </div>
        ) : (
          notifications.map(n => {
            const iconMap = {
              application_status: <FileText className="w-4 h-4 text-emerald-600" />,
              lost_pet_geofence: <Compass className="w-4 h-4 text-rose-600" />,
              chat_message: <MessageSquare className="w-4 h-4 text-amber-600" />,
              system: <AlertCircle className="w-4 h-4 text-blue-600" />
            }[n.type];

            return (
              <div
                key={n.id}
                onClick={() => {
                  markNotificationAsRead(n.id);
                  if (n.linkTab) onNavigateTab(n.linkTab);
                  onClose();
                }}
                className={`p-3.5 flex items-start gap-3 cursor-pointer transition-colors ${
                  n.read ? 'bg-white hover:bg-stone-50' : 'bg-amber-50/50 hover:bg-amber-50'
                }`}
              >
                <div className="p-2 rounded-xl bg-stone-100 shrink-0 mt-0.5">
                  {iconMap}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h5 className="font-bold text-xs text-stone-900 truncate">{n.title}</h5>
                    <span className="text-[10px] text-stone-400 font-mono">{n.timestamp}</span>
                  </div>
                  <p className="text-xs text-stone-600 mt-0.5 line-clamp-2 leading-relaxed">
                    {n.message}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
