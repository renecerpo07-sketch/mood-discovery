# Arquitectura técnica

## Capas

```
UI (src/app, src/components)
  │  fetch /api/*  (hooks/use-api.ts)        │  llamadas de servidor (RSC)
  ▼                                          ▼
API routes (src/app/api/*)  ──►  services/catalog.ts  ──►  providers/{deezer,screen→tmdb|wikidata|tvmaze,books}.ts
  │  Zod (validation/schemas.ts)              │                   │
  │  respond.ts (ok/fail → HTTP)              ▼                   ▼
  │                                   recommendations/*     api/http.ts (fetchJson)
  ▼                                   (engine, profile)     caché · reintentos · timeouts
database/repo.ts ── Supabase (RLS)                            · semáforo por host
```

- **Providers** hablan con un solo servicio externo y devuelven `ContentItem` normalizado (`src/types/content.ts`). No conocen la UI.
- **Services** orquestan a los providers: búsqueda multi-catálogo, detalle con relacionados, generación de candidatos y ranking.
- **API routes** validan la entrada con Zod, llaman a services y traducen los errores a HTTP con `fail()`. Cuando procede añaden cabeceras `Cache-Control`.
- **Components** solo consumen `/api/*` o datos que les pasa un Server Component. Ningún componente importa un provider.

## Referencias de contenido

Todo elemento se identifica con `ref = "{provider}:{kind}:{id}"`, por ejemplo `tmdb:movie:550`, `deezer:artist:27`, `wikidata:movie:Q107270`, `tvmaze:tv:42361` u `openlibrary:book:OL274505W`. `parseRef` valida el formato con una expresión regular estricta antes de usarlo en una URL externa. La ruta de detalle es `/{music|movies|series|books}/{encodeURIComponent(ref)}`.

## Capa HTTP (`lib/api/http.ts`)

- **Caché LRU en memoria:** 500 entradas, TTL por llamada (600 s por defecto). Se suma `next: { revalidate }` para la caché de datos de Next.
- **Reintentos:** ante 429/5xx, respetando `Retry-After` o con backoff exponencial y jitter. Por defecto son 2.
- **Timeout** con `AbortController` (9 s).
- **Control de concurrencia:** semáforo de 6 peticiones simultáneas por host.
- **Errores tipados:** `ProviderError` con los códigos `not_configured | upstream | rate_limited | not_found | timeout`.
- `memo(key, ttl, fn)` cachea resultados compuestos (géneros, playlists por estilo, pool de series).

## Proveedores

| Proveedor | Autenticación | Notas |
|---|---|---|
| TMDB | Bearer (Read Access Token) o `api_key` | Idioma `es-ES` por defecto. El detalle trae `credits`, `keywords`, `recommendations` y `similar` con `append_to_response`. |
| Deezer | sin clave | Música. Géneros desde el álbum; artistas relacionados nativos; vista previa de 30 s vía `/api/preview` (URL firmada que caduca). Enlace a YouTube sin clave. |
| Wikidata + Wikipedia | sin clave (User-Agent) | Películas cuando no hay TMDB. SPARQL para listas y filtros; pósters de Wikipedia. Consultas en frío de 5–20 s, luego en caché. |
| TVmaze | sin clave | Series cuando no hay TMDB. Búsqueda, ficha con reparto y creadores, pool de series ordenado por popularidad de TVmaze. |
| Google Books | `key` opcional | Sin clave, la cuota compartida suele devolver 429. En ese caso se pasa a Open Library sin reintentos largos. |
| Open Library | sin clave | Búsqueda, obras y materias por ISBN (enriquece Google Books). |

## Motor de recomendación (`lib/recommendations`)

1. **Rasgos** (`extractFeatures`): géneros, temáticas, palabras clave, creadores, reparto, década, idioma y categoría.
2. **Temáticas** (`taxonomy.ts`): reglas que convierten géneros y palabras clave de cualquier proveedor en ~30 temáticas comunes (p. ej. `melancholy`, `coming-of-age`, `space`). Las pistas cortas se comparan por palabra completa para evitar falsos positivos.
3. **Similitud** (`similarity`): Jaccard/solapamiento ponderado por rasgo. Si las dos obras son de categorías distintas, o la semilla es virtual (un mood, el perfil), pesan más las temáticas y menos los géneros literales.
4. **Afinidad** con el perfil del usuario: suma hasta ×0.12 según el `TasteProfile`.
5. **Niveles**: ≥ 0.55 *Muy parecido*, ≥ 0.38 *Similar*, ≥ 0.20 *Relacionado*. Lo que queda por debajo solo entra como *Descubrimiento inesperado* si comparte al menos una razón concreta y la serendipia lo permite.
6. **Explicación**: cada resultado lleva frases en español generadas a partir de los rasgos compartidos ("Comparte temáticas: memoria, familia…").

El **perfil de gusto** (`profile.ts`) agrega señales: me encanta +3, me gusta +1.5, no es para mí −2, favorito +2, pendiente +0.75. Se agregan por temática, género, creador, década y categoría.

Ningún paso usa IA. `POST /api/ai/explain` es opcional: envía al modelo solo metadatos públicos (títulos, géneros, temáticas) y usa la clave del usuario (cabecera `x-user-ai-key`, guardada solo en su navegador) o la del servidor.

## Datos y autenticación

- Supabase Auth con `@supabase/ssr`, sesión en cookies.
- `src/proxy.ts` refresca la sesión y protege `/dashboard`, `/universe`, `/profile`, `/settings` y `/onboarding`.
- `/auth/callback` intercambia el código (PKCE) o verifica el OTP y redirige solo a rutas internas.
- Esquema: `supabase/migrations/20261209000000_init.sql`.
  - Tablas: `profiles`, `user_preferences`, `favorite_items`, `collections`, `collection_items`, `ratings`, `search_history`, `recommendation_history`, `mood_preferences`, `user_discovery_settings`.
  - Todas tienen **RLS** con políticas "solo mis filas" y sin acceso para `anon`.
  - Un trigger crea perfil, preferencias y ajustes al registrarse. Otro trigger impide añadir elementos a colecciones ajenas.
- Los elementos guardados conservan un `snapshot` JSON del `ContentItem` (título, portada, géneros), así el universo del usuario se muestra sin volver a llamar a las APIs.

## Decisiones

- Se desactivó `cacheComponents`: las páginas con sesión son dinámicas (`force-dynamic`) y el catálogo se cachea en la capa HTTP.
- **21st.dev**: el registro (`https://21st.dev/r/...`) respondió **403** tanto con `npx shadcn add` como con peticiones HTTP directas desde este entorno, así que no se pudo revisar ni instalar su código. Los patrones equivalentes (hero con collage, rails, tarjetas, diálogos) se construyeron con shadcn/ui (Base UI) y Motion, adaptados a la identidad de MOOD. Si quieres incorporar un componente concreto de 21st.dev, ejecuta `npx shadcn add <url>` desde una red con acceso y revisa sus dependencias antes de integrarlo.
