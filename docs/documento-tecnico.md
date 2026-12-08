# Documento técnico: Cuenzi

> Borrador vivo. Se actualiza en cada etapa del desarrollo. Las secciones marcadas como _pendiente_ se completan conforme avanza el proyecto.

## 1. Nombre y descripción del proyecto

**Cuenzi** es una aplicación web de finanzas personales. El usuario registra manualmente sus ingresos y gastos, los organiza en cuentas (efectivo, débito, crédito o ahorro) y categorías, y define presupuestos mensuales por categoría. Maneja pesos mexicanos (MXN) y no se conecta a bancos reales.

## 2. Problema que resuelve

Muchas personas no llevan un control de sus ingresos y gastos, así que no saben cuánto dinero tienen disponible ni en qué lo gastan. Cuenzi centraliza esa información y la muestra en un dashboard con totales, gráficas por categoría y el avance de cada presupuesto.

## 3. Objetivo general

Desarrollar una aplicación web funcional, desplegada en la nube, que administre las finanzas personales de un usuario e integre dos servicios de bases de datos: Supabase (SQL) y MongoDB Atlas (NoSQL). Debe tener operaciones CRUD completas en ambos y al menos una funcionalidad que combine información de las dos bases.

## 4. Tecnologías utilizadas

| Tecnología | Uso |
|---|---|
| Next.js (App Router) + TypeScript | Framework web, frontend y backend (Server Actions / Route Handlers) |
| Tailwind CSS + shadcn/ui | Estilos y componentes de interfaz |
| Lucide React | Iconografía |
| Recharts | Gráficas del dashboard |
| Supabase (PostgreSQL, Auth, RLS) | Autenticación y datos relacionales |
| Supabase JS + Supabase SSR | Cliente de Supabase en navegador y servidor |
| MongoDB Atlas + MongoDB Node.js Driver | Datos de movimientos y presupuestos |
| Zod | Validación de datos antes de guardar |
| Vercel | Despliegue |
| GitHub | Repositorio de código |

## 5. Diagrama de arquitectura

```mermaid
flowchart LR
    U[Usuario<br/>Navegador] -->|HTTPS| V[Next.js en Vercel]

    subgraph V[Next.js en Vercel]
        UI[Interfaz<br/>React + shadcn/ui]
        SRV[Servidor<br/>Server Actions / Route Handlers<br/>validación con Zod]
        UI --> SRV
    end

    SRV -->|Supabase JS + sesión del usuario<br/>RLS| SB[(Supabase<br/>PostgreSQL<br/>Auth · accounts · categories)]
    SRV -->|MongoDB Driver<br/>MONGODB_URI solo en servidor| MG[(MongoDB Atlas<br/>transactions · budgets)]
```

_Pendiente: exportar el diagrama como imagen para el documento final._

## 6. Diseño de las bases de datos

### 6.1 Supabase (PostgreSQL)

**accounts**

| Columna | Tipo | Notas |
|---|---|---|
| id | uuid | PK, `gen_random_uuid()` |
| user_id | uuid | FK → `auth.users.id` |
| name | text | Nombre de la cuenta |
| type | text | `cash`, `debit`, `credit`, `savings` |
| initial_balance | numeric(12,2) | Saldo inicial |
| currency | text | `MXN` |
| created_at | timestamptz | `now()` |

**categories**

| Columna | Tipo | Notas |
|---|---|---|
| id | uuid | PK, `gen_random_uuid()` |
| user_id | uuid | FK → `auth.users.id` |
| name | text | Nombre de la categoría |
| type | text | `income` o `expense` |
| color | text | Color hexadecimal |
| icon | text | Nombre del ícono de Lucide |
| created_at | timestamptz | `now()` |

Ambas tablas tienen **RLS** activado: cada usuario solo puede leer, crear, editar y borrar filas donde `user_id = auth.uid()`.

_Pendiente: script SQL final (`docs/sql/supabase.sql`)._

### 6.2 MongoDB Atlas

Base de datos: `cuenzi`

**transactions**

```json
{
  "_id": "ObjectId",
  "userId": "uuid del usuario (Supabase Auth)",
  "accountId": "uuid de accounts (Supabase)",
  "categoryId": "uuid de categories (Supabase)",
  "title": "Supermercado",
  "description": "Despensa semanal",
  "type": "expense",
  "amount": 850.5,
  "date": "ISODate",
  "createdAt": "ISODate",
  "updatedAt": "ISODate"
}
```

**budgets**

```json
{
  "_id": "ObjectId",
  "userId": "uuid del usuario",
  "categoryId": "uuid de categories (Supabase)",
  "amount": 3000,
  "month": "2026-12",
  "createdAt": "ISODate",
  "updatedAt": "ISODate"
}
```

## 7. Métodos de conexión

_Pendiente. Se documentará al implementar la Etapa de conexión:_
- Supabase: `@supabase/ssr` con cookies de sesión en el servidor y la clave pública `anon`; la seguridad la aplica RLS.
- MongoDB Atlas: `MongoClient` del driver oficial con `MONGODB_URI` (cadena `mongodb+srv` con TLS), instanciado una sola vez y usado solo en el servidor.
- Variables de entorno en `.env.local` (local) y en Vercel (producción).

## 8. Integración SQL y NoSQL

**¿Por qué cada tecnología?**

- **Supabase (SQL)** guarda los datos **maestros y estables**: usuarios, cuentas y categorías. Son pocos registros, con estructura fija y reglas claras (tipos permitidos, pertenencia a un usuario). Además, Supabase ofrece autenticación y RLS integrados.
- **MongoDB (NoSQL)** guarda los datos de **alto volumen que crecen todos los días**: movimientos y presupuestos. Cada documento es independiente, se consulta por usuario y por rango de fechas, y las agregaciones de MongoDB permiten calcular totales por categoría y por mes de forma eficiente.

**¿Cómo se relacionan?**

Los documentos de MongoDB guardan `userId`, `accountId` y `categoryId`, que son los UUID de Supabase. El servidor de Next.js une ambas fuentes:

1. Consulta cuentas y categorías del usuario en Supabase.
2. El usuario registra un movimiento eligiendo una cuenta y una categoría.
3. El movimiento se guarda en MongoDB con esos identificadores.
4. El dashboard lee los movimientos de MongoDB y los cruza con Supabase para mostrar nombres, colores e íconos.
5. Calcula el balance de cada cuenta: `initial_balance` (Supabase) + ingresos − gastos (MongoDB).

_Pendiente: indicar en la interfaz qué dato viene de cada base y agregar capturas._

## 9. Seguridad

- Credenciales en variables de entorno; `.env.local` está excluido de Git y `.env.example` no contiene valores reales.
- `MONGODB_URI` no lleva prefijo `NEXT_PUBLIC_`, así que nunca llega al navegador.
- Autenticación con Supabase Auth; el servidor verifica la sesión en cada operación.
- RLS en las tablas de Supabase.
- Todas las consultas a MongoDB filtran por el `userId` de la sesión.
- Validación de entradas con Zod antes de guardar.

## 10. Evidencias del funcionamiento

Ver [`docs/evidencias/`](evidencias/). _Pendiente: insertar capturas._

## 11. Enlaces

- Repositorio de GitHub: _pendiente_
- Aplicación desplegada: _pendiente_
