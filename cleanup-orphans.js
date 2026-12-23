/**
 * Diced Fitness — Orphan Cleanup
 *
 * seed.js only ever upserts, so a doc whose row was renamed or removed from
 * EXERCISES stays live in Firestore forever. This deletes any exercise doc
 * that no longer has a matching row.
 *
 * Dry run (default — lists what would go, deletes nothing):
 *   node cleanup-orphans.js
 *
 * Actually delete:
 *   node cleanup-orphans.js --delete
 */

const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');
const { EXERCISES } = require('./seed.js');

// Importing seed.js already calls initializeApp — only init if it somehow didn't.
if (!admin.apps.length) {
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
}
const db = admin.firestore();

const APPLY = process.argv.includes('--delete');

// Same derivation seed.js uses — keep these in sync.
const docId = ex =>
  `${ex.sub}__${ex.equip}__${ex.name.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}`;

async function cleanup() {
  const expected = new Set(EXERCISES.map(docId));
  const snapshot = await db.collection('exercises').get();

  const orphans = snapshot.docs.filter(d => !expected.has(d.id));

  console.log(`In Firestore: ${snapshot.size}`);
  console.log(`In seed.js:   ${expected.size}`);
  console.log(`Orphaned:     ${orphans.length}\n`);

  if (!orphans.length) {
    console.log('Nothing to clean. ✓');
    return;
  }

  orphans.forEach(d => {
    const ex = d.data();
    console.log(`  ${ex.name || '(no name)'}  —  ${d.id}`);
  });

  if (!APPLY) {
    console.log('\nDry run. Re-run with --delete to remove these.');
    return;
  }

  console.log('');
  for (let i = 0; i < orphans.length; i += 499) {
    const batch = db.batch();
    orphans.slice(i, i + 499).forEach(d => batch.delete(d.ref));
    await batch.commit();
    console.log(`  Deleted ${Math.min(i + 499, orphans.length)} / ${orphans.length}`);
  }

  console.log('\nDone. ✓');
}

cleanup().catch(console.error).finally(() => process.exit(0));
