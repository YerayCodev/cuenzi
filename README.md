# Cuenzi

Aplicación web de finanzas personales para registrar ingresos, gastos, cuentas, categorías y presupuestos mensuales en pesos mexicanos (MXN).

Proyecto de la materia **Integración de Aplicaciones y Bases de Datos, Unidad 3**. Integra dos bases de datos en la nube:

| Servicio | Tipo | Qué guarda |
|---|---|---|
| **Supabase** (PostgreSQL) | SQL | Usuarios (Auth), `accounts`, `categories` |
| **MongoDB Atlas** | NoSQL | `transactions`, `budgets` |

La documentación técnica completa está en [`docs/`](docs/).

## Tecnologías

Next.js (App Router) · TypeScript · Tailwind CSS · shadcn/ui · Lucide React · Recharts · MongoDB Node.js Driver · Supabase JS / SSR · Zod · Vercel

## Requisitos

- Node.js 20 o superior
- Una cuenta de [MongoDB Atlas](https://www.mongodb.com/atlas) con un clúster
- Un proyecto de [Supabase](https://supabase.com)

## Instalación (Windows CMD)

```cmd
git clone <URL_DEL_REPOSITORIO>
cd cuenzi
npm install
copy .env.example .env.local
```

Abre `.env.local` y llena los valores:

| Variable | Dónde se obtiene |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase > Project Settings > API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase > Project Settings > API |
| `MONGODB_URI` | Atlas > Database > Connect > Drivers |
| `MONGODB_DB` | Nombre de la base de datos (por defecto `cuenzi`) |

> `.env.local` está en `.gitignore`: nunca se sube al repositorio.

## Ejecutar

```cmd
npm run dev
```

Abre http://localhost:3000

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compilación de producción |
| `npm start` | Ejecuta la compilación de producción |
| `npm run lint` | Revisión de código con ESLint |

## Despliegue

Se despliega en Vercel. Las mismas variables de `.env.local` se agregan en **Vercel > Project > Settings > Environment Variables**.

- Repositorio: _pendiente_
- Aplicación desplegada: _pendiente_
