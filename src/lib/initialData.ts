import { Pet, UserProfile, LostPetReport, SuccessStory, ChatMessage, ChatChannel, AppNotification, AdoptionApplication } from '../types';

export const INITIAL_SHELTERS: UserProfile[] = [
  {
    id: 'shelter-1',
    email: 'contacto@huellitasdeesperanza.org',
    displayName: 'Refugio Huellitas de Esperanza',
    role: 'refugio',
    photoURL: 'https://images.unsplash.com/photo-1548767797-d8c844163c4c?auto=format&fit=crop&w=300&q=80',
    phone: '+54 9 11 4829-1200',
    locationZone: 'Palermo / Colegiales, CABA',
    isVerified: true, // RF-5
    shelterData: {
      name: 'Refugio Huellitas de Esperanza',
      description: 'Asociación civil sin fines de lucro dedicada al rescate, rehabilitación médica y adopción responsable de perros y gatos en situación de calle.',
      address: 'Av. Dorrego 1845, Palermo, CABA',
      phone: '+54 9 11 4829-1200',
      website: 'https://huellitasdeesperanza.org',
      schedule: 'Lunes a Sábado de 10:00 a 18:00 hs',
      lat: -34.5828,
      lng: -58.4411,
      customQuestions: [
        {
          id: 'q1',
          questionText: '¿Qué tipo de vivienda tienes (departamento, casa con patio cerrado, ph)?',
          type: 'text',
          required: true
        },
        {
          id: 'q2',
          questionText: '¿Todos los integrantes del hogar están de acuerdo con la adopción?',
          type: 'boolean',
          required: true
        },
        {
          id: 'q3',
          questionText: '¿Tienes o tuviste mascotas previamente? Cuéntanos tu experiencia.',
          type: 'text',
          required: false
        },
        {
          id: 'q4',
          questionText: '¿Cuántas horas al día permanecería el animal solo?',
          type: 'choice',
          options: ['Menos de 2 horas', 'Entre 3 y 6 horas', 'Más de 7 horas'],
          required: true
        },
        {
          id: 'q5',
          questionText: '¿Te comprometes a cubrir atención veterinaria anual y alimentación de calidad?',
          type: 'boolean',
          required: true
        }
      ]
    }
  },
  {
    id: 'shelter-2',
    email: 'adopciones@santuariosanroque.org',
    displayName: 'Santuario Canino San Roque',
    role: 'refugio',
    photoURL: 'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=300&q=80',
    phone: '+54 9 11 3912-8874',
    locationZone: 'Belgrano / Núñez, CABA',
    isVerified: true,
    shelterData: {
      name: 'Santuario Canino San Roque',
      description: 'Hogar de tránsito y rescate especializado en animales mayores y con necesidades médicas especiales.',
      address: 'Crisólogo Larralde 2340, Núñez, CABA',
      phone: '+54 9 11 3912-8874',
      website: 'https://santuariosanroque.org',
      schedule: 'Martes a Domingo de 11:00 a 17:00 hs',
      lat: -34.5492,
      lng: -58.4619,
      customQuestions: [
        {
          id: 'sq1',
          questionText: '¿Dispones de red de protección o cerramiento perimetral seguro?',
          type: 'boolean',
          required: true
        },
        {
          id: 'sq2',
          questionText: '¿Estarías dispuesto/a a continuar el plan de medicación o paseos tranquilos?',
          type: 'boolean',
          required: true
        }
      ]
    }
  }
];

export const INITIAL_PETS: Pet[] = [
  {
    id: 'pet-1',
    name: 'Milo',
    species: 'perro',
    breed: 'Mestizo de Golden',
    ageYears: 2,
    ageMonths: 3,
    size: 'mediano',
    gender: 'macho',
    temperament: ['Cariñoso', 'Juguetón', 'Sociable', 'Aprende rápido'],
    energyLevel: 'Medio',
    compatibility: {
      children: true,
      dogs: true,
      cats: false,
      otherPets: true
    },
    medicalHistory: {
      castrated: true,
      castrationDate: '2026-02-15',
      dewormed: true,
      dewormingDate: '2026-08-10',
      vaccines: [
        { name: 'Antirrábica Anual', date: '2026-03-01' },
        { name: 'Sextuple Canina', date: '2026-03-20' }
      ],
      currentTreatments: ['Ninguno - Excelente estado de salud'],
      records: [
        { id: 'm1', title: 'Chequeo general de ingreso', date: '2026-01-10', type: 'otro', notes: 'Rescatado con bajo peso, recuperado al 100%.' }
      ]
    },
    photos: [
      'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'en_adopcion',
    isUrgent: false,
    shelterId: 'shelter-1',
    shelterName: 'Refugio Huellitas de Esperanza',
    location: {
      address: 'Av. Dorrego 1845, Palermo, CABA',
      lat: -34.5828,
      lng: -58.4411
    },
    description: 'Milo fue rescatado de una obra en construcción. Es super compañero, sabe pasear con correa sin tirar y adora que le rasquen la panza.',
    reportsCount: 0,
    viewsCount: 142,
    createdAt: '2026-09-12T14:00:00Z',
    updatedAt: '2026-10-01T10:00:00Z'
  },
  {
    id: 'pet-2',
    name: 'Luna',
    species: 'gato',
    breed: 'Europeo Común / Carey',
    ageYears: 1,
    ageMonths: 0,
    size: 'pequeño',
    gender: 'hembra',
    temperament: ['Tranquila', 'Ronroneadora', 'Observadora', 'Amorosa'],
    energyLevel: 'Bajo',
    compatibility: {
      children: true,
      dogs: true,
      cats: true,
      otherPets: true
    },
    medicalHistory: {
      castrated: true,
      castrationDate: '2026-04-10',
      dewormed: true,
      dewormingDate: '2026-09-01',
      vaccines: [
        { name: 'Triple Felina', date: '2026-04-20' },
        { name: 'Antirrábica Felina', date: '2026-05-02' }
      ],
      currentTreatments: ['Negativa VIF/ViLeF'],
      records: []
    },
    photos: [
      'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'en_adopcion',
    isUrgent: false,
    shelterId: 'shelter-1',
    shelterName: 'Refugio Huellitas de Esperanza',
    location: {
      address: 'Av. Dorrego 1845, Palermo, CABA',
      lat: -34.5828,
      lng: -58.4411
    },
    description: 'Luna es una gatita dulce que busca un hogar con ventanas con red. Duerme siestas al sol y le encantan los mimos suaves.',
    reportsCount: 0,
    viewsCount: 98,
    createdAt: '2026-09-20T10:00:00Z',
    updatedAt: '2026-10-02T12:00:00Z'
  },
  {
    id: 'pet-3',
    name: 'Thor',
    species: 'perro',
    breed: 'Mestizo de Labrador',
    ageYears: 5,
    ageMonths: 6,
    size: 'grande',
    gender: 'macho',
    temperament: ['Noble', 'Protector', 'Leal', 'Tranquilo'],
    energyLevel: 'Medio',
    compatibility: {
      children: true,
      dogs: false,
      cats: false,
      otherPets: false
    },
    medicalHistory: {
      castrated: true,
      castrationDate: '2025-11-10',
      dewormed: true,
      dewormingDate: '2026-09-15',
      vaccines: [
        { name: 'Quíntuple canina', date: '2026-01-14' },
        { name: 'Antirrábica', date: '2026-01-14' }
      ],
      currentTreatments: ['Glucosamina preventiva para articulaciones'],
      records: [
        { id: 'm3', title: 'Tratamiento articular', date: '2026-05-10', type: 'tratamiento', notes: 'Evolución favorable' }
      ]
    },
    photos: [
      'https://images.unsplash.com/photo-1537151608828-ea2b11777ee8?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'en_adopcion',
    isUrgent: true, // Urgente
    shelterId: 'shelter-2',
    shelterName: 'Santuario Canino San Roque',
    location: {
      address: 'Crisólogo Larralde 2340, Núñez, CABA',
      lat: -34.5492,
      lng: -58.4619
    },
    description: '¡URGENTE! Su hogar de tránsito cierra este mes. Thor es un gigante bonachón que necesita una familia que le dé amor definitivo. Ideal casa con patio.',
    reportsCount: 0,
    viewsCount: 285,
    createdAt: '2026-09-28T09:00:00Z',
    updatedAt: '2026-10-04T18:00:00Z'
  },
  {
    id: 'pet-4',
    name: 'Oliver',
    species: 'gato',
    breed: 'Atigrado Naranja',
    ageYears: 0,
    ageMonths: 5,
    size: 'pequeño',
    gender: 'macho',
    temperament: ['Curioso', 'Hiperactivo', 'Cariñoso'],
    energyLevel: 'Alto',
    compatibility: {
      children: true,
      dogs: true,
      cats: true,
      otherPets: true
    },
    medicalHistory: {
      castrated: false,
      dewormed: true,
      dewormingDate: '2026-09-22',
      vaccines: [
        { name: 'Triple felina dosis 1 y 2', date: '2026-08-30' }
      ],
      currentTreatments: ['Compromiso de castración a los 6 meses firmado'],
      records: []
    },
    photos: [
      'https://images.unsplash.com/photo-1543852786-1cf6624b9987?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'en_proceso',
    isUrgent: false,
    shelterId: 'shelter-1',
    shelterName: 'Refugio Huellitas de Esperanza',
    location: {
      address: 'Av. Dorrego 1845, Palermo, CABA',
      lat: -34.5828,
      lng: -58.4411
    },
    description: 'Bebé de 5 meses rescatado con su camada de un baldío. Ronronea con solo mirarlo.',
    reportsCount: 0,
    viewsCount: 160,
    createdAt: '2026-09-15T11:00:00Z',
    updatedAt: '2026-10-03T15:00:00Z'
  },
  {
    id: 'pet-5',
    name: 'Pipa',
    species: 'perro',
    breed: 'Cruza Terrier',
    ageYears: 3,
    ageMonths: 0,
    size: 'pequeño',
    gender: 'hembra',
    temperament: ['Extremadamente dulce', 'Amigable', 'Tranquila'],
    energyLevel: 'Bajo',
    compatibility: {
      children: true,
      dogs: true,
      cats: true,
      otherPets: true
    },
    medicalHistory: {
      castrated: true,
      castrationDate: '2025-08-12',
      dewormed: true,
      vaccines: [{ name: 'Plan completo al día', date: '2026-02-10' }],
      currentTreatments: [],
      records: []
    },
    photos: [
      'https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'adoptado',
    isUrgent: false,
    shelterId: 'shelter-2',
    shelterName: 'Santuario Canino San Roque',
    location: {
      address: 'Crisólogo Larralde 2340, Núñez, CABA',
      lat: -34.5492,
      lng: -58.4619
    },
    description: 'Pipa encontró su hogar definitivo la semana pasada con una familia maravillosa.',
    reportsCount: 0,
    viewsCount: 310,
    createdAt: '2026-08-01T10:00:00Z',
    updatedAt: '2026-09-29T10:00:00Z'
  }
];

export const INITIAL_LOST_PETS: LostPetReport[] = [
  {
    id: 'lost-1',
    petName: 'Rocky',
    species: 'perro',
    breed: 'Beagle tricolor',
    description: 'Se asustó con fuegos artificiales y salió corriendo de Plaza Armenia.',
    distinctiveMarks: 'Collar rojo con chapita que dice Rocky. Mancha blanca en forma de flecha en el lomo.',
    lastSeenLocation: {
      address: 'Plaza Armenia, Malabia y Costa Rica, Palermo, CABA',
      lat: -34.5888,
      lng: -58.4252
    },
    lastSeenDate: 'Ayer a las 20:30 hs',
    contactPhone: '+54 9 11 5567-9012',
    reward: '$50.000 ARS',
    photoURL: 'https://images.unsplash.com/photo-1505628346881-b72b27e84530?auto=format&fit=crop&w=600&q=80',
    reporterId: 'user-adopter-demo',
    reporterName: 'Carlos M.',
    resolved: false,
    createdAt: '2026-10-04T21:00:00Z'
  },
  {
    id: 'lost-2',
    petName: 'Michi',
    species: 'gato',
    breed: 'Siamés',
    description: 'Se escapó por un balcón en un segundo piso.',
    distinctiveMarks: 'Ojos azules intensos, cola un poco mocha en la punta. Es asustadizo.',
    lastSeenLocation: {
      address: 'Juramento y Cabildo, Belgrano, CABA',
      lat: -34.5615,
      lng: -58.4566
    },
    lastSeenDate: 'Hace 2 días',
    contactPhone: '+54 9 11 6123-4567',
    photoURL: 'https://images.unsplash.com/photo-1513360309081-38f076278f1d?auto=format&fit=crop&w=600&q=80',
    reporterId: 'user-demo-2',
    reporterName: 'Lucía Fernández',
    resolved: false,
    createdAt: '2026-10-03T16:00:00Z'
  }
];

export const INITIAL_SUCCESS_STORIES: SuccessStory[] = [
  {
    id: 'story-1',
    petName: 'Boby (ex Manchas)',
    adopterName: 'Sofía & Juan',
    adopterId: 'user-adopter-demo',
    beforePhotoURL: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=600&q=80',
    afterPhotoURL: 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=600&q=80',
    story: 'Cuando adoptamos a Boby estaba muy temeroso y desnutrido. Hoy, 6 meses después, es el rey de la casa, adora las caminatas en el parque y duerme en los pies de nuestra cama. ¡Adoptar salva vidas!',
    likes: 47,
    date: '28 de Septiembre, 2026',
    likedBy: []
  },
  {
    id: 'story-2',
    petName: 'Cleo',
    adopterName: 'Martina Gomez',
    adopterId: 'user-demo-3',
    beforePhotoURL: 'https://images.unsplash.com/photo-1533738363-b7f9aef128ce?auto=format&fit=crop&w=600&q=80',
    afterPhotoURL: 'https://images.unsplash.com/photo-1574158622682-e40e69881006?auto=format&fit=crop&w=600&q=80',
    story: 'Cleo estuvo 8 meses en el refugio esperando. No entendíamos cómo nadie la elegía. Llegó a nuestro departamento y se adaptó desde el primer minuto. Es nuestra compañera de home office indiscutida.',
    likes: 62,
    date: '15 de Septiembre, 2026',
    likedBy: []
  }
];

export const INITIAL_APPLICATIONS: AdoptionApplication[] = [
  {
    id: 'app-1',
    petId: 'pet-1',
    petName: 'Milo',
    petPhoto: 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=800&q=80',
    shelterId: 'shelter-1',
    adopterId: 'user-adopter-demo',
    adopterName: 'Ana Rodríguez',
    adopterEmail: 'ana.rodriguez@gmail.com',
    adopterPhone: '+54 9 11 4400-3322',
    adopterAddress: 'Palermo Soho, CABA',
    answers: {
      q1: 'Departamento de 3 ambientes con balcón cerrado con red de seguridad.',
      q2: true,
      q3: 'Tuvimos un perro mestizo durante 14 años en mi familia.',
      q4: 'Entre 3 y 6 horas',
      q5: true
    },
    status: 'en_revision',
    createdAt: '2026-10-02T15:30:00Z',
    updatedAt: '2026-10-02T15:30:00Z'
  },
  {
    id: 'app-2',
    petId: 'pet-4',
    petName: 'Oliver',
    petPhoto: 'https://images.unsplash.com/photo-1543852786-1cf6624b9987?auto=format&fit=crop&w=800&q=80',
    shelterId: 'shelter-1',
    adopterId: 'user-adopter-demo',
    adopterName: 'Lucas Paz',
    adopterEmail: 'lucas.paz@gmail.com',
    adopterPhone: '+54 9 11 9988-7766',
    adopterAddress: 'Recoleta, CABA',
    answers: {
      q1: 'PH luminoso con patio techado.',
      q2: true,
      q3: 'Actualmente tengo un gato adulto castrado muy dócil.',
      q4: 'Menos de 2 horas',
      q5: true
    },
    status: 'aceptada',
    resolutionNotes: 'Postulación aprobada. Se coordinó visita previa para este sábado a las 11 hs.',
    createdAt: '2026-09-30T10:00:00Z',
    updatedAt: '2026-10-03T11:00:00Z'
  }
];

export const INITIAL_CHANNELS: ChatChannel[] = [
  {
    id: 'chat-milo-1',
    petId: 'pet-1',
    petName: 'Milo',
    petPhoto: 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=800&q=80',
    adopterId: 'user-adopter-demo',
    adopterName: 'Ana Rodríguez (Adoptante)',
    shelterId: 'shelter-1',
    shelterName: 'Refugio Huellitas de Esperanza',
    lastMessage: '¡Hola! Te comparto fotos del balcón enrejado para que vean las medidas de seguridad.',
    lastMessageTime: '10:15 hs',
    unreadCount: 0
  }
];

export const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-1',
    channelId: 'chat-milo-1',
    senderId: 'shelter-1',
    senderName: 'Refugio Huellitas de Esperanza',
    senderRole: 'refugio',
    text: '¡Hola Ana! Vimos tu postulación por Milo. ¿Podrías enviarnos una foto del balcón o patio para constatar la red?',
    timestamp: '2026-10-04T10:05:00Z',
    read: true
  },
  {
    id: 'msg-2',
    channelId: 'chat-milo-1',
    senderId: 'user-adopter-demo',
    senderName: 'Ana Rodríguez',
    senderRole: 'adoptante',
    text: '¡Hola! Sí, por supuesto. Aquí te mando una foto de la protección colocada el mes pasado.',
    imageURL: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=600&q=80', // RF-21
    timestamp: '2026-10-04T10:15:00Z',
    read: true
  }
];
