# Autenticación y cuentas

MOOD usa **Supabase Auth**. La app nunca guarda contraseñas: las gestiona Supabase. Tampoco usa la clave `service_role`.

| Función | Dónde | Cómo |
|---|---|---|
| Registro | `/register` | Nombre completo, correo, contraseña y confirmación. Valida con Zod, muestra la seguridad de la contraseña, detecta correos ya registrados y envía un correo de verificación. |
| Login | `/login` | Correo y contraseña, o **Continuar con Google**. La sesión se recuerda en el dispositivo (cookies httpOnly de `@supabase/ssr`). |
| Recuperar contraseña | `/forgot-password` → correo → `/auth/callback` → `/reset-password` | `resetPasswordForEmail` + `updateUser({ password })`. |
| Perfil | `/profile` | Foto, nombre, @usuario, correo, favoritos y colecciones. |
| Ajustes | `/settings` | Foto (Storage `avatars`), nombre, @usuario, bio, cambio de correo (con confirmación), cambio o creación de contraseña, cuentas conectadas (vincular Google), preferencias, cerrar sesión y **eliminar cuenta** (escribiendo `ELIMINAR`). |
| Aislamiento | Postgres | RLS en todas las tablas: cada usuario solo ve y modifica sus filas. Al cambiar de usuario, el cliente vacía su caché. |

## 1. Base de datos

Ejecuta **en orden** en el SQL Editor de Supabase, o con `npx supabase db push`:

1. `supabase/migrations/20261209000000_init.sql`: tablas, enums, RLS y trigger de alta.
2. `supabase/migrations/20261210000000_accounts.sql`:
   - lista `completed`, `username` único y `mood_history`;
   - funciones `username_available` y `delete_my_account`;
   - bucket `avatars` con sus políticas;
   - alta que lee nombre y foto de Google.

Tablas: `profiles`, `user_preferences`, `favorite_items`, `collections`, `collection_items`, `ratings`, `search_history`, `recommendation_history`, `mood_preferences`, `mood_history` y `user_discovery_settings`. `favorite_items` cubre favoritos, pendientes y completados.

## 2. URLs de redirección

En **Authentication → URL Configuration**:

- **Site URL:** `https://mood-discovery.vercel.app` (en local, `http://localhost:3000`).
- **Redirect URLs:**
  - `http://localhost:3000/auth/callback`
  - `https://mood-discovery.vercel.app/auth/callback`
  - `https://*-renos.vercel.app/auth/callback` (despliegues de vista previa, opcional)

## 3. Google OAuth (paso a paso)

El botón **Continuar con Google** es real: llama a `supabase.auth.signInWithOAuth({ provider: "google" })`. Hasta que configures el proveedor, Supabase responde con error y la app muestra exactamente qué falta. No simula el acceso.

1. Ve a https://console.cloud.google.com/ y crea un proyecto o elige uno.
2. **APIs y servicios → Pantalla de consentimiento de OAuth:**
   - tipo *Externo*;
   - nombre "MOOD", tu correo de soporte;
   - dominio autorizado: `vercel.app` (o el tuyo) y `supabase.co`;
   - ámbitos: `email`, `profile` y `openid`.
3. **APIs y servicios → Credenciales → Crear credenciales → ID de cliente de OAuth:**
   - Tipo: *Aplicación web*.
   - **Orígenes de JavaScript autorizados:** `https://mood-discovery.vercel.app` y `http://localhost:3000`.
   - **URI de redirección autorizados:** `https://<TU-REF>.supabase.co/auth/v1/callback`. La ves en Supabase → Authentication → Providers → Google → *Callback URL*.
4. Copia el **Client ID** y el **Client Secret**.
5. En Supabase → **Authentication → Providers → Google**:
   - activa el proveedor;
   - pega el Client ID y el Client Secret;
   - guarda.
6. (Opcional) Para que un usuario con correo pueda **vincular** Google desde Ajustes, activa *Manual linking* en **Authentication → Settings**.

El Client Secret vive solo en Supabase. **No** va en `.env`, ni en Vercel, ni en el repositorio.

## 4. Correo

- Con *Confirm email* activado (recomendado), el registro envía un enlace a `/auth/callback?next=/onboarding`.
- El servidor SMTP compartido de Supabase tiene un límite bajo de envíos por hora. En producción configura tu propio SMTP en **Authentication → Emails → SMTP Settings**.
