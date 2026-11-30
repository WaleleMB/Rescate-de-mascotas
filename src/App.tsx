import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { FeedView } from './components/FeedView';
import { MapView } from './components/MapView';
import { ShelterDashboard } from './components/ShelterDashboard';
import { MyApplicationsView } from './components/MyApplicationsView';
import { LostPetsView } from './components/LostPetsView';
import { ChatView } from './components/ChatView';
import { SuccessStoriesView } from './components/SuccessStoriesView';
import { FavoritesView } from './components/FavoritesView';
import { PetDetailModal } from './components/PetDetailModal';
import { AdoptionModal } from './components/AdoptionModal';
import { ReportModal } from './components/ReportModal';
import { ProfileModal } from './components/ProfileModal';
import { AuthModal } from './components/AuthModal';
import { AiAssistantModal } from './components/AiAssistantModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { Pet, LostPetReport } from './types';
import { Heart, ShieldCheck, HelpCircle, CheckCircle2, Sparkles, Bot } from 'lucide-react';

const VALID_TABS = new Set(['feed', 'mapa', 'refugio', 'postulaciones', 'perdidos', 'chat', 'historias', 'favoritos']);

function AppContent() {
  const { currentUser, pets, shelters, setAuthModalOpen } = useApp();

  const [currentTab, setCurrentTab] = useState<string>(() => {
    if (typeof window === 'undefined') return 'feed';
    const tabParam = new URLSearchParams(window.location.search).get('tab');
    return tabParam && VALID_TABS.has(tabParam) ? tabParam : 'feed';
  });

  // Modals
  const [detailPet, setDetailPet] = useState<Pet | null>(null);
  const [adoptPet, setAdoptPet] = useState<Pet | null>(null);
  const [reportPetModal, setReportPetModal] = useState<Pet | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] font-sans selection:bg-amber-100 selection:text-amber-950 overflow-x-hidden">
      {/* Wix Shelter Top Announcement Banner */}
      <div className="bg-[#2B3E32] text-white text-[11px] font-medium py-2 px-4 text-center">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2">
          <span>🐾 Cada adopción responsable salva dos vidas: la de quien adoptás y la del que ocupa su lugar en el refugio.</span>
        </div>
      </div>

      {/* Top Navigation */}
      <Navbar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        onOpenProfile={() => setProfileModalOpen(true)}
        onOpenAiAssistant={() => setAiModalOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentTab === 'feed' && (
          <FeedView
            onOpenDetail={(pet) => setDetailPet(pet)}
            onOpenAdopt={(pet) => setAdoptPet(pet)}
            onOpenReport={(pet) => setReportPetModal(pet)}
            onNavigateMap={() => setCurrentTab('mapa')}
            onNavigateStories={() => setCurrentTab('historias')}
          />
        )}

        {currentTab === 'mapa' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-2xl font-bold text-stone-900">
                  Mapa Interactivo de Adopciones & SOS
                </h2>
                <p className="text-xs text-stone-500">
                  Explorá mascotas disponibles, refugios físicos y alertas de animales perdidos con cálculo de proximidad geográfica.
                </p>
              </div>
            </div>

            <MapView
              onSelectPet={(pet) => setDetailPet(pet)}
              onSelectLostPet={() => setCurrentTab('perdidos')}
            />
          </div>
        )}

        {currentTab === 'refugio' && (
          <ShelterDashboard onNavigateChat={() => setCurrentTab('chat')} />
        )}

        {currentTab === 'postulaciones' && (
          <MyApplicationsView
            onStartChat={() => setCurrentTab('chat')}
            onNavigateFeed={() => setCurrentTab('feed')}
          />
        )}

        {currentTab === 'perdidos' && <LostPetsView />}

        {currentTab === 'chat' && <ChatView />}

        {currentTab === 'historias' && <SuccessStoriesView />}

        {currentTab === 'favoritos' && (
          <FavoritesView
            onOpenDetail={(pet) => setDetailPet(pet)}
            onOpenAdopt={(pet) => setAdoptPet(pet)}
            onOpenReport={(pet) => setReportPetModal(pet)}
            onNavigateFeed={() => setCurrentTab('feed')}
          />
        )}
      </main>

      {/* Wix Shelter Footer */}
      <footer className="bg-white border-t border-stone-200/90 mt-20 pt-12 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-[#C85A32] text-white flex items-center justify-center font-serif font-bold text-sm">
                  🐾
                </div>
                <span className="font-serif font-bold text-xl text-stone-900">
                  Patitas a Casa
                </span>
              </div>
              <p className="text-xs text-stone-600 max-w-sm leading-relaxed">
                Red comunitaria sin fines de lucro dedicada al rescate, rehabilitación médica y adopción responsable de perros y gatos en situación de vulnerabilidad.
              </p>
            </div>

            <div className="space-y-2">
              <span className="text-xs uppercase tracking-wider font-semibold text-stone-900 block">
                Navegación
              </span>
              <ul className="space-y-1.5 text-xs text-stone-600">
                <li><button onClick={() => setCurrentTab('feed')} className="hover:text-[#C85A32] cursor-pointer">Catálogo de Adopción</button></li>
                <li><button onClick={() => setCurrentTab('mapa')} className="hover:text-[#C85A32] cursor-pointer">Mapa de Refugios</button></li>
                <li><button onClick={() => setCurrentTab('perdidos')} className="hover:text-[#C85A32] cursor-pointer">Mascotas Perdidas (SOS)</button></li>
                <li><button onClick={() => setCurrentTab('historias')} className="hover:text-[#C85A32] cursor-pointer">Historias Felices</button></li>
              </ul>
            </div>

            <div className="space-y-2">
              <span className="text-xs uppercase tracking-wider font-semibold text-stone-900 block">
                Red en Tiempo Real
              </span>
              <p className="text-xs text-stone-600 leading-relaxed">
                {shelters.length} refugios verificados activos.<br />
                {pets.filter(p => p.status === 'en_adopcion').length} mascotas disponibles para adopción.<br />
                Sincronización directa con Cloud Firestore.
              </p>
            </div>
          </div>

          <div className="pt-8 border-t border-stone-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
            <p>© {new Date().getFullYear()} Patitas a Casa. Todos los derechos reservados.</p>
            <div className="flex items-center gap-3">
              <span className="text-xs text-stone-500">
                Base de datos activa en tiempo real
              </span>
              <span aria-hidden="true">·</span>
              <button
                onClick={() => setAuthModalOpen(true)}
                className="text-[#C85A32] font-semibold hover:underline cursor-pointer"
              >
                {currentUser ? 'Cambiar Cuenta / Sesión' : 'Iniciar Sesión / Registro'}
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Global Modals */}
      <PetDetailModal
        pet={detailPet}
        onClose={() => setDetailPet(null)}
        onOpenAdopt={(pet) => {
          setDetailPet(null);
          setAdoptPet(pet);
        }}
        onOpenReport={(pet) => {
          setDetailPet(null);
          setReportPetModal(pet);
        }}
        onStartChat={() => setCurrentTab('chat')}
      />

      <AdoptionModal
        pet={adoptPet}
        onClose={() => setAdoptPet(null)}
      />

      <ReportModal
        pet={reportPetModal}
        onClose={() => setReportPetModal(null)}
      />

      {profileModalOpen && (
        <ProfileModal onClose={() => setProfileModalOpen(false)} />
      )}

      <AiAssistantModal
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        onSelectPet={(pet) => setDetailPet(pet)}
      />

      {/* Floating AI Studio Assistant Launcher */}
      <button
        onClick={() => setAiModalOpen(true)}
        className="fixed bottom-6 right-6 z-40 bg-[#C85A32] hover:bg-[#B34E27] text-white p-3.5 pr-5 rounded-full shadow-lg shadow-[#C85A32]/25 border-2 border-white/60 flex items-center gap-3 transition-all hover:scale-105 active:scale-95 group cursor-pointer"
        title="Abrir PatitasBot: Asistente y Matchmaker IA"
      >
        <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-xs flex items-center justify-center text-white text-lg">
          🐾
        </div>
        <div className="text-left hidden sm:block">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-200 block leading-none">
            Google AI Studio
          </span>
          <span className="text-xs font-bold text-white block leading-tight mt-0.5 font-serif">
            Patitas AI
          </span>
        </div>
      </button>

      <AuthModal />
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
