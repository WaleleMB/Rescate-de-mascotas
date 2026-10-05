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
import { Pet, LostPetReport } from './types';
import { Heart, ShieldCheck, HelpCircle, CheckCircle2 } from 'lucide-react';

function AppContent() {
  const { currentUser, setAuthModalOpen } = useApp();

  const [currentTab, setCurrentTab] = useState<string>('feed');

  // Modals
  const [detailPet, setDetailPet] = useState<Pet | null>(null);
  const [adoptPet, setAdoptPet] = useState<Pet | null>(null);
  const [reportPetModal, setReportPetModal] = useState<Pet | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-stone-50/60 font-sans selection:bg-amber-200 selection:text-amber-900">
      {/* Top Navigation */}
      <Navbar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        onOpenProfile={() => setProfileModalOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {currentTab === 'feed' && (
          <FeedView
            onOpenDetail={(pet) => setDetailPet(pet)}
            onOpenAdopt={(pet) => setAdoptPet(pet)}
            onOpenReport={(pet) => setReportPetModal(pet)}
            onNavigateMap={() => setCurrentTab('mapa')}
          />
        )}

        {currentTab === 'mapa' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-bold text-stone-900">
                  Mapa Interactivo de Adopciones & SOS (RF-14, RF-23)
                </h2>
                <p className="text-xs text-stone-500">
                  Explora mascotas disponibles, refugios físicos y alertas de animales perdidos con cálculo de proximidad.
                </p>
              </div>
            </div>

            <MapView
              onSelectPet={(pet) => setDetailPet(pet)}
              onSelectLostPet={() => setCurrentTab('perdidos')}
            />
          </div>
        )}

        {currentTab === 'refugio' && <ShelterDashboard />}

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

      {/* Footer */}
      <footer className="bg-white border-t border-stone-200 mt-12 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-stone-500">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-amber-600 text-white flex items-center justify-center font-bold text-xs">
              🐾
            </div>
            <span className="font-display font-bold text-stone-800 text-sm">Patitas a Casa</span>
            <span>· Rescate animal y adopción responsable</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px]">
            <span className="text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 font-semibold">
              Firebase Project: rescate-de-perritos ✓
            </span>
            <span>RF-1 a RF-30 Implementados</span>
            <button
              onClick={() => setAuthModalOpen(true)}
              className="text-amber-700 font-semibold hover:underline"
            >
              Cambiar Cuenta / Auth Firebase
            </button>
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

      <AuthModal />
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
