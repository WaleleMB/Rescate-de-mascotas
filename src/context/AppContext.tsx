import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  Pet, 
  UserProfile, 
  LostPetReport, 
  SuccessStory, 
  ChatMessage, 
  ChatChannel, 
  AppNotification, 
  AdoptionApplication, 
  UserRole,
  AdoptionQuestion 
} from '../types';
import { 
  INITIAL_PETS, 
  INITIAL_SHELTERS, 
  INITIAL_LOST_PETS, 
  INITIAL_SUCCESS_STORIES, 
  INITIAL_APPLICATIONS, 
  INITIAL_CHANNELS, 
  INITIAL_MESSAGES 
} from '../lib/initialData';
import { auth, signInWithEmailAndPassword, createUserWithEmailAndPassword, fbSignOut } from '../lib/firebase';

interface GeoLocation {
  lat: number;
  lng: number;
  city?: string;
  accuracy?: number;
}

interface AppContextType {
  currentUser: UserProfile;
  setCurrentUser: React.Dispatch<React.SetStateAction<UserProfile>>;
  switchRole: (role: UserRole) => void;
  switchPredefinedUser: (type: 'adopter' | 'shelter1' | 'shelter2') => void;
  
  // Pets
  pets: Pet[];
  addPet: (pet: Omit<Pet, 'id' | 'reportsCount' | 'viewsCount' | 'createdAt' | 'updatedAt'>) => void;
  updatePet: (id: string, updates: Partial<Pet>) => void;
  deletePet: (id: string) => void;
  updatePetStatus: (id: string, status: Pet['status']) => void;
  incrementPetView: (id: string) => void;
  reportPet: (id: string, reason: string) => { success: boolean; message: string; autoHidden: boolean };
  
  // Favorites
  favorites: string[];
  toggleFavorite: (petId: string) => void;
  isFavorite: (petId: string) => boolean;
  
  // Geolocation & Distance
  userLocation: GeoLocation | null;
  requestGeolocation: () => void;
  calculateDistance: (lat: number, lng: number) => number | null;
  
  // Adoption Applications
  applications: AdoptionApplication[];
  submitApplication: (appData: Omit<AdoptionApplication, 'id' | 'createdAt' | 'updatedAt' | 'status'>) => void;
  updateApplicationStatus: (id: string, status: 'en_revision' | 'aceptada' | 'rechazada', notes?: string) => void;
  
  // Shelter Questions (RF-15)
  shelterQuestions: AdoptionQuestion[];
  updateShelterQuestions: (questions: AdoptionQuestion[]) => void;
  
  // Lost Pets (RF-22, RF-23)
  lostPets: LostPetReport[];
  reportLostPet: (data: Omit<LostPetReport, 'id' | 'createdAt' | 'resolved'>) => void;
  resolveLostPet: (id: string) => void;
  
  // Chat (RF-20, RF-21)
  channels: ChatChannel[];
  messages: ChatMessage[];
  currentChannelId: string | null;
  setCurrentChannelId: (id: string | null) => void;
  sendMessage: (channelId: string, text: string, imageURL?: string) => void;
  startChatWithShelter: (pet: Pet) => string;
  
  // Success Stories (RF-28)
  successStories: SuccessStory[];
  addSuccessStory: (story: Omit<SuccessStory, 'id' | 'likes' | 'date' | 'likedBy'>) => void;
  toggleLikeStory: (id: string) => void;
  
  // Notifications (RF-19, RF-23)
  notifications: AppNotification[];
  unreadNotificationCount: number;
  markNotificationAsRead: (id: string) => void;
  clearAllNotifications: () => void;
  addNotification: (title: string, message: string, type: AppNotification['type'], linkTab?: string) => void;
  
  // Offline & Sync (RF-29, RF-30)
  isOnline: boolean;
  
  // Auth Modal State
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  loginWithEmail: (email: string, pass: string) => Promise<boolean>;
  registerWithEmail: (email: string, pass: string, name: string, role: UserRole) => Promise<boolean>;
  logout: () => void;
}

const DEFAULT_ADOPTER: UserProfile = {
  id: 'user-adopter-demo',
  email: 'ana.adopta@gmail.com',
  displayName: 'Ana Rodríguez',
  role: 'adoptante',
  photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
  phone: '+54 9 11 4400-3322',
  locationZone: 'Palermo, CABA',
  isVerified: true
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  // Online / Offline Status (RF-29)
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Current User with Persistence (RF-1, RF-2, RF-3, RF-4, RF-5)
  const [currentUser, setCurrentUser] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem('patitas_user');
      return saved ? JSON.parse(saved) : DEFAULT_ADOPTER;
    } catch {
      return DEFAULT_ADOPTER;
    }
  });

  useEffect(() => {
    localStorage.setItem('patitas_user', JSON.stringify(currentUser));
  }, [currentUser]);

  // Auth modal
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Pets state (RF-6 to RF-10, RF-25, RF-26)
  const [pets, setPets] = useState<Pet[]>(() => {
    try {
      const saved = localStorage.getItem('patitas_pets');
      return saved ? JSON.parse(saved) : INITIAL_PETS;
    } catch {
      return INITIAL_PETS;
    }
  });

  useEffect(() => {
    localStorage.setItem('patitas_pets', JSON.stringify(pets));
  }, [pets]);

  // Favorites state (RF-24, RF-29)
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('patitas_favorites');
      return saved ? JSON.parse(saved) : ['pet-1', 'pet-2'];
    } catch {
      return ['pet-1', 'pet-2'];
    }
  });

  useEffect(() => {
    localStorage.setItem('patitas_favorites', JSON.stringify(favorites));
  }, [favorites]);

  // Geolocation (RF-13, RF-14, RF-23)
  // Default to Buenos Aires center coordinates
  const [userLocation, setUserLocation] = useState<GeoLocation | null>(() => {
    try {
      const saved = localStorage.getItem('patitas_user_loc');
      return saved ? JSON.parse(saved) : { lat: -34.5880, lng: -58.4300, city: 'Palermo, CABA' };
    } catch {
      return { lat: -34.5880, lng: -58.4300, city: 'Palermo, CABA' };
    }
  });

  const requestGeolocation = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const loc = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            city: 'Ubicación actual detectada'
          };
          setUserLocation(loc);
          localStorage.setItem('patitas_user_loc', JSON.stringify(loc));
          addNotification(
            'Geolocalización activa',
            `Coordenadas obtenidas (${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}). Ahora puedes ver distancias y alertas de 5 km.`,
            'system'
          );
        },
        (err) => {
          console.warn('Geolocation denied or unavailable, using default center:', err);
          // Fallback to Palermo coords
          const loc = { lat: -34.5880, lng: -58.4300, city: 'Palermo, CABA' };
          setUserLocation(loc);
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }
  };

  useEffect(() => {
    requestGeolocation();
  }, []);

  const calculateDistance = (lat: number, lng: number): number | null => {
    if (!userLocation) return null;
    const toRad = (x: number) => (x * Math.PI) / 180;
    const R = 6371; // Earth radius in KM
    const dLat = toRad(lat - userLocation.lat);
    const dLng = toRad(lng - userLocation.lng);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(userLocation.lat)) *
        Math.cos(toRad(lat)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 10) / 10;
  };

  // Applications (RF-16, RF-17, RF-18)
  const [applications, setApplications] = useState<AdoptionApplication[]>(() => {
    try {
      const saved = localStorage.getItem('patitas_apps');
      return saved ? JSON.parse(saved) : INITIAL_APPLICATIONS;
    } catch {
      return INITIAL_APPLICATIONS;
    }
  });

  useEffect(() => {
    localStorage.setItem('patitas_apps', JSON.stringify(applications));
  }, [applications]);

  // Shelter Questions (RF-15)
  const [shelterQuestions, setShelterQuestions] = useState<AdoptionQuestion[]>(() => {
    return INITIAL_SHELTERS[0].shelterData?.customQuestions || [];
  });

  const updateShelterQuestions = (questions: AdoptionQuestion[]) => {
    setShelterQuestions(questions);
    if (currentUser.role === 'refugio') {
      setCurrentUser(prev => ({
        ...prev,
        shelterData: prev.shelterData ? {
          ...prev.shelterData,
          customQuestions: questions
        } : undefined
      }));
    }
  };

  // Lost Pets (RF-22, RF-23)
  const [lostPets, setLostPets] = useState<LostPetReport[]>(() => {
    try {
      const saved = localStorage.getItem('patitas_lost_pets');
      return saved ? JSON.parse(saved) : INITIAL_LOST_PETS;
    } catch {
      return INITIAL_LOST_PETS;
    }
  });

  useEffect(() => {
    localStorage.setItem('patitas_lost_pets', JSON.stringify(lostPets));
  }, [lostPets]);

  // Chat (RF-20, RF-21)
  const [channels, setChannels] = useState<ChatChannel[]>(() => {
    try {
      const saved = localStorage.getItem('patitas_channels');
      return saved ? JSON.parse(saved) : INITIAL_CHANNELS;
    } catch {
      return INITIAL_CHANNELS;
    }
  });

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem('patitas_messages');
      return saved ? JSON.parse(saved) : INITIAL_MESSAGES;
    } catch {
      return INITIAL_MESSAGES;
    }
  });

  const [currentChannelId, setCurrentChannelId] = useState<string | null>(
    INITIAL_CHANNELS[0]?.id || null
  );

  useEffect(() => {
    localStorage.setItem('patitas_channels', JSON.stringify(channels));
  }, [channels]);

  useEffect(() => {
    localStorage.setItem('patitas_messages', JSON.stringify(messages));
  }, [messages]);

  // Success Stories (RF-28)
  const [successStories, setSuccessStories] = useState<SuccessStory[]>(() => {
    try {
      const saved = localStorage.getItem('patitas_stories');
      return saved ? JSON.parse(saved) : INITIAL_SUCCESS_STORIES;
    } catch {
      return INITIAL_SUCCESS_STORIES;
    }
  });

  useEffect(() => {
    localStorage.setItem('patitas_stories', JSON.stringify(successStories));
  }, [successStories]);

  // Notifications (RF-19, RF-23)
  const [notifications, setNotifications] = useState<AppNotification[]>([
    {
      id: 'notif-welcome',
      userId: 'user-adopter-demo',
      title: '¡Bienvenido a Patitas a Casa!',
      message: 'Explora animales en adopción, postúlate con un clic o reporta mascotas perdidas.',
      type: 'system',
      read: false,
      timestamp: 'Hoy, hace instantes'
    }
  ]);

  const addNotification = (
    title: string, 
    message: string, 
    type: AppNotification['type'], 
    linkTab?: string
  ) => {
    const newNotif: AppNotification = {
      id: `notif-${Date.now()}-${Math.random()}`,
      userId: currentUser.id,
      title,
      message,
      type,
      linkTab,
      read: false,
      timestamp: 'Ahora'
    };
    setNotifications(prev => [newNotif, ...prev]);
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const clearAllNotifications = () => {
    setNotifications([]);
  };

  const unreadNotificationCount = notifications.filter(n => !n.read).length;

  // Toggle Favorite (RF-24)
  const toggleFavorite = (petId: string) => {
    setFavorites(prev => {
      const exists = prev.includes(petId);
      const next = exists ? prev.filter(id => id !== petId) : [...prev, petId];
      if (!exists) {
        addNotification('Guardado en Favoritos', 'La mascota ha sido guardada en tu lista accesible sin conexión.', 'system', 'favoritos');
      }
      return next;
    });
  };

  const isFavorite = (petId: string) => favorites.includes(petId);

  // Pets Management
  const addPet = (newPetData: Omit<Pet, 'id' | 'reportsCount' | 'viewsCount' | 'createdAt' | 'updatedAt'>) => {
    // RF-5: Only verified shelter role can publish
    if (currentUser.role !== 'refugio' || !currentUser.isVerified) {
      alert('Solo las organizaciones con rol verificado de refugio pueden publicar animales en adopción.');
      return;
    }

    const newPet: Pet = {
      ...newPetData,
      id: `pet-${Date.now()}`,
      reportsCount: 0,
      viewsCount: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    setPets(prev => [newPet, ...prev]);
    addNotification('Mascota publicada', `${newPet.name} ya está disponible en el catálogo de adopciones.`, 'system', 'feed');
  };

  const updatePet = (id: string, updates: Partial<Pet>) => {
    setPets(prev => prev.map(pet => {
      if (pet.id === id) {
        return { ...pet, ...updates, updatedAt: new Date().toISOString() };
      }
      return pet;
    }));
  };

  const deletePet = (id: string) => {
    setPets(prev => prev.filter(p => p.id !== id));
  };

  const updatePetStatus = (id: string, status: Pet['status']) => {
    setPets(prev => prev.map(p => {
      if (p.id === id) {
        return { ...p, status, updatedAt: new Date().toISOString() };
      }
      return p;
    }));
  };

  const incrementPetView = (id: string) => {
    setPets(prev => prev.map(p => {
      if (p.id === id) {
        return { ...p, viewsCount: p.viewsCount + 1 };
      }
      return p;
    }));
  };

  // RF-25 & RF-26: Denuncia de publicaciones y Moderación automatizada (oculta si > 5)
  const reportPet = (id: string, reason: string): { success: boolean; message: string; autoHidden: boolean } => {
    let autoHidden = false;
    let newCount = 0;

    setPets(prev => prev.map(p => {
      if (p.id === id) {
        newCount = p.reportsCount + 1;
        if (newCount >= 5) {
          autoHidden = true;
        }
        return { ...p, reportsCount: newCount };
      }
      return p;
    }));

    if (autoHidden) {
      addNotification(
        'Publicación ocultada preventivamente',
        `Una publicación ha alcanzado 5 denuncias y ha sido retirada temporalmente por moderación automática.`,
        'system'
      );
      return {
        success: true,
        message: 'Denuncia registrada. La publicación alcanzó 5 reportes y ha sido ocultada preventivamente por el sistema.',
        autoHidden: true
      };
    }

    return {
      success: true,
      message: `Denuncia enviada correctamente (${reason}). El equipo revisará el caso.`,
      autoHidden: false
    };
  };

  // Applications (RF-16, RF-17, RF-18, RF-19)
  const submitApplication = (appData: Omit<AdoptionApplication, 'id' | 'createdAt' | 'updatedAt' | 'status'>) => {
    const newApp: AdoptionApplication = {
      ...appData,
      id: `app-${Date.now()}`,
      status: 'en_revision',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    setApplications(prev => [newApp, ...prev]);

    // Push notification to user (RF-19)
    addNotification(
      '¡Postulación enviada con éxito!',
      `Tu solicitud para adoptar a ${appData.petName} fue remitida al refugio. Recibirás avisos cuando cambie su estado.`,
      'application_status',
      'postulaciones'
    );
  };

  const updateApplicationStatus = (id: string, status: 'en_revision' | 'aceptada' | 'rechazada', notes?: string) => {
    setApplications(prev => prev.map(app => {
      if (app.id === id) {
        return {
          ...app,
          status,
          resolutionNotes: notes || app.resolutionNotes,
          updatedAt: new Date().toISOString()
        };
      }
      return app;
    }));

    // Trigger instant push alert (RF-19)
    const targetApp = applications.find(a => a.id === id);
    if (targetApp) {
      const statusLabel = status === 'aceptada' ? 'Aceptada 🎉' : status === 'rechazada' ? 'No seleccionada' : 'En revisión';
      addNotification(
        `Actualización de tu postulación por ${targetApp.petName}`,
        `El refugio ha cambiado el estado a: "${statusLabel}". ${notes ? `Mensaje del refugio: "${notes}"` : ''}`,
        'application_status',
        'postulaciones'
      );
    }
  };

  // Lost Pets & Geofencing (RF-22, RF-23)
  const reportLostPet = (data: Omit<LostPetReport, 'id' | 'createdAt' | 'resolved'>) => {
    const newReport: LostPetReport = {
      ...data,
      id: `lost-${Date.now()}`,
      resolved: false,
      createdAt: new Date().toISOString()
    };

    setLostPets(prev => [newReport, ...prev]);

    // RF-23: Geofencing alert for users within 5km radius
    const dist = calculateDistance(data.lastSeenLocation.lat, data.lastSeenLocation.lng);
    const isNearby = dist !== null && dist <= 5;

    addNotification(
      '🚨 ALERTA SOS: Mascota Perdida Publicada',
      isNearby 
        ? `¡Atención! Se busca a ${data.petName} a solo ${dist} km de tu ubicación. Ayúdanos a encontrarlo/a.`
        : `Se ha emitido alerta comunitaria para encontrar a ${data.petName} (${data.lastSeenLocation.address}).`,
      'lost_pet_geofence',
      'perdidos'
    );
  };

  const resolveLostPet = (id: string) => {
    setLostPets(prev => prev.map(item => item.id === id ? { ...item, resolved: true } : item));
    addNotification('Mascota reencontrada', '¡Gran noticia! La mascota fue reunida con su familia.', 'system', 'perdidos');
  };

  // Chat (RF-20, RF-21)
  const sendMessage = (channelId: string, text: string, imageURL?: string) => {
    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substring(7)}`,
      channelId,
      senderId: currentUser.id,
      senderName: currentUser.displayName,
      senderRole: currentUser.role,
      text,
      imageURL,
      timestamp: new Date().toISOString(),
      read: false
    };

    setMessages(prev => [...prev, newMsg]);

    // Update channel last message
    setChannels(prev => prev.map(ch => {
      if (ch.id === channelId) {
        return {
          ...ch,
          lastMessage: text || (imageURL ? '📷 [Fotografía enviada]' : ''),
          lastMessageTime: 'Ahora'
        };
      }
      return ch;
    }));
  };

  const startChatWithShelter = (pet: Pet): string => {
    const existing = channels.find(ch => ch.petId === pet.id && ch.adopterId === currentUser.id);
    if (existing) {
      setCurrentChannelId(existing.id);
      return existing.id;
    }

    const newChannelId = `chat-${pet.id}-${currentUser.id}`;
    const newChannel: ChatChannel = {
      id: newChannelId,
      petId: pet.id,
      petName: pet.name,
      petPhoto: pet.photos[0] || '',
      adopterId: currentUser.id,
      adopterName: currentUser.displayName,
      shelterId: pet.shelterId,
      shelterName: pet.shelterName,
      lastMessage: `Hola, me comunico por la adopción de ${pet.name}.`,
      lastMessageTime: 'Ahora',
      unreadCount: 0
    };

    setChannels(prev => [newChannel, ...prev]);

    // First intro message
    const introMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      channelId: newChannelId,
      senderId: currentUser.id,
      senderName: currentUser.displayName,
      senderRole: currentUser.role,
      text: `¡Hola ${pet.shelterName}! Me gustaría consultar sobre el proceso de adopción de ${pet.name}.`,
      timestamp: new Date().toISOString(),
      read: true
    };
    setMessages(prev => [...prev, introMsg]);
    setCurrentChannelId(newChannelId);
    return newChannelId;
  };

  // Success Stories (RF-28)
  const addSuccessStory = (story: Omit<SuccessStory, 'id' | 'likes' | 'date' | 'likedBy'>) => {
    const newStory: SuccessStory = {
      ...story,
      id: `story-${Date.now()}`,
      likes: 1,
      likedBy: [currentUser.id],
      date: 'Hoy'
    };
    setSuccessStories(prev => [newStory, ...prev]);
    addNotification('Historia publicada', `¡Gracias por compartir la historia de ${story.petName}!`, 'system', 'historias');
  };

  const toggleLikeStory = (id: string) => {
    setSuccessStories(prev => prev.map(story => {
      if (story.id === id) {
        const liked = story.likedBy?.includes(currentUser.id);
        const newLikedBy = liked 
          ? (story.likedBy || []).filter(u => u !== currentUser.id)
          : [...(story.likedBy || []), currentUser.id];
        return {
          ...story,
          likedBy: newLikedBy,
          likes: newLikedBy.length
        };
      }
      return story;
    }));
  };

  // Quick switch role / user
  const switchRole = (newRole: UserRole) => {
    if (newRole === 'refugio') {
      setCurrentUser(INITIAL_SHELTERS[0]);
      addNotification('Rol cambiado', 'Ahora operas como "Refugio Huellitas de Esperanza" (Verificado).', 'system');
    } else {
      setCurrentUser(DEFAULT_ADOPTER);
      addNotification('Rol cambiado', 'Ahora operas como "Ana Rodríguez" (Adoptante).', 'system');
    }
  };

  const switchPredefinedUser = (type: 'adopter' | 'shelter1' | 'shelter2') => {
    if (type === 'adopter') {
      setCurrentUser(DEFAULT_ADOPTER);
    } else if (type === 'shelter1') {
      setCurrentUser(INITIAL_SHELTERS[0]);
    } else if (type === 'shelter2') {
      setCurrentUser(INITIAL_SHELTERS[1]);
    }
  };

  // Firebase Auth helpers
  const loginWithEmail = async (email: string, pass: string): Promise<boolean> => {
    try {
      if (auth) {
        try {
          const userCred = await signInWithEmailAndPassword(auth, email, pass);
          if (userCred.user) {
            // Check if matches a known shelter
            const matchedShelter = INITIAL_SHELTERS.find(s => s.email.toLowerCase() === email.toLowerCase());
            if (matchedShelter) {
              setCurrentUser(matchedShelter);
            } else {
              setCurrentUser({
                id: userCred.user.uid,
                email: userCred.user.email || email,
                displayName: userCred.user.displayName || email.split('@')[0],
                role: 'adoptante',
                photoURL: userCred.user.photoURL || undefined,
                isVerified: false
              });
            }
            addNotification('Sesión iniciada', `Bienvenido/a ${email}`, 'system');
            return true;
          }
        } catch (fbErr: any) {
          console.warn('Firebase online auth failed, fallback to local session auth:', fbErr);
        }
      }

      // Local mock fallback for smooth testing
      const matchedShelter = INITIAL_SHELTERS.find(s => s.email.toLowerCase() === email.toLowerCase());
      if (matchedShelter) {
        setCurrentUser(matchedShelter);
      } else {
        setCurrentUser({
          id: `user-${Date.now()}`,
          email,
          displayName: email.split('@')[0],
          role: 'adoptante',
          isVerified: false
        });
      }
      addNotification('Sesión iniciada', `Bienvenido/a ${email}`, 'system');
      return true;
    } catch {
      return false;
    }
  };

  const registerWithEmail = async (email: string, pass: string, name: string, role: UserRole): Promise<boolean> => {
    try {
      if (auth) {
        try {
          await createUserWithEmailAndPassword(auth, email, pass);
        } catch (fbErr) {
          console.warn('Firebase registration notice:', fbErr);
        }
      }

      const newUser: UserProfile = {
        id: `user-${Date.now()}`,
        email,
        displayName: name,
        role,
        isVerified: role === 'refugio', // Auto-verify new demo shelter or prompt
        shelterData: role === 'refugio' ? {
          name,
          description: 'Organización dedicada al cuidado de animales.',
          address: 'Av. Libertador 1200, CABA',
          phone: '+54 9 11 0000-0000',
          lat: -34.5800,
          lng: -58.4200,
          customQuestions: INITIAL_SHELTERS[0].shelterData?.customQuestions || []
        } : undefined
      };

      setCurrentUser(newUser);
      addNotification('Cuenta creada', `Bienvenido/a a la comunidad Patitas a Casa, ${name}.`, 'system');
      return true;
    } catch {
      return false;
    }
  };

  const logout = () => {
    if (auth) {
      try {
        fbSignOut(auth);
      } catch {}
    }
    setCurrentUser(DEFAULT_ADOPTER);
    addNotification('Sesión cerrada', 'Has cerrado sesión correctamente.', 'system');
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        switchRole,
        switchPredefinedUser,
        pets,
        addPet,
        updatePet,
        deletePet,
        updatePetStatus,
        incrementPetView,
        reportPet,
        favorites,
        toggleFavorite,
        isFavorite,
        userLocation,
        requestGeolocation,
        calculateDistance,
        applications,
        submitApplication,
        updateApplicationStatus,
        shelterQuestions,
        updateShelterQuestions,
        lostPets,
        reportLostPet,
        resolveLostPet,
        channels,
        messages,
        currentChannelId,
        setCurrentChannelId,
        sendMessage,
        startChatWithShelter,
        successStories,
        addSuccessStory,
        toggleLikeStory,
        notifications,
        unreadNotificationCount,
        markNotificationAsRead,
        clearAllNotifications,
        addNotification,
        isOnline,
        authModalOpen,
        setAuthModalOpen,
        loginWithEmail,
        registerWithEmail,
        logout
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return ctx;
}
