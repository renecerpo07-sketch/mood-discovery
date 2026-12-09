# Registro de tareas

| Fase | Estado | Notas |
|---|---|---|
| 1. Investigación de APIs | ✅ | Restricciones de Spotify 2026 verificadas: límite de 10 en búsqueda, endpoints retirados y Premium para el propietario. Google Books sin clave da 429, por eso se usa Open Library como respaldo. |
| 1b. Revisión de 21st.dev | ⚠️ Bloqueado | El registro respondió 403 desde este entorno (CLI de shadcn y peticiones HTTP). Se usaron equivalentes en shadcn/ui (Base UI) y Motion. |
| 2. Proyecto e identidad | ✅ | Next.js 16, Tailwind v4 con la paleta MOOD, Manrope y DM Sans, shadcn/ui. |
| 3. Proveedores y API interna | ✅ | TMDB, Spotify, Google Books y Open Library normalizados. Caché, reintentos, timeouts y concurrencia. |
| 4. Motor de recomendación | ✅ | Taxonomía, similitud, 4 niveles, explicaciones y perfil de gusto. IA solo como opción. |
| 5. UI y flujos | ✅ | Landing, dashboard, 4 buscadores, fichas, Mood Explorer, Cross Discovery, Mood Match, Surprise Me, My Universe, perfil, ajustes y onboarding de 7 pasos. |
| 6. Supabase y auth | ✅ código / ⏳ en vivo | Migración con RLS, proxy de rutas, callback y recuperación. Falta probarlo con un proyecto real. |
| 7. QA | ✅ | typecheck, lint, 38 tests y build de producción en verde. |
| 8. Docs y ZIP | ✅ | README, `.env.example` y `docs/`. |
| 9. GitHub | ✅ | Repositorio público renecerpo07-sketch/mood-discovery, rama main. |
| 10. Vercel | ✅ | Publicado en https://mood-discovery.vercel.app, conectado al repositorio. |
| 11. Fuentes sin claves | ✅ | A petición del usuario: Spotify sustituido por Deezer (vista previa de 30 s) + enlaces a YouTube. SoundCloud exige Artist Pro y YouTube Data API solo da ~100 búsquedas/día gratis. Sin TMDB: películas de Wikidata/Wikipedia y series de TVmaze. |

## Decisiones técnicas

- Se quitó `cacheComponents` porque es incompatible con páginas que dependen de la sesión durante el prerender. La caché vive en la capa HTTP de los proveedores.
- Las imágenes se sirven con `<img>` y no pasan por `next/image`, para no consumir la cuota del optimizador con portadas externas.
- Google Books se consulta sin reintentos. Ante 429 se pasa a Open Library al instante, en vez de esperar unos 10 s.
