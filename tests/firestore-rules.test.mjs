// Run with `npm run test:rules` (needs Java 21+ and the Firebase CLI).
// Uses a local emulator and a "demo-" project, so it can never reach live data.
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import {
  collection, collectionGroup, deleteDoc, doc, getDoc, getDocs, increment, setDoc, updateDoc,
} from 'firebase/firestore';

let env;
const as = (uid) => env.authenticatedContext(uid).firestore();
const me = (db, uid = 'alice') => doc(db, 'users', uid);

// Same shape handleAuth() writes in App.js
const signup = (over = {}) => ({
  email: 'someone@example.com', name: '', status: 'trial', role: 'user',
  joined: '2026-12-22', lastActive: '2026-12-22', workouts: 0,
  gymId: null, expires: null, promoCode: null, ...over,
});

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-diced',
    firestore: { rules: readFileSync(process.env.RULES_FILE || 'firestore.rules', 'utf8') },
  });
});
after(() => env?.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users/alice'), signup());
    await setDoc(doc(db, 'users/bob'), signup());
    await setDoc(doc(db, 'users/boss'), signup({ role: 'admin', status: 'admin' }));
    await setDoc(doc(db, 'users/alice/workouts/w1'), { totalReps: 10 });
    await setDoc(doc(db, 'users/alice/exercises/e1'), { name: 'Press' });
    await setDoc(doc(db, 'gyms/g1'), { name: 'Gym', equipment: [] });
  });
});

describe('sign up', () => {
  test('new user can create a trial profile', () => assertSucceeds(setDoc(me(as('new'), 'new'), signup())));
  test('promo code is allowed', () => assertSucceeds(setDoc(me(as('new'), 'new'), signup({ promoCode: 'LAUNCH25' }))));
  for (const [name, over] of Object.entries({
    'admin role': { role: 'admin' }, 'premium status': { status: 'premium' }, 'admin status': { status: 'admin' },
    'a gym': { gymId: 'g1' }, 'an expiry': { expires: '2125-01-01' }, 'an unknown field': { isAdmin: true },
  })) {
    test(`cannot start with ${name}`, () => assertFails(setDoc(me(as('new'), 'new'), signup(over))));
  }
  test('cannot leave out the role', () => {
    const { role, ...rest } = signup();
    return assertFails(setDoc(me(as('new'), 'new'), rest));
  });
  test("cannot create someone else's profile", () => assertFails(setDoc(me(as('new'), 'other'), signup())));
  test('signed-out visitor cannot create one', () =>
    assertFails(setDoc(me(env.unauthenticatedContext().firestore(), 'new'), signup())));
});

describe('own profile', () => {
  test('login update works', () =>
    assertSucceeds(updateDoc(me(as('alice')), { email: 'a@example.com', lastActive: '2026-12-23' })));
  test('finished-workout update works', () =>
    assertSucceeds(updateDoc(me(as('alice')), { workouts: increment(1), lastActive: '2026-12-23' })));
  test('name edit works', () => assertSucceeds(updateDoc(me(as('alice')), { name: 'Alice' })));
  for (const change of [{ role: 'admin' }, { status: 'premium' }, { status: 'admin' }, { gymId: 'g1' },
    { expires: '2125-01-01' }, { promoCode: 'FAMILY100' }, { isAdmin: true }]) {
    test(`cannot change ${JSON.stringify(change)}`, () => assertFails(updateDoc(me(as('alice')), change)));
  }
  test('cannot hide a role change in a normal update', () =>
    assertFails(updateDoc(me(as('alice')), { name: 'Alice', role: 'admin' })));
  test('cannot overwrite the whole profile to become admin', () =>
    assertFails(setDoc(me(as('alice')), signup({ role: 'admin' }))));
  test("cannot read or edit someone else's profile", async () => {
    await assertFails(getDoc(me(as('alice'), 'bob')));
    await assertFails(updateDoc(me(as('alice'), 'bob'), { name: 'x' }));
  });
  test('cannot list users or read all workouts', async () => {
    await assertFails(getDocs(collection(as('alice'), 'users')));
    await assertFails(getDocs(collectionGroup(as('alice'), 'workouts')));
  });
});

describe('account deletion', () => {
  test('owner can run the full in-app delete', async () => {
    const db = as('alice');
    await assertSucceeds(deleteDoc(doc(db, 'users/alice/workouts/w1')));
    await assertSucceeds(deleteDoc(doc(db, 'users/alice/exercises/e1')));
    await assertSucceeds(deleteDoc(me(db)));
  });
  test('delete then recreate cannot gain privileges', async () => {
    const db = as('alice');
    await assertSucceeds(deleteDoc(me(db)));
    await assertFails(setDoc(me(db), signup({ role: 'admin' })));
    await assertFails(setDoc(me(db), signup({ status: 'premium' })));
    await assertSucceeds(setDoc(me(db), signup()));
  });
  test("cannot delete someone else's profile", () => assertFails(deleteDoc(me(as('alice'), 'bob'))));
});

describe('admin panel', () => {
  test('can list users and read all workouts', async () => {
    await assertSucceeds(getDocs(collection(as('boss'), 'users')));
    await assertSucceeds(getDocs(collectionGroup(as('boss'), 'workouts')));
  });
  test('can change status, expiry, gym and reset a trial', async () => {
    const alice = me(as('boss'));
    await assertSucceeds(updateDoc(alice, { status: 'premium', expires: '2125-04-07' }));
    await assertSucceeds(updateDoc(alice, { gymId: 'g1' }));
    await assertSucceeds(updateDoc(alice, { workouts: 0, status: 'trial', expires: null }));
  });
});

describe('own workouts', () => {
  test('owner can save one and update its log', async () => {
    const w = doc(as('alice'), 'users/alice/workouts/w2');
    await assertSucceeds(setDoc(w, { totalReps: 5, log: [] }));
    await assertSucceeds(updateDoc(w, { log: [{ name: 'Press', weight: 50 }] }));
  });
  test('other users cannot touch them', async () => {
    await assertFails(getDoc(doc(as('bob'), 'users/alice/workouts/w1')));
    await assertFails(updateDoc(doc(as('bob'), 'users/alice/workouts/w1'), { totalReps: 1 }));
  });
});

// Documents today's behaviour: App.js tries this after a workout and swallows the error.
test('regular users cannot update gym equipment', () =>
  assertFails(updateDoc(doc(as('alice'), 'gyms/g1'), { equipment: [{ name: 'Barbell' }] })));
