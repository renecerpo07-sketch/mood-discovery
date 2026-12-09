# API

## API interna (`/api/*`)

Todas las respuestas son JSON.

- **Éxito:** el objeto de datos directamente. El catálogo usa `Cache-Control` público; los datos personalizados usan `private, no-store`.
- **Error:** `{ "error": "mensaje", "code": "invalid|not_configured|rate_limited|not_found|timeout|upstream|internal", "provider"?: "…" }`, con estos estados:
  - 400: validación.
  - 500: error interno.
  - 404: no encontrado.
  - 429: límite del proveedor.
  - 503: proveedor no configurado.
  - 504: timeout.
  - 502: error del proveedor.

| Método | Ruta | Parámetros | Devuelve |
|---|---|---|---|
| GET | `/api/status` | — | Fuentes activas (`tmdb`, `movies`, `series`, `music`, `books`, `ai`, `supabase`) |
| GET | `/api/search` | `q` (obligatorio), `category=all\|music\|movies\|series\|books`, `page`, `field`, `year`, `language`, `genre` | `Page<ContentItem>`. Con `all`, devuelve resultados por categoría con errores parciales |
| GET | `/api/browse` | `category`, `list=popular\|top_rated\|trending\|discover\|new`, `genre`, `year`, `sort`, `language`, `subject`, `page` | `Page<ContentItem>` |
| GET | `/api/genres` | `category=music\|movies\|series` | Géneros de Deezer, o de cine/TV con ids compatibles con TMDB |
| GET | `/api/preview` | `ref` (`deezer:track:{id}`) | Redirección 302 a la vista previa oficial de 30 s, recién firmada |
| GET | `/api/item` | `ref` | Detalle: `{ item, related, tracks?, albums? }` |
| GET | `/api/similar` | `ref` | `Recommendation[]` con nivel y explicación. Excluye lo que el usuario descartó |
| GET | `/api/cross` | `ref` | Recomendaciones por categoría: música, artistas, películas, series, libros |
| GET | `/api/mood` | `mood` (uno de los 10), `page` | Recomendaciones para el estado de ánimo |
| GET | `/api/surprise` | — | Una recomendación que no está guardada ni descartada |
| GET | `/api/for-you` | — | Recomendaciones según el perfil (requiere sesión para personalizar) |
| GET | `/api/match` | `a`, `b` (refs) | `MatchResult`: puntuación, nivel y rasgos compartidos |
| POST | `/api/ai/explain` | body `{ seed, candidate }`, cabecera opcional `x-user-ai-key` | Explicación redactada por IA (opcional; 503 si no hay clave) |
| GET | `/auth/callback` | `code` o `token_hash`+`type`, `next` | Crea la sesión y redirige |
| POST | `/auth/signout` | — | Cierra sesión (303 → `/`) |

`ref` sigue el formato `{deezer|tmdb|tvmaze|wikidata|gbooks|openlibrary}:{track|album|artist|movie|tv|book}:{id}`.

Los datos del usuario (favoritos, valoraciones, colecciones, historial y ajustes) se leen y escriben directamente con el cliente de Supabase (`lib/database/repo.ts`), protegidos por RLS.

## APIs externas

### TMDB — https://developer.themoviedb.org
Endpoints:

- `/search/{movie,tv,person,keyword}`
- `/{movie,tv}/{popular,top_rated}`
- `/trending/{movie,tv}/week`
- `/discover/{movie,tv}`
- `/genre/{movie,tv}/list`
- `/{movie,tv}/{id}?append_to_response=credits|aggregate_credits,keywords,recommendations,similar`
- `/person/{id}/combined_credits`

Requisito de atribución: aviso de que el producto usa la API de TMDB sin estar avalado ni certificado por TMDB, con enlace a TMDB — presente en el pie de todas las páginas de la app y de la landing; las fichas enlazan a la página de TMDB de cada obra.

### Deezer — https://developers.deezer.com/api
Sin clave. Endpoints: `/search/{track,album,artist,playlist}`, `/track/{id}`, `/album/{id}`, `/artist/{id}` (+ `/top`, `/albums`, `/related`), `/chart/{genre}/{tracks,albums,artists}`, `/genre`, `/playlist/{id}/tracks`.

- Deezer responde algunos errores con HTTP 200 y un cuerpo `error`. MOOD los convierte en errores tipados antes de cachear.
- Las URLs de vista previa caducan en ~15 min: nunca se guardan; `/api/preview` pide una nueva cada vez.
- Para temáticas y moods, MOOD usa la playlist pública más completa de cada estilo (p. ej. "bossa nova") y etiqueta sus canciones con ese estilo.
- Enlace a YouTube: búsqueda `youtube.com/results?search_query=`, sin API ni clave.

### Wikidata + Wikipedia (películas sin TMDB)
- Búsqueda: `wikidata.org/w/api.php?action=query&list=search&srsearch=haswbstatement:P31=Q11424 …`.
- Listas y filtros (género, año, idioma, persona): SPARQL en `query.wikidata.org`, ordenado por número de ediciones de Wikipedia.
- Datos: `wbgetentities` (géneros P136, dirección P57, reparto P161, idioma P364, temas P921…). Los ids de género de TMDB se traducen a Q-ids.
- Pósters: imagen principal del artículo en inglés (`prop=pageimages&pilicense=any`). Sinopsis: introducción en español (inglés si falta).
- Se envía un User-Agent identificativo, como pide Wikimedia.

### TVmaze (series sin TMDB) — https://www.tvmaze.com/api
Sin clave. `/search/shows`, `/shows/{id}?embed[]=cast&embed[]=crew&embed[]=seasons`, `/schedule/web`, `/schedule?country=US|GB`, `/shows?page=N`, `/search/people` y créditos de persona. TVmaze no tiene endpoint de popularidad: se usa su `weight` sobre lo que se emite hoy y los clásicos del índice.

### Google Books — https://developers.google.com/books
`/volumes?q=` con los prefijos `intitle:`, `inauthor:`, `isbn:`, `subject:` e `inpublisher:`, además de `langRestrict` y `startIndex`. También `/volumes/{id}`.

### Open Library — https://openlibrary.org/developers/api
`/search.json` (q, title, author, isbn, subject, publisher, language), `/works/{id}.json` y `/isbn/{isbn}.json`. Las portadas vienen de `covers.openlibrary.org`.

### Anthropic (opcional) — https://docs.anthropic.com
`POST /v1/messages` con el modelo de `AI_MODEL` (por defecto `claude-haiku-5-5`). Solo recibe metadatos públicos de las dos obras.
