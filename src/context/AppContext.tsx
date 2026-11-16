import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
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
  auth,
  db,
  googleProvider,
  OperationType,
  handleFirestoreError,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  fbSignOut,
  onAuthStateChanged,
  updateProfile,
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  query,
  where,
  onSnapshot
} from '../lib/firebase';

export interface GeoLocation {
  lat: number;
  lng: number;
  city?: string;
  accuracy?: number;
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(stripUndefined) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        result[k] = stripUndefined(v);
      }
    }
    return result as T;
  }
  return value;
}

function readCachedArray<T>(key: string): T[] {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface AppContextType {
  currentUser: UserProfile | null;
  authLoading: boolean;
  updateUserProfile: (updates: Partial<UserProfile>) => Promise<void>;

  // Shelters (loaded from Firestore users where role === 'refugio')
  shelters: UserProfile[];

  // Pets
  pets: Pet[];
  addPet: (pet: Omit<Pet, 'id' | 'reportsCount' | 'viewsCount' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updatePet: (id: string, updates: Partial<Pet>) => Promise<void>;
  deletePet: (id: string) => Promise<void>;
  updatePetStatus: (id: string, status: Pet['status']) => Promise<void>;
  incrementPetView: (id: string) => Promise<void>;
  reportPet: (id: string, reason: string) => Promise<{ success: boolean; message: string; autoHidden: boolean }>;

  // Favorites
  favorites: string[];
  toggleFavorite: (petId: string) => Promise<void>;
  clearFavorites: () => Promise<void>;
  isFavorite: (petId: string) => boolean;

  // Geolocation & Distance
  userLocation: GeoLocation | null;
  geoStatus: 'idle' | 'loading' | 'active' | 'denied' | 'unsupported';
  geoError: string | null;
  requestGeolocation: () => void;
  setManualLocation: (loc: GeoLocation) => void;
  calculateDistance: (lat: number, lng: number) => number | null;

  // Adoption Applications
  applications: AdoptionApplication[];
  submitApplication: (appData: Omit<AdoptionApplication, 'id' | 'createdAt' | 'updatedAt' | 'status'>) => Promise<void>;
  updateApplicationStatus: (id: string, status: 'en_revision' | 'aceptada' | 'rechazada', notes?: string) => Promise<void>;

  // Shelter Questions
  shelterQuestions: AdoptionQuestion[];
  updateShelterQuestions: (questions: AdoptionQuestion[]) => Promise<void>;

  // Lost Pets
  lostPets: LostPetReport[];
  reportLostPet: (data: Omit<LostPetReport, 'id' | 'createdAt' | 'resolved'>) => Promise<void>;
  resolveLostPet: (id: string) => Promise<void>;

  // Chat
  channels: ChatChannel[];
  messages: ChatMessage[];
  currentChannelId: string | null;
  setCurrentChannelId: (id: string | null) => void;
  sendMessage: (channelId: string, text: string, imageURL?: string) => Promise<void>;
  startChatWithShelter: (pet: Pet) => Promise<string | null>;
  openChatForApplication: (app: AdoptionApplication) => Promise<string | null>;

  // Success Stories
  successStories: SuccessStory[];
  addSuccessStory: (story: Omit<SuccessStory, 'id' | 'likes' | 'date' | 'likedBy'>) => Promise<void>;
  toggleLikeStory: (id: string) => Promise<void>;

  // Notifications
  notifications: AppNotification[];
  unreadNotificationCount: number;
  markNotificationAsRead: (id: string) => void;
  clearAllNotifications: () => void;
  addNotification: (title: string, message: string, type: AppNotification['type'], linkTab?: string) => void;

  // Offline & Sync
  isOnline: boolean;

  // Auth Modal State
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  loginWithEmail: (email: string, pass: string) => Promise<{ ok: boolean; error?: string }>;
  loginWithGoogle: (role?: UserRole) => Promise<{ ok: boolean; error?: string }>;
  registerWithEmail: (email: string, pass: string, name: string, role: UserRole) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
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

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [shelters, setShelters] = useState<UserProfile[]>(() => readCachedArray<UserProfile>('patitas_shelters'));
  const [pets, setPets] = useState<Pet[]>(() => readCachedArray<Pet>('patitas_pets'));
  const [favorites, setFavorites] = useState<string[]>(() => readCachedArray<string>('patitas_favorites'));
  const [applications, setApplications] = useState<AdoptionApplication[]>(() => readCachedArray<AdoptionApplication>('patitas_apps'));
  const [lostPets, setLostPets] = useState<LostPetReport[]>(() => readCachedArray<LostPetReport>('patitas_lost_pets'));
  const [channels, setChannels] = useState<ChatChannel[]>(() => readCachedArray<ChatChannel>('patitas_channels'));
  const [messages, setMessages] = useState<ChatMessage[]>(() => readCachedArray<ChatMessage>('patitas_messages'));
  const [currentChannelId, setCurrentChannelId] = useState<string | null>(null);
  const [successStories, setSuccessStories] = useState<SuccessStory[]>(() => readCachedArray<SuccessStory>('patitas_stories'));
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const [userLocation, setUserLocation] = useState<GeoLocation | null>(() => {
    try {
      const saved = localStorage.getItem('patitas_user_loc');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [geoStatus, setGeoStatus] = useState<'idle' | 'loading' | 'active' | 'denied' | 'unsupported'>(() =>
    userLocation ? 'active' : 'idle'
  );
  const [geoError, setGeoError] = useState<string | null>(null);

  const addNotification = useCallback((
    title: string,
    message: string,
    type: AppNotification['type'],
    linkTab?: string
  ) => {
    const newNotif: AppNotification = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userId: currentUser?.id || 'guest',
      title,
      message,
      type,
      linkTab,
      read: false,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setNotifications(prev => [newNotif, ...prev]);
  }, [currentUser?.id]);

  // Listen to real Firebase Auth state
  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setCurrentUser(null);
        setAuthLoading(false);
        return;
      }

      try {
        if (db) {
          const userSnap = await getDoc(doc(db, 'users', fbUser.uid));
          if (userSnap.exists()) {
            const data = userSnap.data() as UserProfile & { favorites?: string[] };
            setCurrentUser(data);
            if (Array.isArray(data.favorites)) {
              setFavorites(data.favorites);
              localStorage.setItem('patitas_favorites', JSON.stringify(data.favorites));
            }
          } else {
            const fallbackProfile: UserProfile = {
              id: fbUser.uid,
              email: fbUser.email || '',
              displayName: fbUser.displayName || (fbUser.email ? fbUser.email.split('@')[0] : 'Usuario'),
              role: 'adoptante',
              photoURL: fbUser.photoURL || undefined,
              isVerified: true
            };
            await setDoc(doc(db, 'users', fbUser.uid), stripUndefined(fallbackProfile));
            setCurrentUser(fallbackProfile);
          }
        }
      } catch (err) {
        console.warn('Error loading user profile from Firestore:', err);
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Live Firestore subscriptions for public & shared collections
  useEffect(() => {
    if (!db) return;

    const unsubPets = onSnapshot(
      collection(db, 'pets'),
      (snap) => {
        const list = snap.docs.map(d => ({ ...(d.data() as Pet), id: d.id }));
        setPets(list);
        localStorage.setItem('patitas_pets', JSON.stringify(list));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'pets')
    );

    const unsubShelters = onSnapshot(
      query(collection(db, 'users'), where('role', '==', 'refugio')),
      (snap) => {
        const list = snap.docs.map(d => ({ ...(d.data() as UserProfile), id: d.id }));
        setShelters(list);
        localStorage.setItem('patitas_shelters', JSON.stringify(list));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'users')
    );

    const unsubLost = onSnapshot(
      collection(db, 'lostPets'),
      (snap) => {
        const list = snap.docs
          .map(d => ({ ...(d.data() as LostPetReport), id: d.id }))
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setLostPets(list);
        localStorage.setItem('patitas_lost_pets', JSON.stringify(list));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'lostPets')
    );

    const unsubStories = onSnapshot(
      collection(db, 'successStories'),
      (snap) => {
        const list = snap.docs.map(d => ({ ...(d.data() as SuccessStory), id: d.id }));
        setSuccessStories(list);
        localStorage.setItem('patitas_stories', JSON.stringify(list));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'successStories')
    );

    return () => {
      unsubPets();
      unsubShelters();
      unsubLost();
      unsubStories();
    };
  }, []);

  // Authenticated-scoped Firestore listeners (applications, channels, messages)
  useEffect(() => {
    if (!db || !currentUser) {
      setApplications([]);
      setChannels([]);
      setMessages([]);
      return;
    }

    const appsQuery = currentUser.role === 'refugio'
      ? query(collection(db, 'applications'), where('shelterId', '==', currentUser.id))
      : query(collection(db, 'applications'), where('adopterId', '==', currentUser.id));

    const unsubApps = onSnapshot(
      appsQuery,
      (snap) => {
        const list = snap.docs
          .map(d => ({ ...(d.data() as AdoptionApplication), id: d.id }))
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setApplications(list);
        localStorage.setItem('patitas_apps', JSON.stringify(list));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'applications')
    );

    const channelsField = currentUser.role === 'refugio' ? 'shelterId' : 'adopterId';
    const unsubChannels = onSnapshot(
      query(collection(db, 'channels'), where(channelsField, '==', currentUser.id)),
      (snap) => {
        const list = snap.docs.map(d => ({ ...(d.data() as ChatChannel), id: d.id }));
        setChannels(list);
        localStorage.setItem('patitas_channels', JSON.stringify(list));
        if (list.length > 0 && !currentChannelId) {
          setCurrentChannelId(list[0].id);
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'channels')
    );

    const unsubMessages = onSnapshot(
      query(collection(db, 'messages'), where('participants', 'array-contains', currentUser.id)),
      (snap) => {
        const list = snap.docs
          .map(d => ({ ...(d.data() as ChatMessage), id: d.id }))
          .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
        setMessages(list);
        localStorage.setItem('patitas_messages', JSON.stringify(list));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'messages')
    );

    return () => {
      unsubApps();
      unsubChannels();
      unsubMessages();
    };
  }, [currentUser?.id, currentUser?.role]);

  const setManualLocation = useCallback((loc: GeoLocation) => {
    setUserLocation(loc);
    setGeoStatus('active');
    setGeoError(null);
    localStorage.setItem('patitas_user_loc', JSON.stringify(loc));
  }, []);

  // Geolocation (browser GPS with clear feedback and manual fallback support)
  const requestGeolocation = () => {
    if (!('geolocation' in navigator)) {
      setGeoStatus('unsupported');
      setGeoError('Tu navegador no soporta GPS automático. Podés buscar tu ciudad o hacer clic en el mapa.');
      addNotification('Geolocalización no soportada', 'Tu navegador no permite obtener la ubicación GPS.', 'system');
      return;
    }

    setGeoStatus('loading');
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc: GeoLocation = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          city: 'Ubicación GPS activa'
        };
        setUserLocation(loc);
        setGeoStatus('active');
        setGeoError(null);
        localStorage.setItem('patitas_user_loc', JSON.stringify(loc));
        addNotification(
          'Geolocalización activa',
          `Coordenadas obtenidas (${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}). Distancias y alertas de 5 km habilitadas.`,
          'system'
        );
      },
      (err) => {
        console.warn('Geolocation denied or unavailable:', err);
        setGeoStatus('denied');
        const message =
          err.code === 1
            ? 'Permiso de GPS denegado o bloqueado. Buscá tu barrio/ciudad en el mapa o hacé clic para fijar tu ubicación.'
            : 'No pudimos obtener tu señal GPS. Buscá tu ciudad en el buscador del mapa.';
        setGeoError(message);
        addNotification(
          'Ubicación GPS no disponible',
          message,
          'system'
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  useEffect(() => {
    if ('geolocation' in navigator && !userLocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const loc: GeoLocation = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            city: 'Ubicación GPS activa'
          };
          setUserLocation(loc);
          localStorage.setItem('patitas_user_loc', JSON.stringify(loc));
        },
        () => {
          // Wait for explicit user action if permission isn't already granted
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    }
  }, []);

  const calculateDistance = (lat: number, lng: number): number | null => {
    if (!userLocation || (!lat && !lng)) return null;
    const toRad = (x: number) => (x * Math.PI) / 180;
    const R = 6371;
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

  const updateUserProfile = async (updates: Partial<UserProfile>) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    const updated = stripUndefined({ ...currentUser, ...updates });
    setCurrentUser(updated);
    if (db) {
      await setDoc(doc(db, 'users', currentUser.id), updated, { merge: true });
    }
  };

  const shelterQuestions: AdoptionQuestion[] = currentUser?.shelterData?.customQuestions || [];

  const updateShelterQuestions = async (questions: AdoptionQuestion[]) => {
    if (!currentUser || currentUser.role !== 'refugio') return;
    const updatedShelterData = {
      ...(currentUser.shelterData || {
        name: currentUser.displayName,
        description: '',
        address: currentUser.locationZone || '',
        phone: currentUser.phone || '',
        lat: userLocation?.lat || 0,
        lng: userLocation?.lng || 0,
        customQuestions: []
      }),
      customQuestions: questions
    };
    await updateUserProfile({ shelterData: updatedShelterData });
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const clearAllNotifications = () => {
    setNotifications([]);
  };

  const unreadNotificationCount = notifications.filter(n => !n.read).length;

  const toggleFavorite = async (petId: string) => {
    const exists = favorites.includes(petId);
    const next = exists ? favorites.filter(id => id !== petId) : [...favorites, petId];
    setFavorites(next);
    localStorage.setItem('patitas_favorites', JSON.stringify(next));

    if (!exists) {
      addNotification('Guardado en Favoritos', 'La mascota se guardó en tu lista local accesible sin conexión.', 'system', 'favoritos');
    }

    if (db && currentUser) {
      try {
        await updateDoc(doc(db, 'users', currentUser.id), { favorites: next });
      } catch (err) {
        console.warn('Could not sync favorites to Firestore:', err);
      }
    }
  };

  const clearFavorites = async () => {
    setFavorites([]);
    localStorage.setItem('patitas_favorites', JSON.stringify([]));
    if (db && currentUser) {
      try {
        await updateDoc(doc(db, 'users', currentUser.id), { favorites: [] });
      } catch (err) {
        console.warn('Could not clear favorites in Firestore:', err);
      }
    }
  };

  const isFavorite = (petId: string) => favorites.includes(petId);

  const addPet = async (newPetData: Omit<Pet, 'id' | 'reportsCount' | 'viewsCount' | 'createdAt' | 'updatedAt'>) => {
    if (!currentUser || currentUser.role !== 'refugio' || !currentUser.isVerified) {
      addNotification('Acceso restringido', 'Solo cuentas verificadas de refugio pueden publicar animales.', 'system');
      if (!currentUser) setAuthModalOpen(true);
      return;
    }

    const id = `pet-${Date.now()}`;
    const now = new Date().toISOString();
    const newPet: Pet = stripUndefined({
      ...newPetData,
      id,
      reportsCount: 0,
      viewsCount: 0,
      createdAt: now,
      updatedAt: now
    });

    setPets(prev => [newPet, ...prev]);
    if (db) {
      await setDoc(doc(db, 'pets', id), newPet);
    }
    addNotification('Mascota publicada', `${newPet.name} ya está disponible en el catálogo.`, 'system', 'feed');
  };

  const updatePet = async (id: string, updates: Partial<Pet>) => {
    const now = new Date().toISOString();
    const cleanUpdates = stripUndefined({ ...updates, updatedAt: now });
    setPets(prev => prev.map(pet => (pet.id === id ? { ...pet, ...cleanUpdates } : pet)));
    if (db) {
      await updateDoc(doc(db, 'pets', id), cleanUpdates);
    }
  };

  const deletePet = async (id: string) => {
    setPets(prev => prev.filter(p => p.id !== id));
    if (db) {
      await deleteDoc(doc(db, 'pets', id));
    }
  };

  const updatePetStatus = async (id: string, status: Pet['status']) => {
    await updatePet(id, { status });
  };

  const incrementPetView = async (id: string) => {
    const target = pets.find(p => p.id === id);
    if (!target) return;
    const nextViews = (target.viewsCount || 0) + 1;
    setPets(prev => prev.map(p => (p.id === id ? { ...p, viewsCount: nextViews } : p)));
    if (db && currentUser) {
      try {
        await updateDoc(doc(db, 'pets', id), { viewsCount: nextViews });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `pets/${id}`);
      }
    }
  };

  const reportPet = async (id: string, reason: string): Promise<{ success: boolean; message: string; autoHidden: boolean }> => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return {
        success: false,
        message: 'Debes iniciar sesión para reportar una publicación.',
        autoHidden: false
      };
    }

    const target = pets.find(p => p.id === id);
    const newCount = (target?.reportsCount || 0) + 1;
    const autoHidden = newCount >= 5;

    setPets(prev => prev.map(p => (p.id === id ? { ...p, reportsCount: newCount } : p)));
    if (db) {
      try {
        await updateDoc(doc(db, 'pets', id), { reportsCount: newCount });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `pets/${id}`);
      }
    }

    if (autoHidden) {
      addNotification(
        'Publicación ocultada preventivamente',
        'Una publicación alcanzó 5 denuncias y ha sido retirada por moderación automática.',
        'system'
      );
      return {
        success: true,
        message: 'Denuncia registrada. La publicación alcanzó 5 reportes y fue ocultada preventivamente.',
        autoHidden: true
      };
    }

    return {
      success: true,
      message: `Denuncia registrada (${reason}). El equipo revisará el caso.`,
      autoHidden: false
    };
  };

  const submitApplication = async (appData: Omit<AdoptionApplication, 'id' | 'createdAt' | 'updatedAt' | 'status'>) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }

    const id = `app-${Date.now()}`;
    const now = new Date().toISOString();
    const newApp: AdoptionApplication = stripUndefined({
      ...appData,
      id,
      status: 'en_revision',
      createdAt: now,
      updatedAt: now
    });

    setApplications(prev => [newApp, ...prev]);
    if (db) {
      await setDoc(doc(db, 'applications', id), newApp);
    }

    addNotification(
      '¡Postulación enviada con éxito!',
      `Tu solicitud para adoptar a ${appData.petName} fue remitida al refugio.`,
      'application_status',
      'postulaciones'
    );
  };

  const updateApplicationStatus = async (id: string, status: 'en_revision' | 'aceptada' | 'rechazada', notes?: string) => {
    const now = new Date().toISOString();
    const updates = stripUndefined({
      status,
      resolutionNotes: notes,
      updatedAt: now
    });

    setApplications(prev => prev.map(app => (app.id === id ? { ...app, ...updates } : app)));
    if (db) {
      await updateDoc(doc(db, 'applications', id), updates);
    }

    const targetApp = applications.find(a => a.id === id);
    if (targetApp) {
      const statusLabel = status === 'aceptada' ? 'Aceptada' : status === 'rechazada' ? 'No seleccionada' : 'En revisión';
      addNotification(
        `Actualización de postulación por ${targetApp.petName}`,
        `Estado actualizado a: "${statusLabel}".`,
        'application_status',
        'postulaciones'
      );
    }
  };

  const reportLostPet = async (data: Omit<LostPetReport, 'id' | 'createdAt' | 'resolved'>) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }

    const id = `lost-${Date.now()}`;
    const newReport: LostPetReport = stripUndefined({
      ...data,
      id,
      resolved: false,
      createdAt: new Date().toISOString()
    });

    setLostPets(prev => [newReport, ...prev]);
    if (db) {
      await setDoc(doc(db, 'lostPets', id), newReport);
    }

    const dist = calculateDistance(data.lastSeenLocation.lat, data.lastSeenLocation.lng);
    const isNearby = dist !== null && dist <= 5;

    addNotification(
      'Alerta SOS: Mascota Perdida Publicada',
      isNearby
        ? `Se busca a ${data.petName} a ${dist} km de tu ubicación.`
        : `Se publicó alerta comunitaria para encontrar a ${data.petName} (${data.lastSeenLocation.address}).`,
      'lost_pet_geofence',
      'perdidos'
    );
  };

  const resolveLostPet = async (id: string) => {
    setLostPets(prev => prev.map(item => (item.id === id ? { ...item, resolved: true } : item)));
    if (db) {
      await updateDoc(doc(db, 'lostPets', id), { resolved: true });
    }
    addNotification('Mascota reencontrada', 'La mascota fue marcada como reunida con su familia.', 'system', 'perdidos');
  };

  const sendMessage = async (channelId: string, text: string, imageURL?: string) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }

    const targetChannel = channels.find(ch => ch.id === channelId);
    const participants = targetChannel
      ? [targetChannel.adopterId, targetChannel.shelterId]
      : [currentUser.id];

    const msgId = `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();
    const newMsg: ChatMessage = stripUndefined({
      id: msgId,
      channelId,
      participants,
      senderId: currentUser.id,
      senderName: currentUser.displayName,
      senderRole: currentUser.role,
      text,
      imageURL,
      timestamp: now,
      read: false
    });

    const lastMessagePreview = text || (imageURL ? '[Fotografía enviada]' : '');
    const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setMessages(prev => [...prev, newMsg]);
    setChannels(prev => prev.map(ch => (
      ch.id === channelId ? { ...ch, lastMessage: lastMessagePreview, lastMessageTime: timeLabel } : ch
    )));

    if (db) {
      try {
        await setDoc(doc(db, 'messages', msgId), newMsg);
        await updateDoc(doc(db, 'channels', channelId), {
          lastMessage: lastMessagePreview,
          lastMessageTime: timeLabel
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `messages/${msgId}`);
      }
    }
  };

  const startChatWithShelter = async (pet: Pet): Promise<string | null> => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return null;
    }

    const existing = channels.find(ch => ch.petId === pet.id && ch.adopterId === currentUser.id);
    if (existing) {
      setCurrentChannelId(existing.id);
      return existing.id;
    }

    const newChannelId = `chat-${pet.id}-${currentUser.id}`;
    const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const introText = `Hola ${pet.shelterName}, me gustaría consultar sobre el proceso de adopción de ${pet.name}.`;

    const newChannel: ChatChannel = {
      id: newChannelId,
      petId: pet.id,
      petName: pet.name,
      petPhoto: pet.photos[0] || '',
      adopterId: currentUser.id,
      adopterName: currentUser.displayName,
      shelterId: pet.shelterId,
      shelterName: pet.shelterName,
      lastMessage: introText,
      lastMessageTime: timeLabel,
      unreadCount: 0
    };

    const msgId = `msg-${Date.now()}`;
    const introMsg: ChatMessage = {
      id: msgId,
      channelId: newChannelId,
      participants: [currentUser.id, pet.shelterId],
      senderId: currentUser.id,
      senderName: currentUser.displayName,
      senderRole: currentUser.role,
      text: introText,
      timestamp: new Date().toISOString(),
      read: true
    };

    setChannels(prev => [newChannel, ...prev]);
    setMessages(prev => [...prev, introMsg]);
    setCurrentChannelId(newChannelId);

    if (db) {
      try {
        await setDoc(doc(db, 'channels', newChannelId), stripUndefined(newChannel));
        await setDoc(doc(db, 'messages', msgId), stripUndefined(introMsg));
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `channels/${newChannelId}`);
      }
    }

    return newChannelId;
  };

  const openChatForApplication = async (app: AdoptionApplication): Promise<string | null> => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return null;
    }

    const existing = channels.find(
      ch => ch.petId === app.petId && ch.adopterId === app.adopterId && ch.shelterId === app.shelterId
    );
    if (existing) {
      setCurrentChannelId(existing.id);
      return existing.id;
    }

    const newChannelId = `chat-${app.petId}-${app.adopterId}`;
    const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const introText = `Hola ${app.adopterName}, nos comunicamos desde el refugio por tu postulación para adoptar a ${app.petName}.`;

    const newChannel: ChatChannel = {
      id: newChannelId,
      petId: app.petId,
      petName: app.petName,
      petPhoto: app.petPhoto || '',
      adopterId: app.adopterId,
      adopterName: app.adopterName,
      shelterId: app.shelterId,
      shelterName: currentUser.shelterData?.name || currentUser.displayName,
      lastMessage: introText,
      lastMessageTime: timeLabel,
      unreadCount: 0
    };

    const msgId = `msg-${Date.now()}`;
    const introMsg: ChatMessage = {
      id: msgId,
      channelId: newChannelId,
      participants: [app.adopterId, app.shelterId],
      senderId: currentUser.id,
      senderName: currentUser.displayName,
      senderRole: currentUser.role,
      text: introText,
      timestamp: new Date().toISOString(),
      read: true
    };

    setChannels(prev => [newChannel, ...prev]);
    setMessages(prev => [...prev, introMsg]);
    setCurrentChannelId(newChannelId);

    if (db) {
      try {
        await setDoc(doc(db, 'channels', newChannelId), stripUndefined(newChannel));
        await setDoc(doc(db, 'messages', msgId), stripUndefined(introMsg));
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `channels/${newChannelId}`);
      }
    }

    return newChannelId;
  };

  const addSuccessStory = async (story: Omit<SuccessStory, 'id' | 'likes' | 'date' | 'likedBy'>) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }

    const id = `story-${Date.now()}`;
    const newStory: SuccessStory = stripUndefined({
      ...story,
      id,
      likes: 1,
      likedBy: [currentUser.id],
      date: new Date().toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })
    });

    setSuccessStories(prev => [newStory, ...prev]);
    if (db) {
      await setDoc(doc(db, 'successStories', id), newStory);
    }
    addNotification('Historia publicada', `Gracias por compartir la historia de ${story.petName}.`, 'system', 'historias');
  };

  const toggleLikeStory = async (id: string) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }

    const target = successStories.find(s => s.id === id);
    if (!target) return;

    const liked = target.likedBy?.includes(currentUser.id);
    const newLikedBy = liked
      ? (target.likedBy || []).filter(u => u !== currentUser.id)
      : [...(target.likedBy || []), currentUser.id];

    setSuccessStories(prev => prev.map(story => (
      story.id === id ? { ...story, likedBy: newLikedBy, likes: newLikedBy.length } : story
    )));

    if (db) {
      await updateDoc(doc(db, 'successStories', id), {
        likedBy: newLikedBy,
        likes: newLikedBy.length
      });
    }
  };

  // Real Firebase Authentication methods (no hardcoded demo accounts or fallbacks)
  const loginWithEmail = async (email: string, pass: string): Promise<{ ok: boolean; error?: string }> => {
    if (!auth) {
      return { ok: false, error: 'Servicio de autenticación no inicializado.' };
    }
    try {
      await signInWithEmailAndPassword(auth, email, pass);
      addNotification('Sesión iniciada', `Bienvenido/a ${email}`, 'system');
      return { ok: true };
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        return { ok: false, error: 'Correo electrónico o contraseña incorrectos.' };
      }
      if (code === 'auth/too-many-requests') {
        return { ok: false, error: 'Demasiados intentos fallidos. Intenta más tarde.' };
      }
      return { ok: false, error: err?.message || 'Error al iniciar sesión con Firebase.' };
    }
  };

  const loginWithGoogle = async (preferredRole: UserRole = 'adoptante'): Promise<{ ok: boolean; error?: string }> => {
    if (!auth) {
      return { ok: false, error: 'Servicio de autenticación no inicializado.' };
    }
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const fbUser = result.user;
      if (db) {
        const userRef = doc(db, 'users', fbUser.uid);
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const newProfile: UserProfile = stripUndefined({
            id: fbUser.uid,
            email: fbUser.email || '',
            displayName: fbUser.displayName || 'Usuario',
            role: preferredRole,
            photoURL: fbUser.photoURL || undefined,
            isVerified: true,
            shelterData: preferredRole === 'refugio' ? {
              name: fbUser.displayName || 'Refugio',
              description: '',
              address: '',
              phone: '',
              lat: userLocation?.lat || 0,
              lng: userLocation?.lng || 0,
              customQuestions: []
            } : undefined
          });
          await setDoc(userRef, newProfile);
          setCurrentUser(newProfile);
        }
      }
      addNotification('Sesión iniciada con Google', `Bienvenido/a ${fbUser.displayName || fbUser.email}`, 'system');
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'No se pudo completar el inicio de sesión con Google.' };
    }
  };

  const registerWithEmail = async (
    email: string,
    pass: string,
    name: string,
    role: UserRole
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!auth) {
      return { ok: false, error: 'Servicio de autenticación no inicializado.' };
    }
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      await updateProfile(cred.user, { displayName: name });

      const newUser: UserProfile = stripUndefined({
        id: cred.user.uid,
        email,
        displayName: name,
        role,
        isVerified: true,
        shelterData: role === 'refugio' ? {
          name,
          description: '',
          address: '',
          phone: '',
          lat: userLocation?.lat || 0,
          lng: userLocation?.lng || 0,
          customQuestions: []
        } : undefined
      });

      if (db) {
        await setDoc(doc(db, 'users', cred.user.uid), newUser);
      }
      setCurrentUser(newUser);
      addNotification('Cuenta creada', `Bienvenido/a a Patitas a Casa, ${name}.`, 'system');
      return { ok: true };
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/email-already-in-use') {
        return { ok: false, error: 'Ya existe una cuenta registrada con este correo electrónico.' };
      }
      if (code === 'auth/weak-password') {
        return { ok: false, error: 'La contraseña debe tener al menos 6 caracteres.' };
      }
      return { ok: false, error: err?.message || 'Error al registrar la cuenta.' };
    }
  };

  const logout = async () => {
    if (auth) {
      try {
        await fbSignOut(auth);
      } catch (err) {
        console.warn('Error signing out:', err);
      }
    }
    setCurrentUser(null);
    addNotification('Sesión cerrada', 'Has cerrado sesión correctamente.', 'system');
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        authLoading,
        updateUserProfile,
        shelters,
        pets,
        addPet,
        updatePet,
        deletePet,
        updatePetStatus,
        incrementPetView,
        reportPet,
        favorites,
        toggleFavorite,
        clearFavorites,
        isFavorite,
        userLocation,
        geoStatus,
        geoError,
        requestGeolocation,
        setManualLocation,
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
        openChatForApplication,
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
        loginWithGoogle,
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
