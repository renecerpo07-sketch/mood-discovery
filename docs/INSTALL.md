# Instalación

Requisitos: Node.js ≥ 20.9 (probado con Node 26) y npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

## 1. Supabase

1. Crea un proyecto en https://supabase.com/dashboard.
2. En **Project Settings → API** copia la *Project URL* y la *Publishable key*. Pégalas en `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (o `NEXT_PUBLIC_SUPABASE_ANON_KEY` en proyectos antiguos)
3. Aplica el esquema. Hay dos formas:
   - **SQL Editor:** pega y ejecuta, en orden, `supabase/migrations/20261209000000_init.sql` y `supabase/migrations/20261210000000_accounts.sql`.
   - **CLI:** `npx supabase link --project-ref <ref>` y después `npx supabase db push`.
4. En **Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:3000` (en producción, tu dominio).
   - **Redirect URLs:** `http://localhost:3000/auth/callback` y `https://<tu-dominio>/auth/callback`.
5. (Opcional) En **Authentication → Providers → Email**, decide si exiges confirmación por correo. MOOD gestiona ambos casos.
6. (Opcional) Google OAuth: sigue [AUTH.md](AUTH.md#3-google-oauth-paso-a-paso).

La clave `service_role` **no** se necesita y no debe añadirse a la app.

## 2. Música, películas y series: sin claves

- **Música:** Deezer, API pública. No hay nada que configurar.
- **Películas:** sin TMDB se usan Wikidata y Wikipedia. **Series:** sin TMDB se usa TVmaze.

## 3. TMDB (opcional, recomendado para cine y series)

1. Crea una cuenta en https://www.themoviedb.org/ y solicita acceso a la API en **Settings → API**.
2. Copia el **API Read Access Token** en `TMDB_API_READ_TOKEN`. Con él, películas y series pasan a TMDB (valoraciones, reparto completo y recomendaciones nativas).

## 4. Google Books (opcional)

Sin clave, la cuota compartida suele agotarse y MOOD pasa automáticamente a Open Library. Para tener cuota propia:

1. En Google Cloud Console, habilita **Books API**.
2. Crea una API key y restríngela a la Books API.
3. Guárdala en `GOOGLE_BOOKS_API_KEY`.

## 5. IA (opcional)

Para ofrecer explicaciones redactadas por IA a todos los usuarios, define `ANTHROPIC_API_KEY`.

Cada usuario también puede poner su propia clave en **Ajustes**. Esa clave se guarda solo en su navegador y viaja en la cabecera `x-user-ai-key` únicamente cuando pide una explicación.

## Comprobación

```bash
npm run check       # typecheck + lint + tests
npm run build && npm start
curl http://localhost:3000/api/status
```
