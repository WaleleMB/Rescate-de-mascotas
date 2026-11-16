import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  TrendingUp, 
  BarChart3, 
  FileText, 
  Camera, 
  Upload, 
  ShieldCheck, 
  AlertCircle,
  HelpCircle,
  Eye,
  Calendar,
  MessageSquare,
  Sparkles,
  PawPrint,
  Lock
} from 'lucide-react';
import { Pet, AdoptionQuestion } from '../types';
import { generateRescueStory, evaluateApplicationWithAi } from '../lib/gemini';

interface ShelterDashboardProps {
  onNavigateChat?: () => void;
}

export const ShelterDashboard: React.FC<ShelterDashboardProps> = ({ onNavigateChat }) => {
  const { 
    currentUser, 
    pets, 
    addPet, 
    updatePet, 
    deletePet, 
    updatePetStatus, 
    applications, 
    updateApplicationStatus,
    openChatForApplication,
    shelterQuestions,
    updateShelterQuestions,
    userLocation,
    setAuthModalOpen
  } = useApp();

  const [activeTab, setActiveTab] = useState<'pets' | 'new-pet' | 'applications' | 'questions' | 'metrics'>('pets');

  // Filter only pets and applications owned by this authenticated shelter
  const shelterPets = currentUser ? pets.filter(p => p.shelterId === currentUser.id) : [];
  const shelterApps = currentUser ? applications.filter(a => a.shelterId === currentUser.id) : [];

  // --- NEW PET FORM STATE (RF-6, RF-7, RF-8) ---
  const [name, setName] = useState('');
  const [species, setSpecies] = useState<'perro' | 'gato' | 'conejo' | 'otro'>('perro');
  const [breed, setBreed] = useState('');
  const [ageYears, setAgeYears] = useState(1);
  const [ageMonths, setAgeMonths] = useState(0);
  const [size, setSize] = useState<'pequeño' | 'mediano' | 'grande' | 'gigante'>('mediano');
  const [gender, setGender] = useState<'macho' | 'hembra'>('macho');
  const [energyLevel, setEnergyLevel] = useState<'Bajo' | 'Medio' | 'Alto'>('Medio');
  const [temperamentInput, setTemperamentInput] = useState('');
  const [temperaments, setTemperaments] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [isUrgent, setIsUrgent] = useState(false);

  // Compatibility
  const [compChildren, setCompChildren] = useState(true);
  const [compDogs, setCompDogs] = useState(true);
  const [compCats, setCompCats] = useState(false);

  // Medical History
  const [castrated, setCastrated] = useState(false);
  const [castrationDate, setCastrationDate] = useState('');
  const [dewormed, setDewormed] = useState(false);
  const [dewormingDate, setDewormingDate] = useState('');
  const [vaccineName, setVaccineName] = useState('');
  const [vaccineDate, setVaccineDate] = useState('');
  const [vaccinesList, setVaccinesList] = useState<{ name: string; date: string }[]>([]);
  const [treatmentInput, setTreatmentInput] = useState('');
  const [treatmentsList, setTreatmentsList] = useState<string[]>([]);

  // Photos (camera / gallery / URL)
  const [photosList, setPhotosList] = useState<string[]>([]);
  const [photoUrlInput, setPhotoUrlInput] = useState('');

  // Editing existing pet modal
  const [editingPet, setEditingPet] = useState<Pet | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Resolution note state for applications
  const [resolutionNotes, setResolutionNotes] = useState<Record<string, string>>({});

  // Question builder state
  const [newQuestionText, setNewQuestionText] = useState('');
  const [newQuestionType, setNewQuestionType] = useState<'text' | 'boolean' | 'choice'>('text');
  const [newQuestionRequired, setNewQuestionRequired] = useState(true);
  const [newQuestionOptions, setNewQuestionOptions] = useState('');

  // Gemini AI features
  const [generatingAiStory, setGeneratingAiStory] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiEvaluations, setAiEvaluations] = useState<Record<string, { score: number; verdict: string; observations: string[] }>>({});
  const [evaluatingAppId, setEvaluatingAppId] = useState<string | null>(null);

  const handleGenerateAiStory = async () => {
    if (!name) return;
    setGeneratingAiStory(true);
    setAiError(null);
    try {
      const story = await generateRescueStory({
        name,
        species,
        breed: breed || 'Mestizo',
        age: `${ageYears} años ${ageMonths > 0 ? `y ${ageMonths} meses` : ''}`,
        personality: temperaments
      });
      setDescription(story);
    } catch (e: any) {
      setAiError(e?.message || 'No se pudo generar la historia con Gemini AI.');
    } finally {
      setGeneratingAiStory(false);
    }
  };

  const handleEvaluateAppWithAi = async (appId: string) => {
    const app = shelterApps.find(a => a.id === appId);
    const pet = pets.find(p => p.id === app?.petId);
    if (!app || !pet) return;

    setEvaluatingAppId(appId);
    setAiError(null);
    try {
      const evaluation = await evaluateApplicationWithAi(pet, app);
      setAiEvaluations(prev => ({ ...prev, [appId]: evaluation }));
    } catch (e: any) {
      setAiError(e?.message || 'No se pudo auditar la postulación con Gemini AI.');
    } finally {
      setEvaluatingAppId(null);
    }
  };

  // Handlers for dynamic lists
  const handleAddTemperament = () => {
    if (temperamentInput.trim() && !temperaments.includes(temperamentInput.trim())) {
      setTemperaments([...temperaments, temperamentInput.trim()]);
      setTemperamentInput('');
    }
  };

  const handleAddVaccine = () => {
    if (vaccineName.trim()) {
      setVaccinesList([...vaccinesList, { name: vaccineName.trim(), date: vaccineDate || 'Al día' }]);
      setVaccineName('');
      setVaccineDate('');
    }
  };

  const handleAddTreatment = () => {
    if (treatmentInput.trim()) {
      setTreatmentsList([...treatmentsList, treatmentInput.trim()]);
      setTreatmentInput('');
    }
  };

  // RF-8: Handle file upload / camera capture
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setPhotosList(prev => [event.target?.result as string, ...prev]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleAddPhotoUrl = () => {
    if (photoUrlInput.trim()) {
      setPhotosList([...photosList, photoUrlInput.trim()]);
      setPhotoUrlInput('');
    }
  };

  const handleCreatePet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || currentUser.role !== 'refugio') return;

    await addPet({
      name,
      species,
      breed: breed || 'Mestizo',
      ageYears: Number(ageYears),
      ageMonths: Number(ageMonths),
      size,
      gender,
      temperament: temperaments,
      energyLevel,
      compatibility: {
        children: compChildren,
        dogs: compDogs,
        cats: compCats,
        otherPets: true
      },
      medicalHistory: {
        castrated,
        castrationDate: castrated && castrationDate ? castrationDate : undefined,
        dewormed,
        dewormingDate: dewormed && dewormingDate ? dewormingDate : undefined,
        vaccines: vaccinesList,
        currentTreatments: treatmentsList,
        records: []
      },
      photos: photosList,
      status: 'en_adopcion',
      isUrgent,
      shelterId: currentUser.id,
      shelterName: currentUser.shelterData?.name || currentUser.displayName,
      location: {
        address: currentUser.shelterData?.address || currentUser.locationZone || '',
        lat: Number(currentUser.shelterData?.lat) || userLocation?.lat || 0,
        lng: Number(currentUser.shelterData?.lng) || userLocation?.lng || 0
      },
      description
    });

    // Reset form
    setName('');
    setBreed('');
    setTemperaments([]);
    setVaccinesList([]);
    setTreatmentsList([]);
    setPhotosList([]);
    setDescription('');
    setIsUrgent(false);
    setActiveTab('pets');
  };

  // RF-15: Custom questions handlers
  const handleAddCustomQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestionText.trim()) return;

    const newQ: AdoptionQuestion = {
      id: `q-${Date.now()}`,
      questionText: newQuestionText.trim(),
      type: newQuestionType,
      required: newQuestionRequired,
      options: newQuestionType === 'choice' 
        ? newQuestionOptions.split(',').map(s => s.trim()).filter(Boolean)
        : undefined
    };

    updateShelterQuestions([...shelterQuestions, newQ]);
    setNewQuestionText('');
    setNewQuestionOptions('');
  };

  const handleDeleteQuestion = (id: string) => {
    updateShelterQuestions(shelterQuestions.filter(q => q.id !== id));
  };

  // RF-27: Calculate metrics
  const totalViews = shelterPets.reduce((acc, p) => acc + (p.viewsCount || 0), 0);
  const totalAdopted = shelterPets.filter(p => p.status === 'adoptado').length;
  const inProcessCount = shelterPets.filter(p => p.status === 'en_proceso').length;
  const adoptionRate = shelterPets.length > 0 ? Math.round((totalAdopted / shelterPets.length) * 100) : 0;

  // Access control: strictly verified shelter accounts
  if (!currentUser || currentUser.role !== 'refugio') {
    return (
      <div className="bg-white rounded-3xl p-12 text-center border border-stone-200 shadow-xs space-y-4 max-w-xl mx-auto">
        <div className="w-16 h-16 rounded-full bg-amber-50 text-[#C85A32] flex items-center justify-center mx-auto border border-amber-200">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="font-serif text-2xl font-bold text-stone-900">
          Panel Exclusivo para Refugios Verificados
        </h2>
        <p className="text-xs text-stone-600 leading-relaxed">
          Para publicar rescates, administrar fichas médicas y evaluar postulaciones de adopción, inicia sesión o registra tu cuenta con rol de Refugio / Rescatista.
        </p>
        {!currentUser && (
          <button
            onClick={() => setAuthModalOpen(true)}
            className="py-2.5 px-6 rounded-xl bg-[#C85A32] hover:bg-[#B34E27] text-white text-xs font-semibold shadow-xs cursor-pointer"
          >
            Iniciar Sesión o Registrar Refugio
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {aiError && (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
          <span>{aiError}</span>
          <button onClick={() => setAiError(null)} className="font-bold px-2">×</button>
        </div>
      )}

      {/* Top Header Card */}
      <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 overflow-hidden flex items-center justify-center shrink-0">
            {currentUser.photoURL ? (
              <img src={currentUser.photoURL} alt="" className="w-full h-full object-cover" />
            ) : (
              <ShieldCheck className="w-8 h-8 text-amber-600" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-2xl font-bold text-stone-900">
                {currentUser.shelterData?.name || currentUser.displayName}
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck className="w-3.5 h-3.5" /> Rol Verificado
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              {currentUser.shelterData?.address || 'Completa la dirección desde tu Perfil'} · {currentUser.email}
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-stone-100 rounded-2xl border border-stone-200 text-xs font-medium">
          <button
            onClick={() => setActiveTab('pets')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeTab === 'pets' ? 'bg-white text-stone-900 shadow-xs font-semibold' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Mascotas ({shelterPets.length})
          </button>
          <button
            onClick={() => setActiveTab('new-pet')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
              activeTab === 'new-pet' ? 'bg-amber-600 text-white shadow-xs font-semibold' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Publicar</span>
          </button>
          <button
            onClick={() => setActiveTab('applications')}
            className={`px-3.5 py-2 rounded-xl transition-all relative ${
              activeTab === 'applications' ? 'bg-white text-stone-900 shadow-xs font-semibold' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <span>Postulaciones ({shelterApps.length})</span>
            {shelterApps.filter(a => a.status === 'en_revision').length > 0 && (
              <span className="ml-1 px-1.5 py-0.2 text-[10px] bg-rose-500 text-white rounded-full">
                {shelterApps.filter(a => a.status === 'en_revision').length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('questions')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeTab === 'questions' ? 'bg-white text-stone-900 shadow-xs font-semibold' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Preguntas
          </button>
          <button
            onClick={() => setActiveTab('metrics')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeTab === 'metrics' ? 'bg-white text-stone-900 shadow-xs font-semibold' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Métricas
          </button>
        </div>
      </div>

      {/* --- TAB 1: MIS MASCOTAS (RF-9, RF-10) --- */}
      {activeTab === 'pets' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-bold text-stone-900">
              Catálogo de Animales del Refugio
            </h3>
            <button
              onClick={() => setActiveTab('new-pet')}
              className="py-2 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-4 h-4" /> Publicar Nueva Mascota
            </button>
          </div>

          {shelterPets.length === 0 ? (
            <div className="bg-white p-10 rounded-3xl text-center border border-stone-200 space-y-2">
              <PawPrint className="w-10 h-10 text-stone-300 mx-auto" />
              <p className="text-stone-700 text-sm font-semibold">Todavía no has publicado animales en adopción</p>
              <p className="text-stone-400 text-xs">Haz clic en "Publicar Nueva Mascota" para cargar la primera ficha.</p>
            </div>
          ) : (
          <div className="grid grid-cols-1 gap-3">
            {shelterPets.map(pet => (
              <div 
                key={pet.id} 
                className="bg-white p-4 rounded-2xl border border-stone-200/90 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5">
                  {pet.photos[0] ? (
                    <img
                      src={pet.photos[0]}
                      alt={pet.name}
                      className="w-16 h-16 rounded-xl object-cover border border-stone-200 shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-center shrink-0">
                      <PawPrint className="w-6 h-6 text-stone-400" />
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-display text-lg font-bold text-stone-900">{pet.name}</h4>
                      {pet.isUrgent && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-700">Urgente</span>
                      )}
                    </div>
                    <p className="text-xs text-stone-500 capitalize">
                      {pet.species} · {pet.breed} · {pet.gender} · {pet.size}
                    </p>
                    <div className="mt-1 flex items-center gap-3 text-[11px] text-stone-400">
                      <span>👁️ {pet.viewsCount} visualizaciones</span>
                      <span>•</span>
                      <span>Publicado: {new Date(pet.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>

                {/* Estado en tiempo real + Edición/Baja */}
                <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-end">
                  <div className="text-right">
                    <span className="text-[10px] text-stone-400 block mb-0.5">Estado:</span>
                    <select
                      value={pet.status}
                      onChange={(e) => updatePetStatus(pet.id, e.target.value as Pet['status'])}
                      className="text-xs font-semibold py-1.5 px-3 rounded-xl border border-stone-300 bg-stone-50 focus:ring-2 focus:ring-amber-500 text-stone-800"
                    >
                      <option value="en_adopcion">🟢 En Adopción</option>
                      <option value="en_proceso">🟡 En Proceso</option>
                      <option value="adoptado">⚪ ¡Adoptado!</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5 pt-3 sm:pt-0">
                    <button
                      onClick={() => setEditingPet(pet)}
                      title="Editar publicación"
                      className="p-2 rounded-xl border border-stone-200 hover:bg-stone-50 text-stone-600 transition-colors"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    {confirmDeleteId === pet.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            deletePet(pet.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold"
                        >
                          Confirmar baja
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 rounded-xl border border-stone-200 text-stone-600 text-[11px]"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmDeleteId(pet.id)}
                        title="Dar de baja / Eliminar"
                        className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          )}
        </div>
      )}

      {/* --- TAB 2: PUBLICAR MASCOTA --- */}
      {activeTab === 'new-pet' && (
        <form onSubmit={handleCreatePet} className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs space-y-6">
          <div className="border-b border-stone-100 pb-4">
            <span className="text-xs uppercase font-bold tracking-wider text-amber-600">Formulario Dinámico</span>
            <h3 className="font-display text-2xl font-bold text-stone-900">
              Publicar Nuevo Rescate para Adopción
            </h3>
            <p className="text-xs text-stone-500">
              Solo cuentas con rol verificado de refugio tienen acceso a este formulario.
            </p>
          </div>

          {/* Section 1: Basic Info */}
          <div className="space-y-4">
            <h4 className="text-sm font-bold uppercase tracking-wider text-stone-800">
              1. Datos Básicos del Animal
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Nombre</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Bruno"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-300 focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Especie</label>
                <select
                  value={species}
                  onChange={(e) => setSpecies(e.target.value as any)}
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-300 focus:ring-2 focus:ring-amber-500"
                >
                  <option value="perro">🐶 Perro</option>
                  <option value="gato">🐱 Gato</option>
                  <option value="conejo">🐰 Conejo</option>
                  <option value="otro">🐾 Otro animal</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Raza o Tipo</label>
                <input
                  type="text"
                  placeholder="Ej. Mestizo, Pitbull cruza..."
                  value={breed}
                  onChange={(e) => setBreed(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-300 focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Años de edad</label>
                <input
                  type="number"
                  min="0"
                  max="25"
                  value={ageYears}
                  onChange={(e) => setAgeYears(Number(e.target.value))}
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Meses adicionales</label>
                <input
                  type="number"
                  min="0"
                  max="11"
                  value={ageMonths}
                  onChange={(e) => setAgeMonths(Number(e.target.value))}
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Tamaño</label>
                <select
                  value={size}
                  onChange={(e) => setSize(e.target.value as any)}
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-300"
                >
                  <option value="pequeño">Pequeño (&lt;10 kg)</option>
                  <option value="mediano">Mediano (10-25 kg)</option>
                  <option value="grande">Grande (25-40 kg)</option>
                  <option value="gigante">Gigante (&gt;40 kg)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Género</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as any)}
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-300"
                >
                  <option value="macho">Macho</option>
                  <option value="hembra">Hembra</option>
                </select>
              </div>
            </div>

            {/* Temperament & Energy */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Temperamento / Personalidad</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="Ej. Juguetón, Dócil, Guardián..."
                    value={temperamentInput}
                    onChange={(e) => setTemperamentInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddTemperament(); } }}
                    className="flex-1 text-xs p-2.5 rounded-xl border border-stone-300"
                  />
                  <button
                    type="button"
                    onClick={handleAddTemperament}
                    className="px-3 py-2 bg-stone-800 text-white rounded-xl text-xs font-semibold"
                  >
                    Agregar
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {temperaments.map((t, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 text-xs">
                      {t}
                      <button
                        type="button"
                        onClick={() => setTemperaments(temperaments.filter((_, i) => i !== idx))}
                        className="text-stone-400 hover:text-rose-600"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Nivel de Energía</label>
                <div className="flex gap-2">
                  {(['Bajo', 'Medio', 'Alto'] as const).map(lvl => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setEnergyLevel(lvl)}
                      className={`flex-1 py-2 rounded-xl text-xs font-semibold border ${
                        energyLevel === lvl ? 'bg-amber-600 text-white border-amber-600' : 'bg-stone-50 border-stone-300 text-stone-700'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>

                <div className="mt-4 flex items-center gap-4">
                  <label className="flex items-center gap-1.5 text-xs text-stone-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isUrgent}
                      onChange={(e) => setIsUrgent(e.target.checked)}
                      className="rounded text-rose-600 focus:ring-rose-500"
                    />
                    <span className="font-bold text-rose-600">Marcar como Caso Urgente</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Compatibility */}
            <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200/80">
              <span className="text-xs font-bold text-stone-700 block mb-2">Compatibilidad del animal:</span>
              <div className="flex flex-wrap gap-6 text-xs text-stone-800">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={compChildren}
                    onChange={(e) => setCompChildren(e.target.checked)}
                    className="rounded text-amber-600"
                  />
                  <span>Apto con Niños</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={compDogs}
                    onChange={(e) => setCompDogs(e.target.checked)}
                    className="rounded text-amber-600"
                  />
                  <span>Apto con otros Perros</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={compCats}
                    onChange={(e) => setCompCats(e.target.checked)}
                    className="rounded text-amber-600"
                  />
                  <span>Apto con Gatos</span>
                </label>
              </div>
            </div>
          </div>

          {/* Section 2: Medical History */}
          <div className="space-y-4 pt-4 border-t border-stone-100">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold uppercase tracking-wider text-stone-800">
                2. Historial Médico Flexible
              </h4>
              <span className="text-xs text-stone-500">Bloques dinámicos de vacunación y cirugías</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Castration */}
              <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={castrated}
                    onChange={(e) => setCastrated(e.target.checked)}
                    className="rounded text-amber-600"
                  />
                  <span className="text-xs font-semibold text-stone-800">¿Castrado / Esterilizado?</span>
                </label>
                {castrated && (
                  <div>
                    <label className="text-[11px] text-stone-500 block">Fecha aproximada de castración:</label>
                    <input
                      type="date"
                      value={castrationDate}
                      onChange={(e) => setCastrationDate(e.target.value)}
                      className="w-full text-xs p-2 rounded-lg border border-stone-300 bg-white"
                    />
                  </div>
                )}
              </div>

              {/* Dewormed */}
              <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dewormed}
                    onChange={(e) => setDewormed(e.target.checked)}
                    className="rounded text-amber-600"
                  />
                  <span className="text-xs font-semibold text-stone-800">¿Desparasitación al día?</span>
                </label>
                {dewormed && (
                  <div>
                    <label className="text-[11px] text-stone-500 block">Última dosis desparasitante:</label>
                    <input
                      type="date"
                      value={dewormingDate}
                      onChange={(e) => setDewormingDate(e.target.value)}
                      className="w-full text-xs p-2 rounded-lg border border-stone-300 bg-white"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Vaccines dynamic list */}
            <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
              <span className="text-xs font-bold text-stone-700 block">Añadir Vacunas al Historial:</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Nombre de vacuna (ej. Sextuple)"
                  value={vaccineName}
                  onChange={(e) => setVaccineName(e.target.value)}
                  className="text-xs p-2 rounded-xl border border-stone-300 bg-white"
                />
                <input
                  type="date"
                  value={vaccineDate}
                  onChange={(e) => setVaccineDate(e.target.value)}
                  className="text-xs p-2 rounded-xl border border-stone-300 bg-white"
                />
                <button
                  type="button"
                  onClick={handleAddVaccine}
                  className="py-2 px-3 bg-amber-600 text-white rounded-xl text-xs font-semibold hover:bg-amber-700"
                >
                  + Agregar Vacuna
                </button>
              </div>

              {vaccinesList.length > 0 && (
                <div className="space-y-1.5 pt-2">
                  {vaccinesList.map((v, i) => (
                    <div key={i} className="flex items-center justify-between text-xs bg-white p-2 rounded-lg border border-stone-200">
                      <span className="font-medium text-stone-800">💉 {v.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-stone-400 font-mono text-[11px]">{v.date}</span>
                        <button
                          type="button"
                          onClick={() => setVaccinesList(vaccinesList.filter((_, idx) => idx !== i))}
                          className="text-rose-500 hover:text-rose-700 text-sm font-bold px-1"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Treatments dynamic list */}
            <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-2">
              <span className="text-xs font-bold text-stone-700 block">Tratamientos Médicos Actuales (si aplica):</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Ej. Gotas óticas cada 12 hs, dieta gástrica..."
                  value={treatmentInput}
                  onChange={(e) => setTreatmentInput(e.target.value)}
                  className="flex-1 text-xs p-2.5 rounded-xl border border-stone-300 bg-white"
                />
                <button
                  type="button"
                  onClick={handleAddTreatment}
                  className="px-4 py-2 bg-stone-800 text-white rounded-xl text-xs font-semibold"
                >
                  Agregar
                </button>
              </div>
              {treatmentsList.map((tr, i) => (
                <div key={i} className="flex justify-between items-center text-xs bg-white p-2 rounded-lg border border-stone-200">
                  <span>💊 {tr}</span>
                  <button
                    type="button"
                    onClick={() => setTreatmentsList(treatmentsList.filter((_, idx) => idx !== i))}
                    className="text-rose-500 font-bold px-1"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Section 3: Photos */}
          <div className="space-y-4 pt-4 border-t border-stone-100">
            <h4 className="text-sm font-bold uppercase tracking-wider text-stone-800">
              3. Fotos Multimedia desde Móvil / Web
            </h4>

            {/* Camera / File upload input */}
            <div className="p-4 border-2 border-dashed border-stone-300 rounded-2xl text-center bg-stone-50/50">
              <div className="flex flex-col items-center justify-center gap-2">
                <div className="flex gap-2">
                  <Camera className="w-8 h-8 text-amber-600" />
                  <Upload className="w-8 h-8 text-stone-400" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-stone-800">
                    Capturar con la cámara del móvil o seleccionar de la galería
                  </p>
                  <p className="text-[11px] text-stone-500">
                    Formatos JPG, PNG, WEBP (se optimizan automáticamente en la nube)
                  </p>
                </div>
                <label className="mt-2 inline-flex items-center gap-1.5 py-2 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs cursor-pointer shadow-xs">
                  <span>Elegir fotos / Usar cámara</span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Or URL input */}
            <div className="flex gap-2">
              <input
                type="url"
                placeholder="O pegar URL de imagen externa..."
                value={photoUrlInput}
                onChange={(e) => setPhotoUrlInput(e.target.value)}
                className="flex-1 text-xs p-2.5 rounded-xl border border-stone-300"
              />
              <button
                type="button"
                onClick={handleAddPhotoUrl}
                className="px-4 py-2 bg-stone-700 text-white rounded-xl text-xs font-semibold"
              >
                Añadir URL
              </button>
            </div>

            {/* Photo preview list */}
            {photosList.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                {photosList.map((ph, idx) => (
                  <div key={idx} className="relative aspect-square rounded-xl overflow-hidden border border-stone-200 group">
                    <img src={ph} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setPhotosList(photosList.filter((_, i) => i !== idx))}
                      className="absolute top-1 right-1 p-1 rounded-full bg-rose-600 text-white text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      ×
                    </button>
                    {idx === 0 && (
                      <span className="absolute bottom-1 left-1 text-[9px] bg-stone-900/80 text-white px-1.5 py-0.5 rounded">
                        Principal
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Description & Story with Gemini AI Button */}
          <div className="space-y-2 pt-4 border-t border-stone-100">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-stone-700">Historia & Descripción del Rescate</label>
              <button
                type="button"
                onClick={handleGenerateAiStory}
                disabled={generatingAiStory || !name}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#edf4ee] hover:bg-[#deede0] border border-[#cde0d0] text-[#1c4728] text-xs font-semibold transition-colors disabled:opacity-50"
              >
                <Sparkles className={`w-3.5 h-3.5 text-[#246135] ${generatingAiStory ? 'animate-spin' : ''}`} />
                <span>{generatingAiStory ? 'Generando con Gemini AI...' : '✨ Redactar con Gemini AI'}</span>
              </button>
            </div>
            <textarea
              required
              rows={4}
              placeholder="Cuéntanos dónde fue encontrado, sus hábitos, qué familia busca... (o usa el botón de Gemini AI arriba para redactar una historia automáticamente)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full text-xs p-3 rounded-xl border border-stone-300 focus:ring-2 focus:ring-[#c85a32]"
            />
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-3 pt-4 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setActiveTab('pets')}
              className="py-2.5 px-5 rounded-xl border border-stone-300 text-stone-700 text-xs font-semibold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="py-2.5 px-6 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs"
            >
              Publicar Mascota en el Catálogo Oficial
            </button>
          </div>
        </form>
      )}

      {/* --- TAB 3: SOLICITUDES RECIBIDAS --- */}
      {activeTab === 'applications' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-bold text-stone-900">
              Panel de Postulaciones Recibidas
            </h3>
            <span className="text-xs text-stone-500">
              Agrupadas por candidato y vinculadas al animal
            </span>
          </div>

          {shelterApps.length === 0 ? (
            <div className="bg-white p-8 rounded-3xl text-center border border-stone-200">
              <FileText className="w-12 h-12 text-stone-300 mx-auto mb-2" />
              <p className="text-stone-600 text-sm font-semibold">Aún no hay postulaciones recibidas</p>
              <p className="text-stone-400 text-xs">Cuando un adoptante envíe un formulario aparecerá aquí.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {shelterApps.map(app => {
                const statusColors = {
                  en_revision: 'bg-amber-50 text-amber-800 border-amber-200',
                  aceptada: 'bg-emerald-50 text-emerald-800 border-emerald-200',
                  rechazada: 'bg-rose-50 text-rose-800 border-rose-200'
                }[app.status];

                return (
                  <div key={app.id} className="bg-white rounded-3xl p-5 border border-stone-200 shadow-xs space-y-4">
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
                      <div className="flex items-center gap-3">
                        {app.petPhoto ? (
                          <img
                            src={app.petPhoto}
                            alt={app.petName}
                            className="w-12 h-12 rounded-xl object-cover border border-stone-200 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-center shrink-0">
                            <PawPrint className="w-5 h-5 text-stone-400" />
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-stone-500">Postulación por</span>
                            <span className="font-display text-base font-bold text-stone-900">{app.petName}</span>
                          </div>
                          <p className="text-xs text-stone-600 font-medium">
                            Adoptante: <strong>{app.adopterName}</strong> ({app.adopterEmail} · 📞 {app.adopterPhone})
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`text-xs px-3 py-1 rounded-full border font-semibold capitalize ${statusColors}`}>
                          {app.status === 'en_revision' ? 'En Revisión' : app.status === 'aceptada' ? 'Aceptada 🎉' : 'Rechazada'}
                        </span>
                        <span className="text-[11px] text-stone-400 font-mono">
                          {new Date(app.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    {/* Answers */}
                    <div className="bg-stone-50/80 p-4 rounded-2xl border border-stone-100 space-y-2">
                      <span className="text-xs font-bold text-stone-700 block mb-1">
                        Respuestas al Cuestionario de Adopción:
                      </span>
                      {Object.entries(app.answers).map(([key, val]) => (
                        <div key={key} className="text-xs flex flex-col sm:flex-row sm:justify-between py-1 border-b border-stone-200/50 last:border-none">
                          <span className="text-stone-500 font-medium">Pregunta ({key}):</span>
                          <span className="text-stone-800 font-semibold max-w-md text-right sm:text-left">
                            {typeof val === 'boolean' ? (val ? 'Sí' : 'No') : String(val)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Current notes */}
                    {app.resolutionNotes && (
                      <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200/60 text-xs text-amber-900">
                        <strong>Nota enviada al adoptante:</strong> {app.resolutionNotes}
                      </div>
                    )}

                    {/* Gemini AI Evaluation Box */}
                    {aiEvaluations[app.id] ? (
                      <div className="p-3.5 bg-[#edf4ee] border border-[#cde0d0] rounded-2xl text-xs space-y-1.5">
                        <div className="flex items-center justify-between font-bold text-[#1c4728]">
                          <span className="flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-[#246135]" />
                            <span>Auditoría Gemini AI: Veredicto {aiEvaluations[app.id].verdict}</span>
                          </span>
                          <span className="bg-[#246135] text-white px-2 py-0.5 rounded text-[11px]">
                            {aiEvaluations[app.id].score}% Compatibilidad
                          </span>
                        </div>
                        <ul className="list-disc list-inside text-stone-700 space-y-0.5 text-[11px]">
                          {aiEvaluations[app.id].observations.map((obs, i) => (
                            <li key={i}>{obs}</li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleEvaluateAppWithAi(app.id)}
                        disabled={evaluatingAppId === app.id}
                        className="py-1.5 px-3 rounded-xl border border-[#cde0d0] bg-[#edf4ee] hover:bg-[#deede0] text-[#1c4728] text-xs font-semibold flex items-center gap-1.5 transition-colors w-fit"
                      >
                        <Sparkles className={`w-3.5 h-3.5 text-[#246135] ${evaluatingAppId === app.id ? 'animate-spin' : ''}`} />
                        <span>{evaluatingAppId === app.id ? 'Analizando con Gemini AI...' : '✨ Auditar Postulación con Gemini AI'}</span>
                      </button>
                    )}

                    {/* RF-18: Dictaminar Resolución */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                      <input
                        type="text"
                        placeholder="Escribir nota o motivo para el adoptante (opcional)..."
                        value={resolutionNotes[app.id] ?? ''}
                        onChange={(e) => setResolutionNotes({ ...resolutionNotes, [app.id]: e.target.value })}
                        className="text-xs p-2.5 rounded-xl border border-stone-300 flex-1"
                      />

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const chId = await openChatForApplication(app);
                            if (chId) onNavigateChat?.();
                          }}
                          className="py-2 px-3 rounded-xl border border-stone-300 text-stone-700 bg-white hover:bg-stone-50 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-[#C85A32]" /> Chatear
                        </button>
                        <button
                          onClick={() => updateApplicationStatus(app.id, 'en_revision', resolutionNotes[app.id])}
                          className="py-2 px-3 rounded-xl border border-amber-300 text-amber-800 bg-amber-50 text-xs font-semibold hover:bg-amber-100 cursor-pointer"
                        >
                          En Revisión
                        </button>
                        <button
                          onClick={() => updateApplicationStatus(app.id, 'aceptada', resolutionNotes[app.id])}
                          className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Aceptar
                        </button>
                        <button
                          onClick={() => updateApplicationStatus(app.id, 'rechazada', resolutionNotes[app.id])}
                          className="py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Rechazar
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* --- TAB 4: CREADOR DE FORMULARIOS --- */}
      {activeTab === 'questions' && (
        <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs space-y-6">
          <div>
            <span className="text-xs uppercase font-bold tracking-wider text-amber-600">Personalización</span>
            <h3 className="font-display text-2xl font-bold text-stone-900">
              Creador de Formularios de Adopción
            </h3>
            <p className="text-xs text-stone-500">
              Estructura las preguntas personalizadas que todo adoptante deberá responder al postularse a tus animales.
            </p>
          </div>

          {/* Existing Questions List */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold text-stone-700 uppercase tracking-wider">
              Preguntas actuales activas ({shelterQuestions.length}):
            </h4>
            {shelterQuestions.map((q, idx) => (
              <div key={q.id} className="p-3 bg-stone-50 rounded-2xl border border-stone-200 flex items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-bold text-amber-700 mr-2">#{idx + 1}</span>
                  <span className="font-medium text-stone-900">{q.questionText}</span>
                  <div className="flex items-center gap-2 mt-0.5 text-[11px] text-stone-400">
                    <span className="capitalize">Tipo: {q.type}</span>
                    <span>•</span>
                    <span>{q.required ? 'Obligatoria' : 'Opcional'}</span>
                    {q.options && <span>• Opciones: {q.options.join(', ')}</span>}
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteQuestion(q.id)}
                  className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Add New Question Form */}
          <form onSubmit={handleAddCustomQuestion} className="p-4 bg-amber-50/50 rounded-2xl border border-amber-200/60 space-y-3">
            <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider">
              + Añadir Nueva Pregunta al Formulario:
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-stone-700 mb-1">Texto de la Pregunta</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. ¿Cuentas con veterinario de confianza cerca de tu domicilio?"
                  value={newQuestionText}
                  onChange={(e) => setNewQuestionText(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-300 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Tipo de Respuesta</label>
                <select
                  value={newQuestionType}
                  onChange={(e) => setNewQuestionType(e.target.value as any)}
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-300 bg-white"
                >
                  <option value="text">Texto abierto</option>
                  <option value="boolean">Sí / No</option>
                  <option value="choice">Selección múltiple</option>
                </select>
              </div>
            </div>

            {newQuestionType === 'choice' && (
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Opciones separadas por coma
                </label>
                <input
                  type="text"
                  placeholder="Opción 1, Opción 2, Opción 3"
                  value={newQuestionOptions}
                  onChange={(e) => setNewQuestionOptions(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-300 bg-white"
                />
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newQuestionRequired}
                  onChange={(e) => setNewQuestionRequired(e.target.checked)}
                  className="rounded text-amber-600"
                />
                <span>Marcar como respuesta obligatoria</span>
              </label>

              <button
                type="submit"
                className="py-2 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs shadow-xs"
              >
                Guardar Pregunta en Plantilla
              </button>
            </div>
          </form>
        </div>
      )}

      {/* --- TAB 5: MÉTRICAS DEL REFUGIO --- */}
      {activeTab === 'metrics' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs">
            <span className="text-xs uppercase font-bold tracking-wider text-amber-600">Analítica & Impacto</span>
            <h3 className="font-display text-2xl font-bold text-stone-900">
              Métricas Operativas del Refugio
            </h3>
            <p className="text-xs text-stone-500">
              Estadísticas calculadas en tiempo real de visualizaciones, adopciones exitosas y postulaciones.
            </p>

            {/* KPI Cards */}
            <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200/60">
                <span className="text-xs text-amber-800 font-semibold block">Visualizaciones Totales</span>
                <span className="font-display text-3xl font-bold text-amber-900 mt-1 block">{totalViews}</span>
                <span className="text-[11px] text-amber-700 mt-1 block">Por todas las mascotas</span>
              </div>

              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200/60">
                <span className="text-xs text-emerald-800 font-semibold block">Tasa de Adopción</span>
                <span className="font-display text-3xl font-bold text-emerald-900 mt-1 block">{adoptionRate}%</span>
                <span className="text-[11px] text-emerald-700 mt-1 block">{totalAdopted} adoptados</span>
              </div>

              <div className="p-4 bg-blue-50 rounded-2xl border border-blue-200/60">
                <span className="text-xs text-blue-800 font-semibold block">Postulaciones</span>
                <span className="font-display text-3xl font-bold text-blue-900 mt-1 block">{shelterApps.length}</span>
                <span className="text-[11px] text-blue-700 mt-1 block">Recibidas en total</span>
              </div>

              <div className="p-4 bg-stone-100 rounded-2xl border border-stone-200/80">
                <span className="text-xs text-stone-700 font-semibold block">En Proceso Activo</span>
                <span className="font-display text-3xl font-bold text-stone-900 mt-1 block">{inProcessCount}</span>
                <span className="text-[11px] text-stone-500 mt-1 block">Entrevistas / visitas</span>
              </div>
            </div>

            {/* Per-Pet Views Table */}
            <div className="mt-6">
              <h4 className="text-xs font-bold text-stone-700 uppercase tracking-wider mb-3">
                Rendimiento de Visualizaciones por Mascota:
              </h4>
              <div className="space-y-2">
                {shelterPets.map(p => {
                  const maxViews = Math.max(...shelterPets.map(s => s.viewsCount || 1), 10);
                  const pct = Math.round(((p.viewsCount || 0) / maxViews) * 100);

                  return (
                    <div key={p.id} className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 w-48 shrink-0">
                        {p.photos[0] ? (
                          <img src={p.photos[0]} alt="" className="w-8 h-8 rounded-lg object-cover" />
                        ) : (
                          <div className="w-8 h-8 rounded-lg bg-stone-200 flex items-center justify-center">
                            <PawPrint className="w-4 h-4 text-stone-500" />
                          </div>
                        )}
                        <span className="font-semibold text-xs text-stone-900 truncate">{p.name}</span>
                      </div>

                      <div className="flex-1 hidden sm:block">
                        <div className="w-full bg-stone-200 rounded-full h-2 overflow-hidden">
                          <div className="bg-amber-500 h-2 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-xs font-bold text-stone-800">{p.viewsCount || 0} visitas</span>
                        <span className="text-[10px] text-stone-400 block capitalize">{p.status.replace('_', ' ')}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDIT PET MODAL */}
      {editingPet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full border border-stone-200 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <h3 className="font-display text-xl font-bold text-stone-900">
                Editar Publicación de {editingPet.name}
              </h3>
              <button onClick={() => setEditingPet(null)} className="text-stone-400 hover:text-stone-700">×</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-stone-700 block mb-1">Nombre</label>
                <input
                  type="text"
                  value={editingPet.name}
                  onChange={(e) => setEditingPet({ ...editingPet, name: e.target.value })}
                  className="w-full p-2 rounded-xl border border-stone-300"
                />
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">Descripción</label>
                <textarea
                  rows={3}
                  value={editingPet.description}
                  onChange={(e) => setEditingPet({ ...editingPet, description: e.target.value })}
                  className="w-full p-2 rounded-xl border border-stone-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-stone-700 block mb-1">Años</label>
                  <input
                    type="number"
                    value={editingPet.ageYears}
                    onChange={(e) => setEditingPet({ ...editingPet, ageYears: Number(e.target.value) })}
                    className="w-full p-2 rounded-xl border border-stone-300"
                  />
                </div>
                <div>
                  <label className="font-semibold text-stone-700 block mb-1">Estado</label>
                  <select
                    value={editingPet.status}
                    onChange={(e) => setEditingPet({ ...editingPet, status: e.target.value as any })}
                    className="w-full p-2 rounded-xl border border-stone-300"
                  >
                    <option value="en_adopcion">En Adopción</option>
                    <option value="en_proceso">En Proceso</option>
                    <option value="adoptado">Adoptado</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
              <button
                onClick={() => setEditingPet(null)}
                className="py-2 px-4 rounded-xl border border-stone-300 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  updatePet(editingPet.id, editingPet);
                  setEditingPet(null);
                }}
                className="py-2 px-5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
              >
                Guardar Cambios
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
