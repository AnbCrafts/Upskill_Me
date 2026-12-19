import { closeDB, connectDB, getDB } from '../src/config/db.js';

function findLeafStage(stage) {
  if (!stage) return 'UNKNOWN';
  if (stage.inputStage) return findLeafStage(stage.inputStage);
  if (stage.shards?.[0]?.executionStages) return findLeafStage(stage.shards[0].executionStages);
  return stage.stage || 'UNKNOWN';
}

async function runExplain() {
  await connectDB();
  const collection = getDB().collection('tasks');

  const result = await collection
    .find({ status: 'todo' })
    .sort({ _id: -1 })
    .limit(20)
    .explain('executionStats');

  const stats = result.executionStats;
  const leafStage = findLeafStage(stats.executionStages);

  console.log('\n--- MongoDB Explain Summary (status = "todo", sort _id desc, limit 20) ---');
  console.log({
    scanStage: leafStage,
    executionTimeMillis: stats.executionTimeMillis,
    nReturned: stats.nReturned,
    totalKeysExamined: stats.totalKeysExamined,
    totalDocsExamined: stats.totalDocsExamined,
  });

  await closeDB();
}

runExplain().catch(async (err) => {
  console.error('Explain failed:', err);
  await closeDB();
  process.exit(1);
});
