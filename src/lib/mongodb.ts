import "server-only";
import { MongoClient, type Db } from "mongodb";

/**
 * Conexión a MongoDB Atlas. Solo se ejecuta en el servidor:
 * MONGODB_URI nunca llega al navegador.
 *
 * Se reutiliza un único MongoClient para no abrir una conexión nueva en cada
 * petición (en desarrollo se guarda en globalThis para sobrevivir a la recarga).
 */
const globalForMongo = globalThis as unknown as {
  _mongoClientPromise?: Promise<MongoClient>;
};

function getClientPromise(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("Falta la variable de entorno MONGODB_URI");
  }

  if (!globalForMongo._mongoClientPromise) {
    globalForMongo._mongoClientPromise = new MongoClient(uri, {
      appName: "cuenzi",
    }).connect();
  }
  return globalForMongo._mongoClientPromise;
}

export async function getDb(): Promise<Db> {
  const client = await getClientPromise();
  return client.db(process.env.MONGODB_DB ?? "Cuenzi");
}
