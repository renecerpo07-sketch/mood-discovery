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
| GET | `/api/status` | — | Proveedores configurados (`tmdb`, `spotify`, `books`, `ai`, `supabase`) |
| GET | `/api/search` | `q` (obligatorio), `category=all\|music\|movies\|series\|books`, `page`, `field`, `year`, `language`, `genre` | `Page<ContentItem>`. Con `all`, devuelve resultados por categoría con errores parciales |
| GET | `/api/browse` | `category`, `list=popular\|top_rated\|trending\|discover\|new`, `genre`, `year`, `sort`, `language`, `subject`, `page` | `Page<ContentItem>` |
| GET | `/api/genres` | `category=movies\|series` | Géneros de TMDB en español |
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

`ref` sigue el formato `{spotify|tmdb|gbooks|openlibrary}:{track|album|artist|movie|tv|book}:{id}`.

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

### Spotify Web API — https://developer.spotify.com/documentation/web-api
Endpoints: `/search` (type track|artist|album, `limit` ≤ 10, `offset` ≤ 1000), `/tracks/{id}`, `/albums/{id}`, `/artists/{id}`, `/artists/{id}/albums`.

Restricciones aplicadas (Development Mode, 2026):

- No se usan endpoints retirados: lotes, top tracks, related artists, `/recommendations`, audio features.
- No se usan `popularity` ni `followers`.
- No hay reproducción. Se enlaza a `open.spotify.com`.
- El contenido no se usa para entrenar modelos.
- La cuenta propietaria de la app necesita Spotify Premium.

### Google Books — https://developers.google.com/books
`/volumes?q=` con los prefijos `intitle:`, `inauthor:`, `isbn:`, `subject:` e `inpublisher:`, además de `langRestrict` y `startIndex`. También `/volumes/{id}`.

### Open Library — https://openlibrary.org/developers/api
`/search.json` (q, title, author, isbn, subject, publisher, language), `/works/{id}.json` y `/isbn/{isbn}.json`. Las portadas vienen de `covers.openlibrary.org`.

### Anthropic (opcional) — https://docs.anthropic.com
`POST /v1/messages` con el modelo de `AI_MODEL` (por defecto `claude-haiku-5-5`). Solo recibe metadatos públicos de las dos obras.
