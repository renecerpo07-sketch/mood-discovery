# Despliegue en Vercel

## Opción A: desde GitHub (recomendada)

1. Sube el repositorio a GitHub (`mood-discovery`, rama `main`).
2. En https://vercel.com/new, importa el repositorio. Vercel detecta Next.js y no hace falta configurar nada más.
3. Antes de desplegar, abre **Environment Variables** y añade, para Production y Preview, las variables de `.env.example`:
   - `NEXT_PUBLIC_SITE_URL`: `https://<proyecto>.vercel.app` o tu dominio.
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
   - Opcional: `TMDB_API_READ_TOKEN` (sin ella, películas de Wikidata y series de TVmaze).
   - Opcionales: `GOOGLE_BOOKS_API_KEY`, `ANTHROPIC_API_KEY`, `AI_MODEL`, `DEFAULT_CONTENT_LANGUAGE`.
4. Despliega.

## Opción B: CLI

```bash
npx vercel login
npx vercel link            # crea o vincula el proyecto "mood-discovery"
npx vercel env add NEXT_PUBLIC_SUPABASE_URL production
# … repetir por variable
npx vercel --prod
```

## Después del primer despliegue

1. **Supabase → Authentication → URL Configuration:**
   - Site URL: `https://<tu-dominio>`.
   - Redirect URLs: añade `https://<tu-dominio>/auth/callback`.
   - Si usas previews, añade también `https://*-<equipo>.vercel.app/auth/callback`.
2. Si el dominio final cambió, actualiza `NEXT_PUBLIC_SITE_URL` y vuelve a desplegar.
3. Verifica lo siguiente:
   - `GET https://<tu-dominio>/api/status` devuelve `true` para cada proveedor configurado.
   - Registro, correo de confirmación, login, logout y recuperación de contraseña.
   - Una búsqueda en cada catálogo, una ficha, "Similares", Cross Discovery y Mood Explorer.
   - Guardar un favorito y crear una colección; recargar y comprobar que persisten.

## Notas

- `next.config.ts` añade las cabeceras de seguridad (`X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`).
- Las imágenes externas (Deezer, TMDB, Wikipedia, TVmaze, Google Books, Open Library) se cargan con `<img>` y no pasan por el optimizador de Vercel, así que no consumen su cuota.
- El nombre `mood-discovery.vercel.app` solo está disponible si ningún otro proyecto de Vercel lo usa. Si está ocupado, Vercel asigna `mood-discovery-<sufijo>.vercel.app`.
