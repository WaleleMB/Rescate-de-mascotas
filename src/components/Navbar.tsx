import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Heart, 
  MapPin, 
  Bell, 
  User, 
  ShieldCheck, 
  Menu, 
  X, 
  Radio, 
  Wifi, 
  WifiOff, 
  Compass, 
  MessageSquare,
  Sparkles,
  Layers,
  ArrowRightLeft
} from 'lucide-react';
import { NotificationsDropdown } from './NotificationsDropdown';

interface NavbarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onOpenProfile: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, onSelectTab, onOpenProfile }) => {
  const { 
    currentUser, 
    switchRole, 
    unreadNotificationCount, 
    isOnline, 
    userLocation, 
    requestGeolocation,
    setAuthModalOpen,
    favorites,
    applications
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const pendingAppsCount = applications.filter(a => a.status === 'en_revision').length;

  const navItems = [
    { id: 'feed', label: 'Explorar', icon: Layers },
    { id: 'mapa', label: 'Mapa', icon: MapPin },
    ...(currentUser.role === 'refugio' 
      ? [{ id: 'refugio', label: 'Panel Refugio', icon: ShieldCheck, badge: pendingAppsCount > 0 ? pendingAppsCount : undefined }]
      : [{ id: 'postulaciones', label: 'Mis Solicitudes', icon: Layers }]),
    { id: 'perdidos', label: 'SOS Perdidos', icon: Radio, alert: true },
    { id: 'chat', label: 'Mensajes', icon: MessageSquare },
    { id: 'historias', label: 'Historias', icon: Sparkles },
    { id: 'favoritos', label: 'Favoritos', icon: Heart, count: favorites.length }
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo Brand */}
          <div className="flex items-center gap-3">
            <button 
              onClick={() => onSelectTab('feed')}
              className="flex items-center gap-2.5 text-left group"
            >
              <div className="w-10 h-10 rounded-2xl bg-amber-600 group-hover:bg-amber-700 text-white flex items-center justify-center font-display text-xl font-bold shadow-xs transition-colors">
                🐾
              </div>
              <div>
                <span className="font-display font-extrabold text-lg text-stone-900 leading-none block">
                  Patitas a Casa
                </span>
                <span className="text-[10px] text-amber-700 font-semibold tracking-wider uppercase block mt-0.5">
                  Red de Rescate & Adopción
                </span>
              </div>
            </button>
          </div>

          {/* Desktop Nav Items */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => onSelectTab(item.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                    isActive 
                      ? 'bg-amber-100/80 text-amber-900 shadow-2xs' 
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${item.alert ? 'text-rose-500' : ''}`} />
                  <span>{item.label}</span>
                  {item.count !== undefined && item.count > 0 && (
                    <span className="ml-1 text-[10px] bg-stone-200 text-stone-700 px-1.5 py-0.2 rounded-full">
                      {item.count}
                    </span>
                  )}
                  {item.badge !== undefined && (
                    <span className="ml-1 text-[10px] bg-rose-500 text-white px-1.5 py-0.2 rounded-full font-bold animate-pulse">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Action Icons & User Pill */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Online / Offline Status Badge (RF-29) */}
            <div 
              title={isOnline ? 'Conectado a Firebase' : 'Modo Offline - Datos guardados en caché local (RF-29)'}
              className={`hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-medium border ${
                isOnline 
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                  : 'bg-stone-100 text-stone-500 border-stone-300'
              }`}
            >
              {isOnline ? <Wifi className="w-3 h-3 text-emerald-600" /> : <WifiOff className="w-3 h-3 text-stone-500" />}
              <span>{isOnline ? 'Online' : 'Offline (Caché)'}</span>
            </div>

            {/* Geolocation Trigger (RF-13) */}
            <button
              onClick={requestGeolocation}
              title="Detectar o actualizar ubicación GPS (RF-13)"
              className="hidden md:flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-medium bg-stone-100 hover:bg-stone-200/70 text-stone-700 border border-stone-200 transition-colors"
            >
              <Compass className="w-3 h-3 text-amber-600" />
              <span>GPS 5km</span>
            </button>

            {/* Notifications Bell (RF-19, RF-23) */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative p-2 rounded-xl text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors"
                aria-label="Notificaciones"
              >
                <Bell className="w-4 h-4" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-rose-600 rounded-full ring-2 ring-white animate-pulse" />
                )}
              </button>

              <NotificationsDropdown
                isOpen={notifOpen}
                onClose={() => setNotifOpen(false)}
                onNavigateTab={(tab) => {
                  onSelectTab(tab);
                  setNotifOpen(false);
                }}
              />
            </div>

            {/* Role Quick Switcher Pill (Adoptante <-> Refugio) */}
            <button
              onClick={() => switchRole(currentUser.role === 'refugio' ? 'adoptante' : 'refugio')}
              title="Cambiar rápido de rol para probar ambas perspectivas"
              className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-2xl text-xs font-semibold border transition-all ${
                currentUser.role === 'refugio'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300 shadow-2xs hover:bg-emerald-100'
                  : 'bg-amber-50 text-amber-800 border-amber-300 shadow-2xs hover:bg-amber-100'
              }`}
            >
              {currentUser.role === 'refugio' ? (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Refugio Verificado</span>
                </>
              ) : (
                <>
                  <User className="w-3.5 h-3.5 text-amber-600" />
                  <span>Adoptante</span>
                </>
              )}
              <ArrowRightLeft className="w-3 h-3 opacity-60 ml-0.5" />
            </button>

            {/* User Profile Avatar / Menu */}
            <button
              onClick={onOpenProfile}
              className="flex items-center gap-2 p-1 pl-2 pr-2.5 rounded-2xl border border-stone-200 hover:bg-stone-50 transition-colors"
            >
              <div className="w-7 h-7 rounded-xl bg-stone-200 overflow-hidden flex items-center justify-center text-xs font-bold text-stone-700">
                {currentUser.photoURL ? (
                  <img src={currentUser.photoURL} alt="" className="w-full h-full object-cover" />
                ) : (
                  currentUser.displayName.charAt(0)
                )}
              </div>
              <span className="hidden xl:inline text-xs font-medium text-stone-800 max-w-[100px] truncate">
                {currentUser.displayName}
              </span>
            </button>

            {/* Mobile Hamburger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl text-stone-600 hover:bg-stone-100"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-stone-200 bg-white px-4 pt-2 pb-4 space-y-2">
          <div className="flex items-center justify-between pb-2 border-b border-stone-100 text-xs">
            <span className="text-stone-500 font-medium">Operando como:</span>
            <button
              onClick={() => {
                switchRole(currentUser.role === 'refugio' ? 'adoptante' : 'refugio');
              }}
              className="font-bold text-amber-700 flex items-center gap-1"
            >
              <span className="capitalize">{currentUser.role}</span>
              <ArrowRightLeft className="w-3 h-3" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5 pt-1">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelectTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`p-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                    isActive ? 'bg-amber-600 text-white' : 'bg-stone-50 text-stone-700'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-2 flex items-center justify-between text-xs">
            <button
              onClick={() => {
                setAuthModalOpen(true);
                setMobileMenuOpen(false);
              }}
              className="text-stone-500 hover:text-stone-900"
            >
              Cambiar cuenta / Salir
            </button>
            <button
              onClick={() => {
                onOpenProfile();
                setMobileMenuOpen(false);
              }}
              className="font-semibold text-amber-700"
            >
              Editar Mi Perfil →
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
