// Limpia, carga o cuenta la collection `tasks` de `todo_app_test`.
// Corre en un proceso de Node aparte: dentro del sandbox de Jest el driver de
// MongoDB no logra conectar ("Missing required sub-document 'driver'").
// AD-8: la URI está fija para que ningún entorno apunte a `todo_app`.
const mongoose = require('mongoose');

const TEST_MONGODB_URI = 'mongodb://localhost:27017/todo_app_test';

async function main() {
  const [command, payload] = process.argv.slice(2);
  const connection = await mongoose
    .createConnection(TEST_MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
    .asPromise();
  try {
    const tasks = connection.collection('tasks');
    if (command === 'clear') {
      await tasks.deleteMany({});
    } else if (command === 'insert') {
      const docs = JSON.parse(payload).map((doc) => ({
        title: doc.title,
        createdAt: new Date(doc.createdAt),
        updatedAt: new Date(doc.completedAt ?? doc.createdAt),
        completedAt: doc.completedAt ? new Date(doc.completedAt) : null,
      }));
      const { insertedIds } = await tasks.insertMany(docs);
      process.stdout.write(
        JSON.stringify(Object.values(insertedIds).map((id) => id.toString())),
      );
    } else if (command === 'count') {
      process.stdout.write(String(await tasks.countDocuments({})));
    } else {
      throw new Error(`Comando desconocido: ${command}`);
    }
  } finally {
    await connection.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
