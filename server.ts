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

  // 5. Geocodificación gratuita vía OpenStreetMap Nominatim (sin clave requerida)
  app.get('/api/geocode', async (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      if (!q) {
        res.status(400).json({ error: 'Debes ingresar una dirección o ciudad para buscar.' });
        return;
      }

      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&addressdetails=1&q=${encodeURIComponent(q)}`;
      let results: Array<{ displayName: string; lat: number; lng: number }> = [];

      try {
        const response = await fetch(url, {
          headers: {
            'User-Agent': 'PatitasACasa/1.0 (https://patitasacasa.app)',
            'Accept-Language': 'es'
          },
          signal: AbortSignal.timeout(5000)
        });

        if (response.ok) {
          const data = (await response.json()) as Array<{
            display_name: string;
            lat: string;
            lon: string;
          }>;
          if (Array.isArray(data)) {
            results = data.map((item) => ({
              displayName: item.display_name,
              lat: Number(item.lat),
              lng: Number(item.lon)
            }));
          }
        }
      } catch {
        // Fallback to Photon below
      }

      if (results.length === 0) {
        const photonUrl = `https://photon.komoot.io/api/?limit=5&q=${encodeURIComponent(q)}`;
        const photonRes = await fetch(photonUrl, {
          signal: AbortSignal.timeout(5000)
        });
        if (photonRes.ok) {
          const photonData = (await photonRes.json()) as {
            features?: Array<{
              geometry?: { coordinates?: [number, number] };
              properties?: { name?: string; city?: string; state?: string; country?: string };
            }>;
          };
          if (Array.isArray(photonData.features)) {
            results = photonData.features
              .filter((f) => Array.isArray(f.geometry?.coordinates))
              .map((f) => {
                const [lng, lat] = f.geometry!.coordinates!;
                const props = f.properties || {};
                const parts = [props.name, props.city, props.state, props.country].filter(Boolean);
                return {
                  displayName: parts.join(', ') || q,
                  lat: Number(lat),
                  lng: Number(lng)
                };
              });
          }
        }
      }

      res.json({ results });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Error al buscar la ubicación.'
      });
    }
  });

  app.get('/api/reverse-geocode', async (req, res) => {
    try {
      const lat = Number(req.query.lat);
      const lng = Number(req.query.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        res.status(400).json({ error: 'Coordenadas inválidas.' });
        return;
      }

      const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`;
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'PatitasACasa/1.0 (https://patitasacasa.app)',
          'Accept-Language': 'es'
        },
        signal: AbortSignal.timeout(5000)
      });

      if (!response.ok) {
        res.json({ city: 'Ubicación seleccionada' });
        return;
      }

      const data = (await response.json()) as {
        display_name?: string;
        address?: {
          neighbourhood?: string;
          suburb?: string;
          city?: string;
          town?: string;
          village?: string;
          state?: string;
        };
      };

      const city =
        data?.address?.suburb ||
        data?.address?.neighbourhood ||
        data?.address?.city ||
        data?.address?.town ||
        data?.address?.village ||
        data?.address?.state ||
        data?.display_name?.split(',').slice(0, 2).join(',') ||
        'Ubicación seleccionada';

      res.json({ city, displayName: data?.display_name });
    } catch {
      res.json({ city: 'Ubicación seleccionada' });
    }
  });

  // 6. Proxy same-origin de tiles de mapa (Esri World Street Map + Carto + OSM, sin API key)
  app.get('/api/tiles/:z/:x/:y', async (req, res) => {
    const z = Number.parseInt(req.params.z, 10);
    const x = Number.parseInt(req.params.x, 10);
    const yRaw = req.params.y.replace(/\.(png|jpg|jpeg)$/i, '');
    const y = Number.parseInt(yRaw, 10);

    if (
      !Number.isInteger(z) ||
      !Number.isInteger(x) ||
      !Number.isInteger(y) ||
      z < 0 ||
      z > 19 ||
      x < 0 ||
      y < 0
    ) {
      res.status(400).send('Invalid tile coordinates');
      return;
    }

    const providers = [
      `https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/${z}/${y}/${x}`,
      `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${z}/${y}/${x}`
    ];

    for (const tileUrl of providers) {
      try {
        const tileRes = await fetch(tileUrl, {
          headers: {
            'User-Agent': 'PatitasACasa/1.0 (https://patitasacasa.app)'
          },
          signal: AbortSignal.timeout(5000)
        });
        if (tileRes.ok) {
          const contentType = tileRes.headers.get('content-type') || 'image/png';
          const buf = Buffer.from(await tileRes.arrayBuffer());
          res.setHeader('Content-Type', contentType);
          res.setHeader('Cache-Control', 'public, max-age=86400');
          res.send(buf);
          return;
        }
      } catch {
        // Try next public tile provider
      }
    }

    res.status(502).send('Tile unavailable');
  });

  const distDir = path.resolve(__dirname, 'dist');
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (process.env.npm_lifecycle_event === 'start' && fs.existsSync(path.join(distDir, 'index.html')));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });

    app.get('/@vite/client', async (req, res, next) => {
      try {
        const result = await vite.transformRequest(req.originalUrl);
        if (!result) {
          next();
          return;
        }
        const patchedCode = result.code
          .replace(
            /const transport = normalizeModuleRunnerTransport\(\(\(\) => \{[\s\S]*?\}\)\(\)\);/,
            'const transport = normalizeModuleRunnerTransport({ send() {}, async invoke() {} });'
          )
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR disabled: WebSocket connection skipped */'
          );
        res
          .status(200)
          .set('Content-Type', 'application/javascript; charset=utf-8')
          .set('Cache-Control', 'no-cache')
          .send(patchedCode);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir, { dotfiles: 'allow' }));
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
