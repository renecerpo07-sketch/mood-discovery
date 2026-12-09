# Pruebas y QA

```bash
npm run typecheck   # TypeScript estricto
npm run lint        # ESLint (next + react-hooks)
npm test            # Vitest
npm run build       # build de producción
```

## Pruebas automáticas (Vitest, `tests/`)

| Suite | Cubre |
|---|---|
| taxonomy | Mapeo de géneros y palabras clave a temáticas, sin falsos positivos por subcadenas (p. ej. "Latinamerican") |
| refs / moods | `makeRef`/`parseRef`, rechazo de ids inseguros; definición de los 10 moods |
| similarity / rank | Puntuación, niveles, exclusión de descartados, que lo "inesperado" siempre tenga razones, que haya explicación en español |
| profile | Pesos de valoraciones, favoritos y pendientes; afinidad |
| compare | Mood Match: simetría y rasgos compartidos |
| fetchJson | Reintentos ante 5xx, caché de GET, 404 → `not_found` sin reintentar, 429 → `rate_limited` tras agotar reintentos |
| normalización | Google Books, Open Library, Deezer, TVmaze y TMDB → `ContentItem`; consulta SPARQL de Wikidata; errores HTTP 200 de Deezer |
| validación | Esquemas Zod de búsqueda, refs y moods |
| rutas API | `/api/search` (400 ante entrada no válida, 503 con proveedor sin configurar, respaldo Google Books → Open Library) y `/api/item` (rechaza refs malformadas), con `fetch` simulado |

## Verificación manual realizada (build de producción, sin claves salvo libros)

- `/api/status` refleja correctamente qué proveedores están configurados.
- Búsqueda de libros real (Open Library), búsqueda por ISBN y ficha de *Cien años de soledad* con portada, sinopsis, palabras clave y "Si te gusta…" con 20 recomendaciones explicadas.
- Mood Explorer (melancólico) con libros reales.
- Sin TMDB: búsqueda y listas de películas desde Wikidata (con pósters) y series desde TVmaze; Deezer: búsqueda, listas por género, ficha, artistas relacionados, similares y vista previa de 30 s reproducida en el navegador.
- Las rutas protegidas (`/dashboard`) redirigen a `/login` sin sesión.
- Landing y Book Finder revisados en escritorio y en móvil (375 px).

## Pendiente de verificar con credenciales reales

Estas pruebas requieren claves que el autor debe aportar:

- Supabase: registro, login, logout, recuperación de contraseña y persistencia (favoritos, valoraciones, colecciones, historial).
- Catálogo TMDB en vivo (opcional).
- Despliegue en Vercel.

Usa la lista de [DEPLOY.md](DEPLOY.md#después-del-primer-despliegue).
