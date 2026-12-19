import { closeDB, connectDB, getDB } from '../src/config/db.js';

const TOTAL_DOCS = 100_000;
const BATCH_SIZE = 5_000;
const STATUSES = ['todo', 'in_progress', 'done'];

async function seed() {
  const start = Date.now();
  await connectDB();
  const collection = getDB().collection('tasks');

  if (process.argv.includes('--clean')) {
    await collection.deleteMany({});
    console.log('Cleared existing tasks collection.');
  }

  for (let offset = 0; offset < TOTAL_DOCS; offset += BATCH_SIZE) {
    const batch = [];
    const now = new Date();

    for (let i = 0; i < BATCH_SIZE; i += 1) {
      const idx = offset + i + 1;
      batch.push({
        title: `Benchmark Task #${idx}`,
        description: `Synthetic task ${idx} for Phase 2 performance testing`,
        status: STATUSES[idx % STATUSES.length],
        version: 1,
        createdAt: now,
        updatedAt: now,
      });
    }

    await collection.insertMany(batch, { ordered: false });
    console.log(`Inserted ${offset + BATCH_SIZE} / ${TOTAL_DOCS} tasks`);
  }

  const elapsedSec = ((Date.now() - start) / 1000).toFixed(2);
  console.log(`Seed complete in ${elapsedSec}s`);
  await closeDB();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await closeDB();
  process.exit(1);
});
