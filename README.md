# MOOD — Find what feels like you.

MOOD es una plataforma para descubrir **música, películas, series y libros** según tus gustos y tu estado de ánimo. Los catálogos son reales: Deezer (música, con vistas previas de 30 s y enlaces a YouTube), TMDB o, sin clave, Wikidata/Wikipedia (películas) y TVmaze (series), Google Books y Open Library. Las recomendaciones salen de un **motor de similitud propio y explicable**. Cada resultado dice por qué aparece y se clasifica en uno de cuatro niveles: *Muy parecido*, *Similar*, *Relacionado* o *Descubrimiento inesperado*.

> MOOD **no** es una IA y no se presenta como tal. Hay un proveedor de IA opcional (Anthropic) que solo redacta explicaciones más largas, y únicamente si configuras una clave.

## Funcionalidades

| Herramienta | Ruta | Qué hace |
|---|---|---|
| Music Finder | `/music` | Busca canciones, artistas y álbumes en Deezer y explora sus listas por género. Vista previa de 30 s y enlace a YouTube. |
| Movie Finder | `/movies` | Busca en TMDB (o en Wikidata sin clave) y lista destacadas, novedades o clásicos. Filtra por género, año, idioma y orden, o por persona (actor/director). |
| Series Finder | `/series` | Lo mismo para TV: populares, mejor valoradas, por género, año y creador. |
| Book Finder | `/books` | Busca por título, autor, ISBN, temática, editorial o idioma en Google Books, con Open Library como respaldo. |
| Mood Explorer | `/mood` | 10 estados de ánimo convertidos en temáticas, géneros y materias. |
| Cross Discovery | `/discover/cross` | A partir de una obra, encuentra música, artistas, películas, series y libros afines. |
| Mood Match | `/discover/match` | Compara dos obras y explica qué comparten. |
| Surprise Me | botón global | Propone algo que no hayas guardado ni descartado. |
| My Universe | `/universe` | Favoritos, pendientes y colecciones con CRUD completo y orden manual. |
| Taste Profile | `/profile` | Gráficos de temáticas, géneros, creadores, décadas y categorías. |
| Dashboard | `/dashboard` | Recomendaciones "Para ti", moods favoritos y descubrimientos recientes. |
| Onboarding | `/onboarding` | 7 pasos opcionales para sembrar tu perfil de gusto. |

Valoraciones: **Me encanta / Me gusta / No es para mí**. Actualizan el perfil de gusto y los resultados que descartas no vuelven a aparecer.

## Identidad

El símbolo de MOOD, **Intersección**, son dos anillos iguales que se cruzan: lo que sientes y lo que descubres. La zona común es la única forma rellena y va en Mocha. En el logotipo, ese símbolo hace de doble O: **M◯◯D**.

- Guía de marca en vivo: `/brand` (paleta, tipografía, reglas y descargas).
- Geometría única en `src/components/brand/geometry.ts`: de ahí salen el componente React, el favicon (`src/app/icon.svg`), el icono de Apple, la imagen para redes (`opengraph-image`), el manifest y los SVG de `public/brand/`.
- Para regenerar los SVG estáticos tras cambiar la geometría: `node scripts/brand-assets.mts`.

## Stack

Next.js 16 (App Router, Turbopack, `proxy.ts`) · React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui (Base UI) · Motion · Supabase (Auth + Postgres con RLS) · Zod · Recharts · Vitest.

## Inicio rápido

```bash
npm install
cp .env.example .env.local   # rellena tus claves
npm run dev                  # http://localhost:3000
```

Sin ninguna clave, todos los catálogos funcionan:

- **Música:** Deezer (API pública, sin clave).
- **Películas:** Wikidata + Wikipedia (pósters y sinopsis). Con `TMDB_API_READ_TOKEN` pasa a TMDB, con valoraciones y más datos.
- **Series:** TVmaze (sin clave). Con TMDB pasa a TMDB.
- **Libros:** Google Books con respaldo de Open Library.
- **Cuentas, favoritos y colecciones** necesitan Supabase.

Lo que no está configurado muestra un estado claro y no inventa datos. `GET /api/status` indica qué proveedores están activos.

## Scripts

| Script | Acción |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` / `npm start` | Build y servidor de producción |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest (motor, proveedores, validación, rutas API) |
| `npm run check` | typecheck + lint + test |

## Estructura

```
src/
  app/                 rutas (App Router): (app) protegidas/públicas, (auth), api/, auth/
  components/          ui (shadcn), layout, cards, carousels, charts, modals, navigation, search, providers
  hooks/               cliente de la API interna (useApi, usePaged)
  lib/
    api/               fetchJson: caché LRU, reintentos, timeouts, control de concurrencia
    providers/         deezer.ts, tmdb.ts, wikidata.ts, tvmaze.ts, screen.ts (elige TMDB o la fuente abierta), books.ts → ContentItem normalizado
    recommendations/   taxonomy, moods, engine (similitud + niveles + explicaciones), profile
    services/          catalog.ts: orquestación (búsqueda, detalle, similares, cross, mood, sorpresa)
    database/          repo.ts (CRUD Supabase), taste.ts (contexto de gusto del usuario)
    supabase/          clientes browser/server y configuración
    validation/        esquemas Zod
  types/               modelo de contenido compartido
supabase/migrations/   esquema SQL + RLS
tests/                 pruebas Vitest
docs/                  documentación técnica
```

Los componentes visuales nunca llaman directamente a APIs externas. Usan `/api/*` (cliente) o `lib/services` (servidor).

## Documentación

- [Arquitectura técnica](docs/ARCHITECTURE.md)
- [APIs: externas e internas](docs/API.md)
- [Instalación y Supabase](docs/INSTALL.md)
- [Despliegue en Vercel](docs/DEPLOY.md)
- [Pruebas y QA](docs/TESTING.md)
- [Registro de tareas](docs/TASK_LOG.md)

## Atribución

- Este producto usa la API de TMDB, pero TMDB no lo respalda ni lo certifica.
- Música de Deezer: vistas previas oficiales de 30 s y enlaces a Deezer y a YouTube (búsqueda, sin clave).
- Películas de Wikidata (CC0) con textos e imágenes de Wikipedia (CC BY-SA) cuando no hay TMDB. Series de TVmaze (CC BY-SA).
- Los datos bibliográficos proceden de Google Books y Open Library.
