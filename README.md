# Gestor de Notas

App web de bloc de notas personal con autenticacion, editor rich text (Tiptap) y dashboard tipo Pinterest con drag & drop. Pensada para uso individual: cada usuario gestiona sus propias notas con persistencia en Supabase.

## Stack

- **Frontend:** React 19 + Vite + TypeScript
- **Backend/DB:** Supabase (Auth + PostgreSQL + Row Level Security)
- **Editor:** Tiptap (StarterKit) con auto-save por debounce
- **Drag & drop:** @dnd-kit/core + @dnd-kit/sortable
- **Estilos:** CSS vanilla (sin framework)
- **Testing:** Vitest + Testing Library
- **Linting:** ESLint + Prettier
- **Deploy target:** Vercel

## Requisitos previos

- Node.js >= 18
- pnpm >= 9
- Cuenta en [Supabase](https://supabase.com) (cloud) o [Supabase CLI](https://supabase.com/docs/guides/cli) (local)

## Instalacion

```bash
git clone <url-del-repo> && cd gestor-de-notas
pnpm install
cp .env.example .env
```

### Configurar Supabase

#### Opcion A: Supabase Cloud

1. Crear un proyecto en [supabase.com/dashboard](https://supabase.com/dashboard).
2. Ir a **Settings > API** y copiar `Project URL` y `anon public key`.
3. Pegar en `.env`:
   ```
   VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
   VITE_SUPABASE_ANON_KEY=tu-anon-key
   ```
4. Ir a **SQL Editor** y ejecutar las migraciones (ver seccion abajo).

#### Opcion B: Supabase Local (con CLI)

```bash
pnpm run db:start    # Levanta Supabase local con Docker
pnpm run db:reset    # Aplica migraciones y seed
```

Los valores locales los imprime `supabase start`. Copialos a `.env`.

### Migraciones SQL

Ejecutar en orden en el SQL Editor de Supabase (o usar `pnpm run db:reset` en local):

**1. Profiles** (`supabase/migrations/20260427190123_create_profiles.sql`):

```sql
create table public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  full_name text,
  avatar_url text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

alter table public.profiles enable row level security;

create policy "Los usuarios pueden ver su propio perfil"
  on public.profiles for select using (auth.uid() = id);

create policy "Los usuarios pueden actualizar su propio perfil"
  on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger as $$ begin
  insert into public.profiles (id, full_name, avatar_url)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');
  return new;
end; $$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.handle_updated_at()
returns trigger as $$ begin
  new.updated_at = now();
  return new;
end; $$ language plpgsql;

create trigger on_profiles_updated
  before update on public.profiles
  for each row execute function public.handle_updated_at();
```

**2. Notes** (`supabase/migrations/20260427191000_create_notes.sql`):

```sql
create table public.notes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null default '',
  content jsonb not null default '{}',
  position integer not null default 0,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create index notes_user_id_idx on public.notes(user_id);
create index notes_position_idx on public.notes(user_id, position);

alter table public.notes enable row level security;

create policy "Los usuarios pueden ver sus propias notas"
  on public.notes for select using (auth.uid() = user_id);

create policy "Los usuarios pueden crear sus propias notas"
  on public.notes for insert with check (auth.uid() = user_id);

create policy "Los usuarios pueden actualizar sus propias notas"
  on public.notes for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Los usuarios pueden eliminar sus propias notas"
  on public.notes for delete using (auth.uid() = user_id);

create trigger on_notes_updated
  before update on public.notes
  for each row execute function public.handle_updated_at();
```

### Iniciar el dev server

```bash
pnpm run dev
```

Abrir [http://localhost:5173](http://localhost:5173).

## Scripts disponibles

| Script             | Descripcion                                |
| ------------------ | ------------------------------------------ |
| `dev`              | Servidor de desarrollo (Vite)              |
| `build`            | Build de produccion (tsc + Vite)           |
| `preview`          | Preview del build de produccion            |
| `lint`             | ESLint                                     |
| `format`           | Prettier (write)                           |
| `test`             | Tests en modo watch                        |
| `test:run`         | Tests una sola vez                         |
| `typecheck`        | TypeScript check (`tsc --noEmit`)          |
| `db:start`         | Iniciar Supabase local                     |
| `db:stop`          | Detener Supabase local                     |
| `db:reset`         | Reset de DB local (migraciones + seed)     |
| `db:migrate`       | Aplicar migraciones pendientes             |
| `db:types`         | Regenerar tipos TypeScript desde el schema |
| `db:new-migration` | Crear nueva migracion vacia                |

## Estructura del proyecto

```
gestor-de-notas/
├── public/                     # Assets estaticos
├── src/
│   ├── components/
│   │   ├── auth/
│   │   │   └── ProtectedRoute.tsx    # Guard de rutas autenticadas
│   │   ├── dashboard/
│   │   │   └── MasonryGrid.tsx       # Layout masonry responsive + DnD context
│   │   ├── notes/
│   │   │   ├── NoteCard.tsx          # Card de preview en el dashboard
│   │   │   ├── NoteEditor.tsx        # Editor Tiptap con toolbar y auto-save
│   │   │   ├── NoteModal.tsx         # Modal que envuelve al editor
│   │   │   ├── SortableNoteCard.tsx  # Wrapper sortable (dnd-kit)
│   │   │   └── DragOverlayCard.tsx   # Preview visual durante drag
│   │   └── ui/                       # Componentes UI reutilizables (vacio)
│   ├── contexts/
│   │   └── AuthContext.tsx           # Provider de autenticacion
│   ├── hooks/
│   │   ├── useAuth.ts               # Consume AuthContext
│   │   ├── useNotes.ts              # CRUD de notas (estado + API)
│   │   └── useDashboard.ts          # Logica de orden y drag & drop
│   ├── lib/supabase/
│   │   ├── client.ts                # Cliente Supabase tipado
│   │   ├── auth.ts                  # Funciones de autenticacion
│   │   ├── notes.ts                 # API de notas + extractPlainText
│   │   ├── database.types.ts        # Tipos del schema
│   │   └── json.ts                  # Tipo Json base
│   ├── pages/
│   │   ├── Login.tsx                # Pagina de login
│   │   ├── Register.tsx             # Pagina de registro
│   │   └── Dashboard.tsx            # Dashboard principal
│   ├── styles/
│   │   ├── index.css                # Estilos globales
│   │   ├── auth.css                 # Estilos de auth + dashboard layout
│   │   └── notes.css                # Estilos de cards, editor, masonry, modal
│   ├── types/
│   │   └── index.ts                 # Tipos de dominio (Note, NoteInsert, etc.)
│   ├── App.tsx                      # Router principal
│   └── main.tsx                     # Entry point
├── supabase/
│   ├── migrations/                  # SQL de migraciones
│   ├── functions/                   # Edge functions (vacio)
│   ├── config.toml                  # Config Supabase CLI
│   └── seed.sql                     # Datos iniciales (vacio)
├── tests/
│   ├── unit/                        # Tests unitarios (hooks, utils)
│   ├── integration/                 # Tests de integracion (pages)
│   ├── helpers/                     # Helpers compartidos (authWrapper)
│   └── setup.ts                     # Setup de Vitest (jest-dom)
├── .env.example                     # Template de variables de entorno
├── eslint.config.js                 # Configuracion ESLint
├── .prettierrc                      # Configuracion Prettier
├── tsconfig.json                    # TypeScript config
├── vite.config.ts                   # Vite config
└── vitest.config.ts                 # Vitest config
```

## Features

- **Autenticacion completa**: registro con confirmacion por email, login, logout, persistencia de sesion, rutas protegidas.
- **CRUD de notas**: crear, leer, editar y eliminar notas con confirmacion de borrado.
- **Editor rich text**: Tiptap con toolbar (bold, italic, strike, headings, listas, blockquote, code block, linea horizontal).
- **Auto-save**: guardado automatico con debounce de 1.5 segundos al editar.
- **Dashboard masonry**: layout tipo Pinterest responsive (1-4 columnas segun viewport).
- **Drag & drop**: reordenamiento de notas con @dnd-kit, persistencia del orden en Supabase.
- **Row Level Security**: cada usuario solo ve y modifica sus propias notas.

## Variables de entorno

| Variable                    | Descripcion                              | Donde obtenerla                     |
| --------------------------- | ---------------------------------------- | ----------------------------------- |
| `VITE_SUPABASE_URL`         | URL del proyecto Supabase                | Supabase Dashboard > Settings > API |
| `VITE_SUPABASE_ANON_KEY`    | Clave publica (anon) de Supabase         | Supabase Dashboard > Settings > API |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave de servicio (no usada en frontend) | Supabase Dashboard > Settings > API |

## Deploy en Vercel

1. Conectar el repo a [Vercel](https://vercel.com).
2. Framework preset: **Vite**.
3. Agregar las variables de entorno `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
4. Deploy.

Asegurarse de configurar la URL de redirect en **Supabase > Authentication > URL Configuration** apuntando al dominio de Vercel.

## Licencia

MIT
