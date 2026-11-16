export type UserRole = 'adoptante' | 'refugio';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  photoURL?: string;
  phone?: string;
  locationZone?: string;
  isVerified?: boolean; // RF-5: Solo refugios verificados pueden publicar
  shelterData?: {
    name: string;
    description: string;
    address: string;
    phone: string;
    website?: string;
    schedule?: string;
    lat: number;
    lng: number;
    customQuestions: AdoptionQuestion[];
  };
}

export interface MedicalRecord {
  id: string;
  title: string;
  date?: string;
  notes?: string;
  type: 'vacuna' | 'cirugia' | 'desparasitacion' | 'tratamiento' | 'otro';
}

export interface MedicalHistory {
  castrated: boolean;
  castrationDate?: string;
  dewormed: boolean;
  dewormingDate?: string;
  vaccines: { name: string; date: string }[];
  currentTreatments: string[];
  records: MedicalRecord[];
}

export interface Pet {
  id: string;
  name: string;
  species: 'perro' | 'gato' | 'conejo' | 'otro';
  breed: string;
  ageYears: number;
  ageMonths: number;
  size: 'pequeño' | 'mediano' | 'grande' | 'gigante';
  gender: 'macho' | 'hembra';
  temperament: string[];
  energyLevel: 'Bajo' | 'Medio' | 'Alto';
  compatibility: {
    children: boolean;
    dogs: boolean;
    cats: boolean;
    otherPets: boolean;
  };
  medicalHistory: MedicalHistory;
  photos: string[];
  status: 'en_adopcion' | 'en_proceso' | 'adoptado';
  isUrgent: boolean;
  shelterId: string;
  shelterName: string;
  location: {
    address: string;
    lat: number;
    lng: number;
  };
  description: string;
  reportsCount: number; // RF-25 & RF-26
  viewsCount: number; // RF-27
  createdAt: string;
  updatedAt: string;
}

export interface AdoptionQuestion {
  id: string;
  questionText: string;
  type: 'text' | 'boolean' | 'choice';
  options?: string[];
  required: boolean;
}

export interface AdoptionApplication {
  id: string;
  petId: string;
  petName: string;
  petPhoto: string;
  shelterId: string;
  adopterId: string;
  adopterName: string;
  adopterEmail: string;
  adopterPhone: string;
  adopterAddress?: string;
  answers: Record<string, string | boolean>;
  status: 'en_revision' | 'aceptada' | 'rechazada';
  resolutionNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LostPetReport {
  id: string;
  petName: string;
  species: 'perro' | 'gato' | 'otro';
  breed: string;
  description: string;
  distinctiveMarks: string;
  lastSeenLocation: {
    address: string;
    lat: number;
    lng: number;
  };
  lastSeenDate: string;
  contactPhone: string;
  reward?: string;
  photoURL: string;
  reporterId: string;
  reporterName: string;
  resolved: boolean;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  channelId: string;
  participants?: string[];
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  imageURL?: string; // RF-21
  timestamp: string;
  read: boolean;
}

export interface ChatChannel {
  id: string;
  petId: string;
  petName: string;
  petPhoto: string;
  adopterId: string;
  adopterName: string;
  shelterId: string;
  shelterName: string;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount?: number;
}

export interface SuccessStory {
  id: string;
  petName: string;
  adopterName: string;
  adopterId: string;
  beforePhotoURL: string;
  afterPhotoURL: string;
  story: string;
  likes: number;
  date: string;
  likedBy?: string[];
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'application_status' | 'lost_pet_geofence' | 'chat_message' | 'system';
  linkTab?: string;
  read: boolean;
  timestamp: string;
}
