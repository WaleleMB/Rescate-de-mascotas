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
  Layers
} from 'lucide-react';
import { NotificationsDropdown } from './NotificationsDropdown';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onOpenProfile: () => void;
  onOpenAiAssistant?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, onSelectTab, onOpenProfile, onOpenAiAssistant }) => {
  const { 
    currentUser, 
    unreadNotificationCount, 
    isOnline, 
    userLocation, 
    requestGeolocation,
    setAuthModalOpen,
    favorites,
    pets,
    applications
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const pendingAppsCount = applications.filter(a => a.status === 'en_revision').length;
  const validFavoritesCount = pets.filter(p => favorites.includes(p.id)).length;

  const navItems = [
    { id: 'feed', label: 'Explorar', icon: Layers },
    { id: 'mapa', label: 'Mapa', icon: MapPin },
    ...(currentUser?.role === 'refugio'
      ? [{ id: 'refugio', label: 'Panel Refugio', icon: ShieldCheck, badge: pendingAppsCount > 0 ? pendingAppsCount : undefined }]
      : currentUser
        ? [{ id: 'postulaciones', label: 'Mis Solicitudes', icon: Layers }]
        : []),
    { id: 'perdidos', label: 'SOS Perdidos', icon: Radio, alert: true },
    ...(currentUser ? [{ id: 'chat', label: 'Mensajes', icon: MessageSquare }] : []),
    { id: 'historias', label: 'Historias', icon: Sparkles },
    { id: 'favoritos', label: 'Favoritos', icon: Heart, count: validFavoritesCount }
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-stone-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18">
          
          {/* Logo Brand */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button 
              onClick={() => onSelectTab('feed')}
              className="flex items-center gap-2 sm:gap-3 text-left group min-w-0"
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-[#C85A32] group-hover:bg-[#B34E27] text-white flex items-center justify-center font-serif text-lg sm:text-xl font-bold shadow-sm shadow-[#C85A32]/25 transition-all shrink-0">
                🐾
              </div>
              <div className="min-w-0">
                <span className="font-serif font-bold text-base sm:text-xl text-stone-900 tracking-tight leading-none block truncate">
                  Patitas a Casa
                </span>
                <span className="text-[9px] sm:text-[10px] text-[#C85A32] font-semibold tracking-wider uppercase block mt-0.5 truncate">
                  Refugio & Adopción
                </span>
              </div>
            </button>
          </div>

          {/* Desktop Nav Items - Clean single line text links with subtle hover/active indicator */}
          <nav className="hidden lg:flex items-center gap-1 bg-[#F3EFE8] p-1.5 rounded-2xl border border-stone-200/80">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => onSelectTab(item.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition-all ${
                    isActive 
                      ? 'bg-[#C85A32] text-white shadow-xs font-bold' 
                      : 'text-stone-700 hover:text-stone-950 hover:bg-white/70'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${item.alert ? (isActive ? 'text-white' : 'text-rose-600') : ''}`} />
                  <span>{item.label}</span>
                  {item.count !== undefined && item.count > 0 && (
                    <span className={`ml-1 text-[10px] px-1.5 py-0.2 rounded-full ${isActive ? 'bg-white/25 text-white' : 'bg-stone-200 text-stone-800'}`}>
                      {item.count}
                    </span>
                  )}
                  {item.badge !== undefined && (
                    <span className="ml-1 text-[10px] bg-rose-600 text-white px-1.5 py-0.2 rounded-full font-bold">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Action Icons & User Pill */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Online / Offline Status Badge */}
            <div 
              title={isOnline ? 'Conectado a Firebase' : 'Modo Offline - Datos guardados en caché local'}
              className={`hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                isOnline 
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                  : 'bg-stone-100 text-stone-600 border-stone-300'
              }`}
            >
              {isOnline ? <Wifi className="w-3 h-3 text-emerald-600" /> : <WifiOff className="w-3 h-3 text-stone-500" />}
              <span>{isOnline ? 'En línea' : 'Caché Offline'}</span>
            </div>

            {/* Geolocation Trigger */}
            <button
              onClick={requestGeolocation}
              title="Detectar o actualizar ubicación GPS"
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#F3EFE8] hover:bg-[#EAE4DC] text-stone-800 border border-stone-200/80 transition-colors"
            >
              <Compass className="w-3.5 h-3.5 text-[#C85A32]" />
              <span>GPS 5 km</span>
            </button>

            {/* In-App PWA Install Prompt Button */}
            <PWAInstallButton compact className="hidden sm:flex" />

            {/* Google AI Studio Button */}
            {onOpenAiAssistant && (
              <button
                onClick={onOpenAiAssistant}
                title="Abrir Patitas AI: Asistente y Matchmaker Inteligente"
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#2B3E32] hover:bg-[#203026] text-white shadow-xs transition-all active:scale-95 shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span className="hidden sm:inline">Patitas AI</span>
                <span className="sm:hidden">IA</span>
              </button>
            )}

            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative p-2 rounded-xl text-stone-700 hover:text-stone-950 hover:bg-[#F3EFE8] transition-colors"
                aria-label="Notificaciones"
              >
                <Bell className="w-4 h-4" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-[#C85A32] rounded-full ring-2 ring-white" />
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

            {/* Role Indicator Badge or Sign In */}
            {currentUser ? (
              <>
                <div
                  className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-2xl text-xs font-semibold border ${
                    currentUser.role === 'refugio'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-[#F3EFE8] text-stone-800 border-stone-300/80'
                  }`}
                >
                  {currentUser.role === 'refugio' ? (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Refugio Verificado</span>
                    </>
                  ) : (
                    <>
                      <User className="w-3.5 h-3.5 text-[#C85A32]" />
                      <span>Adoptante</span>
                    </>
                  )}
                </div>

                {/* User Profile Avatar / Menu */}
                <button
                  onClick={onOpenProfile}
                  className="flex items-center gap-2 p-1 pl-2 pr-2.5 rounded-2xl border border-stone-300/80 bg-white hover:bg-[#F3EFE8] transition-colors cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-xl bg-[#C85A32] text-white overflow-hidden flex items-center justify-center text-xs font-bold">
                    {currentUser.photoURL ? (
                      <img src={currentUser.photoURL} alt="" className="w-full h-full object-cover" />
                    ) : (
                      currentUser.displayName.charAt(0).toUpperCase()
                    )}
                  </div>
                  <span className="hidden xl:inline text-xs font-semibold text-stone-800 max-w-[100px] truncate">
                    {currentUser.displayName}
                  </span>
                </button>
              </>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="px-4 py-2 rounded-2xl bg-[#C85A32] hover:bg-[#B34E27] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Iniciar Sesión
              </button>
            )}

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
            <span className="text-stone-500 font-medium">Cuenta:</span>
            {currentUser ? (
              <span className="font-semibold text-stone-800 capitalize flex items-center gap-1">
                {currentUser.role === 'refugio' ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Refugio Verificado</span>
                  </>
                ) : (
                  <>
                    <User className="w-3.5 h-3.5 text-[#C85A32]" />
                    <span>Adoptante</span>
                  </>
                )}
              </span>
            ) : (
              <span className="text-stone-500">Visitante</span>
            )}
          </div>

          <PWAInstallButton className="w-full py-2.5" />

          {onOpenAiAssistant && (
            <button
              onClick={() => {
                onOpenAiAssistant();
                setMobileMenuOpen(false);
              }}
              className="w-full p-2.5 rounded-xl text-xs font-semibold bg-[#edf4ee] text-[#1c4728] border border-[#cde0d0] flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#246135]" />
                <span>Patitas AI</span>
              </div>
              <span className="text-[10px] bg-[#dbe8dc] px-2 py-0.5 rounded-md font-bold">Abrir</span>
            </button>
          )}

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
                    isActive ? 'bg-[#C85A32] text-white' : 'bg-stone-50 text-stone-700'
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
              className="text-stone-600 hover:text-stone-900 font-medium"
            >
              {currentUser ? 'Cambiar cuenta' : 'Iniciar Sesión / Registrarse'}
            </button>
            {currentUser && (
              <button
                onClick={() => {
                  onOpenProfile();
                  setMobileMenuOpen(false);
                }}
                className="font-semibold text-[#C85A32]"
              >
                Editar Mi Perfil →
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
