import { Pet, AdoptionApplication } from '../types';

async function postGeminiJson<T>(endpoint: string, body: unknown): Promise<T> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  let payload: any = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new Error(payload?.error || `Error del servidor de IA (${response.status}).`);
  }

  return payload as T;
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
  const result = await postGeminiJson<{ story: string }>('/api/gemini/rescue-story', data);
  return result.story;
}

/**
 * 2. Asistente Conversacional y Asesor de Adopción (Gemini AI Studio)
 */
export async function getAiAdoptionAdvice(
  userQuery: string,
  petsContext: Pet[]
): Promise<string> {
  const result = await postGeminiJson<{ reply: string }>('/api/gemini/adoption-advice', {
    userQuery,
    petsContext,
  });
  return result.reply;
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
  const result = await postGeminiJson<{
    matches: { petId: string; matchScore: number; reason: string }[];
  }>('/api/gemini/matchmaking', {
    userProfile,
    availablePets,
  });
  return Array.isArray(result.matches) ? result.matches : [];
}

/**
 * 4. Analizador de Postulaciones para Refugios (Auditoría con IA)
 */
export async function evaluateApplicationWithAi(
  pet: Pet,
  application: AdoptionApplication
): Promise<{ score: number; verdict: string; observations: string[] }> {
  return postGeminiJson<{ score: number; verdict: string; observations: string[] }>(
    '/api/gemini/evaluate-application',
    { pet, application }
  );
}
