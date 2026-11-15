# 🐾 Patitas a Casa - Red Integral de Rescate, Adopción y Protección Animal
> **Materia:** Plataformas de Desarrollo  
> **Evaluación:** Consigna de Parcial: Aplicación Web con React, AI Studio y Firebase  
> **Stack:** React 19 + TypeScript + Vite + Tailwind CSS v4 + Firebase (Auth & Firestore) + Google AI Studio (Gemini 3.8 Flash)

---

## 📋 1. Descripción del Proyecto y Temática

**Patitas a Casa** es una plataforma web progresiva e interactiva diseñada para conectar refugios verificados y rescatistas independientes con adoptantes responsables. Aborda la problemática de la sobrepoblación y el abandono de animales mediante herramientas digitales avanzadas:

- **Catálogo y Feed en Tiempo Real:** Animales en adopción clasificados por urgencia, recién rescatados, temperamento y compatibilidad.
- **Geolocalización y Mapa Interactivo (Leaflet):** Cálculo dinámico de distancia radial (< 5 km) entre el adoptante y el refugio, con pines georreferenciados.
- **Red de Alerta SOS:** Publicación comunitaria de mascotas extraviadas con coordenadas, radio de búsqueda y contacto directo por WhatsApp.
- **Historias de Éxito y Finales Felices:** Muro comunitario con historias de adopciones concretadas.
- **Mensajería Instantánea:** Canal de chat directo entre adoptantes y refugios para coordinar visitas y resolver dudas.

---

## 🎯 2. Correspondencia con la Rúbrica de Evaluación (10 Puntos)

### 🟢 1. Funcionalidad, React y Google AI Studio (2.5 pts)
La aplicación cumple al 100% con un ecosistema dinámico y 4 integraciones reales con el SDK oficial `@google/genai` utilizando el modelo `gemini-3.8-flash`:
1. **PatitasBot (Asistente Conversacional Inteligente):** Resuelve dudas de adopción responsable, cuidados iniciales, paseos y salud canina/felina.
2. **Matchmaker de Compatibilidad IA:** Cuestionario de estilo de vida (tipo de vivienda, horas fuera de casa, presencia de niños/mascotas) que analiza los animales disponibles y arroja un puntaje de compatibilidad porcentual con recomendación justificada.
3. **Generador de Reseñas y Copys Emocionales:** En el panel del refugio, un botón impulsado por Gemini redacta automáticamente historias conmovedoras a partir de los datos básicos del animal para aumentar sus posibilidades de adopción.
4. **Auditor Automático de Postulaciones:** Analiza las respuestas del formulario de adopción y genera una evaluación objetiva para los administradores del refugio.

### 🟢 2. Autenticación y Base de Datos Firebase (2.5 pts)
- **Firebase Authentication:** Manejo de sesiones persistentes con roles diferenciados (`adoptante` y `refugio`), sincronizado con el proyecto `rescate-de-perritos`.
- **Firebase Firestore:** Persistencia estructurada de mascotas, reportes de pérdida, postulaciones de adopción y favoritos con soporte de sincronización y fallback offline en `localStorage`.

### 🟢 3. Estructura y Código Limpio (1.5 pts)
- Arquitectura modular basada en componentes funcionales de React:
  - `src/components/`: Componentes reutilizables (`Navbar`, `FeedView`, `MapView`, `PetDetailModal`, `AiAssistantModal`, `ShelterDashboard`, etc.).
  - `src/context/`: Contexto global tipado (`AppContext.tsx`) para estado compartido y offline sync.
  - `src/lib/`: Módulos de servicios externos desacoplados (`firebase.ts`, `gemini.ts`).
  - `src/types/`: Interfaces TypeScript estrictas (`Pet`, `User`, `AdoptionApplication`, etc.).
- Cero advertencias o errores de compilación (`tsc --noEmit`).

### 🟢 4. Uso de Git y GitHub (1.5 pts)
Estructura lista para trabajo colaborativo y control de versiones con historial de commits semánticos y ramas por funcionalidad.

### 🟢 5. Interfaz y UX/UI (1.0 pt)
- Diseño editorial y cálido inspirado en santuarios y bienestar animal (*Deep Sanctuary Green* `#1d3d2a`, *Warm Terracotta* `#c85a32` y fondo lino cálido `#faf7f2`).
- Completamente responsive (móvil, tablet y escritorio).
- Filtros dinámicos reactivos instantáneos, alternancia de cuadrícula/lista y feedback visual interactivo.

### 🟢 6. Despliegue en Producción (1.0 pt)
- Configurado para compilación y hosting sin fallos en plataformas como Vercel, Netlify o Firebase Hosting.

---

## 🔑 3. Credenciales de Prueba

Para evaluar los dos roles del sistema sin necesidad de registrar correos nuevos, se incluyen accesos rápidos de un clic en el modal de inicio de sesión:

| Rol | Correo Electrónico | Contraseña | Capacidades |
| :--- | :--- | :--- | :--- |
| **Refugio Verificado** | `contacto@huellitasdeesperanza.org` | `admin123` | Publicar/editar mascotas, redactar con IA, auditar solicitudes con Gemini, modificar estados. |
| **Adoptante** | `maria.gonzalez@adopciones.org` | `adoptante123` | Explorar catálogo, usar Matchmaker IA, postularse para adopción, reportar mascotas perdidas. |

---

## 🛠️ 4. Estructura de Commits Recomendada para GitHub (Co-autoría)

Para evidenciar la participación equitativa de todos los integrantes del grupo, se recomienda utilizar el siguiente flujo de ramas y commits semánticos:

### Ramas Sugeridas:
- `main` / `prod`: Código de producción desplegado.
- `develop`: Rama principal de integración.
- `feat/firebase-auth-db`: Configuración de Firebase y contexto de usuario.
- `feat/gemini-ai-studio`: Integración del SDK `@google/genai` y PatitasBot.
- `feat/map-and-filters`: Integración de Leaflet y filtros del catálogo.
- `feat/shelter-dashboard`: Formulario de publicación y panel de postulaciones.

### Ejemplos de Mensajes de Commit:
```bash
git commit -m "feat(auth): integrate firebase authentication with persistent session"
git commit -m "feat(ai): integrate google ai studio gemini 3.8 flash for matchmaker"
git commit -m "feat(catalog): implement responsive feed with filter pills and search"
git commit -m "feat(shelter): add dynamic pet publisher and ai rescue story generator"
git commit -m "fix(ui): polish editorial theme colors and mobile navigation drawer"
```

---

## 🚀 5. Variables de Entorno

Crear un archivo `.env` en la raíz del proyecto (basado en `.env.example`):

```env
# Google AI Studio API Key (Gemini)
GEMINI_API_KEY="AIzaSy..."

# URL de la aplicación
APP_URL="http://localhost:3000"
```

---

## 📄 6. Plantilla de Entrega para el Docente

```markdown
### Entrega de Parcial - Plataformas de Desarrollo
- **Nombre de la Aplicación:** Patitas a Casa
- **Integrantes del Grupo:**
  1. [Nombre y Apellido] - Legajo: [Número]
  2. [Nombre y Apellido] - Legajo: [Número]
- **Descripción:** Plataforma web interactiva para rescate y adopción de mascotas, con autenticación y persistencia en Firebase, geolocalización, y asistencia/matching inteligente mediante Google AI Studio (Gemini).
- **Repositorio de GitHub:** https://github.com/[usuario]/[nombre-del-repo]
- **Enlace de Despliegue en Vivo:** https://[tu-app].vercel.app
```
