import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('La clave de Gemini AI no está configurada en el servidor.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getErrorStatusAndMessage(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
    return { status: 403, message: 'Clave de API de Gemini inválida o sin permisos. Verifica Settings > Secrets.' };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
    return { status: 429, message: 'Límite de cuota de Gemini AI alcanzado. Intenta nuevamente más tarde.' };
  }
  if (rawMessage.includes('NOT_FOUND') || rawMessage.includes('404')) {
    return { status: 404, message: 'Modelo de Gemini AI no encontrado.' };
  }
  return { status: 500, message: rawMessage || 'Error al procesar la solicitud con Gemini AI.' };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // 1. Copywriting de historia de rescate para refugios
  app.post('/api/gemini/rescue-story', async (req, res) => {
    try {
      const { name, species, breed, age, rescueContext, personality } = req.body ?? {};
      if (!name || !species) {
        res.status(400).json({ error: 'Faltan datos obligatorios de la mascota.' });
        return;
      }

      const personalityList = Array.isArray(personality) && personality.length > 0
        ? personality.join(', ')
        : 'A definir por el refugio';

      const prompt = `Eres un redactor profesional voluntario en un refugio de animales en Latinoamérica.
Escribe una historia de rescate y adopción empática y clara (de 2 a 3 párrafos cortos) para la ficha de adopción de la siguiente mascota:
- Nombre: ${name}
- Especie: ${species}
- Raza / tipo: ${breed || 'Mestizo'}
- Edad: ${age || 'Desconocida'}
- Rasgos de personalidad: ${personalityList}
${rescueContext ? `- Contexto del rescate: ${rescueContext}` : ''}

El tono debe ser esperanzador, cercano y responsable, destacando la importancia de la adopción consciente.`;

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
      });

      const story = response.text?.trim();
      if (!story) {
        res.status(502).json({ error: 'No se recibió respuesta del modelo de IA.' });
        return;
      }

      res.json({ story });
    } catch (err) {
      const { status, message } = getErrorStatusAndMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 2. Asistente conversacional de adopción responsable
  app.post('/api/gemini/adoption-advice', async (req, res) => {
    try {
      const { userQuery, petsContext } = req.body ?? {};
      if (!userQuery || typeof userQuery !== 'string') {
        res.status(400).json({ error: 'Debes escribir una consulta.' });
        return;
      }

      const pets = Array.isArray(petsContext) ? petsContext : [];
      const available = pets.filter(
        (p: any) => p?.status === 'en_adopcion' && (p?.reportsCount ?? 0) < 5
      );

      const simplifiedCatalog = available.length > 0
        ? available
            .map(
              (p: any) =>
                `- ${p.name} (${p.species}, ${p.breed}, ${p.ageYears} años, tamaño ${p.size}, apto niños: ${p.compatibility?.children ? 'Sí' : 'No'}, apto perros: ${p.compatibility?.dogs ? 'Sí' : 'No'}, apto gatos: ${p.compatibility?.cats ? 'Sí' : 'No'}, Refugio: ${p.shelterName})`
            )
            .join('\n')
        : 'Actualmente no hay mascotas publicadas en el catálogo.';

      const systemInstruction = `Eres "PatitasBot", el asistente de adopción responsable y bienestar animal de Patitas a Casa.
Tu misión es aconsejar con empatía y rigor a los futuros adoptantes sobre:
1. Qué mascota del catálogo actual se ajusta mejor a su hogar y rutina (solo recomienda mascotas listadas abajo; si el catálogo está vacío, indícalo claramente y orienta sobre requisitos generales).
2. Consejos para los primeros días de adaptación en casa.
3. Requisitos para adopciones responsables.
Sé cálido, claro y conciso (máximo 2 párrafos).

Catálogo de mascotas actualmente disponibles:
${simplifiedCatalog}`;

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Pregunta del adoptante: "${userQuery}"`,
        config: {
          systemInstruction,
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'No se recibió respuesta del asistente.' });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const { status, message } = getErrorStatusAndMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 3. Matchmaker inteligente de compatibilidad
  app.post('/api/gemini/matchmaking', async (req, res) => {
    try {
      const { userProfile, availablePets } = req.body ?? {};
      if (!userProfile) {
        res.status(400).json({ error: 'Falta el perfil del adoptante.' });
        return;
      }

      const pets = Array.isArray(availablePets) ? availablePets : [];
      const adoptable = pets.filter(
        (p: any) => p?.status === 'en_adopcion' && (p?.reportsCount ?? 0) < 5
      );

      if (adoptable.length === 0) {
        res.json({ matches: [] });
        return;
      }

      const petsSummary = adoptable.map((p: any) => ({
        id: p.id,
        name: p.name,
        species: p.species,
        size: p.size,
        energy: p.energyLevel,
        children: Boolean(p.compatibility?.children),
        dogs: Boolean(p.compatibility?.dogs),
        cats: Boolean(p.compatibility?.cats),
        temperament: Array.isArray(p.temperament) ? p.temperament.join(', ') : '',
      }));

      const prompt = `Analiza el siguiente perfil de adoptante y recomienda hasta 3 animales compatibles del catálogo proporcionado.

Perfil adoptante:
- Tipo vivienda: ${userProfile.homeType} (Patio/Parque: ${userProfile.hasYard ? 'Sí' : 'No'})
- Horas que pasa solo: ${userProfile.hoursAlone}
- Convivencia con niños: ${userProfile.hasChildren ? 'Sí' : 'No'}
- Otras mascotas en el hogar: ${userProfile.hasOtherPets ? 'Sí' : 'No'}
- Nivel de actividad diaria: ${userProfile.activityLevel}

Catálogo real:
${JSON.stringify(petsSummary)}`;

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                petId: { type: Type.STRING, description: 'ID exacto de la mascota del catálogo.' },
                matchScore: { type: Type.INTEGER, description: 'Puntaje de compatibilidad de 1 a 100.' },
                reason: { type: Type.STRING, description: 'Explicación breve en español de por qué es compatible.' },
              },
              required: ['petId', 'matchScore', 'reason'],
            },
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Respuesta vacía de Gemini AI.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({ matches: Array.isArray(parsed) ? parsed : [] });
    } catch (err) {
      const { status, message } = getErrorStatusAndMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 4. Auditoría de postulación para refugios
  app.post('/api/gemini/evaluate-application', async (req, res) => {
    try {
      const { pet, application } = req.body ?? {};
      if (!pet || !application) {
        res.status(400).json({ error: 'Faltan datos de la mascota o postulación.' });
        return;
      }

      const prompt = `Actúa como especialista en bienestar animal y adopciones de refugio.
Evalúa esta postulación para la mascota:
- Mascota: ${pet.name} (${pet.species}, tamaño ${pet.size}, energía ${pet.energyLevel})
- Compatibilidad: Apto niños: ${pet.compatibility?.children}, perros: ${pet.compatibility?.dogs}, gatos: ${pet.compatibility?.cats}

Respuestas del adoptante (${application.adopterName}):
${JSON.stringify(application.answers, null, 2)}`;

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.INTEGER, description: 'Puntaje de 1 a 100.' },
              verdict: {
                type: Type.STRING,
                description: 'Uno de: Favorable, Requiere Entrevista Previa, No Recomendado',
              },
              observations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Lista de 3 observaciones clave en español.',
              },
            },
            required: ['score', 'verdict', 'observations'],
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'No se recibió evaluación de Gemini AI.' });
        return;
      }

      res.json(JSON.parse(rawText));
    } catch (err) {
      const { status, message } = getErrorStatusAndMessage(err);
      res.status(status).json({ error: message });
    }
  });

  const distDir = path.resolve(__dirname, 'dist');
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (process.env.npm_lifecycle_event === 'start' && fs.existsSync(path.join(distDir, 'index.html')));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
