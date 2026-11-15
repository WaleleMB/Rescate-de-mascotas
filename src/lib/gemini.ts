import { GoogleGenAI } from '@google/genai';
import { Pet, AdoptionApplication } from '../types';

const apiKey = process.env.GEMINI_API_KEY || (typeof window !== 'undefined' && (window as any).GEMINI_API_KEY) || '';

let ai: GoogleGenAI | null = null;
try {
  if (apiKey) {
    ai = new GoogleGenAI({ apiKey });
  } else {
    ai = new GoogleGenAI({});
  }
} catch (e) {
  console.warn('Gemini SDK initialization note:', e);
}

/**
 * 1. Generador de Historia Emocional para Refugios (Copywriting con IA)
 */
export async function generateRescueStory(data: {
  name: string;
  species: string;
  breed: string;
  age: string;
  rescueContext?: string;
  personality: string[];
}): Promise<string> {
  const prompt = `Eres un redactor profesional voluntario en un refugio de animales en Latinoamérica.
Escribe una historia de rescate y adopción empática y clara (de 2 a 3 párrafos cortos) para la ficha de adopción de la siguiente mascota:
- Nombre: ${data.name}
- Especie: ${data.species}
- Raza / tipo: ${data.breed}
- Edad: ${data.age}
- Rasgos de personalidad: ${data.personality.length > 0 ? data.personality.join(', ') : 'A definir por el refugio'}
${data.rescueContext ? `- Contexto del rescate: ${data.rescueContext}` : ''}

El tono debe ser esperanzador, cercano y responsable, destacando la importancia de la adopción consciente.`;

  if (!ai) {
    throw new Error('El servicio de Gemini AI no está configurado en este entorno.');
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3.8-flash',
    contents: prompt,
  });

  if (!response.text) {
    throw new Error('No se recibió respuesta del modelo de IA.');
  }

  return response.text.trim();
}

/**
 * 2. Asistente Conversacional y Asesor de Adopción (Gemini AI Studio)
 */
export async function getAiAdoptionAdvice(
  userQuery: string,
  petsContext: Pet[]
): Promise<string> {
  const available = petsContext.filter(p => p.status === 'en_adopcion' && p.reportsCount < 5);
  const simplifiedCatalog = available.length > 0
    ? available.map(p =>
        `- ${p.name} (${p.species}, ${p.breed}, ${p.ageYears} años, tamaño ${p.size}, apto niños: ${p.compatibility.children ? 'Sí' : 'No'}, apto perros: ${p.compatibility.dogs ? 'Sí' : 'No'}, apto gatos: ${p.compatibility.cats ? 'Sí' : 'No'}, Refugio: ${p.shelterName})`
      ).join('\n')
    : 'Actualmente no hay mascotas publicadas en el catálogo.';

  const systemInstruction = `Eres "PatitasBot", el asistente de adopción responsable y bienestar animal de Patitas a Casa.
Tu misión es aconsejar con empatía y rigor a los futuros adoptantes sobre:
1. Qué mascota del catálogo actual se ajusta mejor a su hogar y rutina (solo recomienda mascotas listadas abajo; si el catálogo está vacío, indícalo claramente y orienta sobre requisitos generales).
2. Consejos para los primeros días de adaptación en casa.
3. Requisitos para adopciones responsables.

Catálogo de mascotas actualmente disponibles:
${simplifiedCatalog}

Sé cálido, claro y conciso (máximo 2 párrafos).`;

  if (!ai) {
    throw new Error('El asistente Gemini AI no está configurado en este entorno.');
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3.8-flash',
    contents: `${systemInstruction}\n\nPregunta del adoptante: "${userQuery}"`,
  });

  if (!response.text) {
    throw new Error('No se recibió respuesta del asistente.');
  }

  return response.text.trim();
}

/**
 * 3. Matchmaker Inteligente: Evalúa perfil de vida y sugiere mascotas del catálogo real
 */
export async function getAiMatchmaking(
  userProfile: {
    homeType: string;
    hasYard: boolean;
    hoursAlone: string;
    hasChildren: boolean;
    hasOtherPets: boolean;
    activityLevel: string;
  },
  availablePets: Pet[]
): Promise<{
  petId: string;
  matchScore: number;
  reason: string;
}[]> {
  const adoptable = availablePets.filter(p => p.status === 'en_adopcion' && p.reportsCount < 5);
  if (adoptable.length === 0) {
    return [];
  }

  const petsSummary = adoptable.map(p => ({
    id: p.id,
    name: p.name,
    species: p.species,
    size: p.size,
    energy: p.energyLevel,
    children: p.compatibility.children,
    dogs: p.compatibility.dogs,
    cats: p.compatibility.cats,
    temperament: p.temperament.join(', ')
  }));

  const prompt = `Analiza el siguiente perfil de adoptante y recomienda hasta 3 animales compatibles del catálogo proporcionado.

Perfil adoptante:
- Tipo vivienda: ${userProfile.homeType} (Patio/Parque: ${userProfile.hasYard ? 'Sí' : 'No'})
- Horas que pasa solo: ${userProfile.hoursAlone}
- Convivencia con niños: ${userProfile.hasChildren ? 'Sí' : 'No'}
- Otras mascotas en el hogar: ${userProfile.hasOtherPets ? 'Sí' : 'No'}
- Nivel de actividad diaria: ${userProfile.activityLevel}

Catálogo real:
${JSON.stringify(petsSummary)}

Responde estrictamente en formato JSON válido como un arreglo de objetos con "petId", "matchScore" (1-100) y "reason".`;

  if (!ai) {
    throw new Error('El servicio Gemini AI no está disponible.');
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3.8-flash',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
    }
  });

  if (!response.text) {
    throw new Error('Respuesta vacía de Gemini AI.');
  }

  const parsed = JSON.parse(response.text);
  return Array.isArray(parsed) ? parsed : [];
}

/**
 * 4. Analizador de Postulaciones para Refugios (Auditoría con IA)
 */
export async function evaluateApplicationWithAi(
  pet: Pet,
  application: AdoptionApplication
): Promise<{ score: number; verdict: string; observations: string[] }> {
  const prompt = `Actúa como especialista en bienestar animal y adopciones de refugio.
Evalúa esta postulación para la mascota:
- Mascota: ${pet.name} (${pet.species}, tamaño ${pet.size}, energía ${pet.energyLevel})
- Compatibilidad: Apto niños: ${pet.compatibility.children}, perros: ${pet.compatibility.dogs}, gatos: ${pet.compatibility.cats}

Respuestas del adoptante (${application.adopterName}):
${JSON.stringify(application.answers, null, 2)}

Devuelve un JSON válido con:
{
  "score": número de 1 a 100,
  "verdict": "Favorable" | "Requiere Entrevista Previa" | "No Recomendado",
  "observations": ["observación 1", "observación 2", "observación 3"]
}`;

  if (!ai) {
    throw new Error('El servicio Gemini AI no está configurado.');
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3.8-flash',
    contents: prompt,
    config: { responseMimeType: 'application/json' }
  });

  if (!response.text) {
    throw new Error('No se recibió evaluación de Gemini AI.');
  }

  return JSON.parse(response.text);
}
