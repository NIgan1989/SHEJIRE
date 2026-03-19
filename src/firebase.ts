import { createClient } from '@supabase/supabase-js';

const env = (import.meta as any).env || {};
const supabaseUrl = env.VITE_SUPABASE_URL || env.SUPABASE_URL;
const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY;

export const DEMO_MODE = !supabaseUrl || !supabaseAnonKey;

if (DEMO_MODE) {
  console.warn('Supabase credentials are missing. Running in demo mode with local-only data.');
}

export const supabase = DEMO_MODE
  ? (null as unknown as ReturnType<typeof createClient>)
  : createClient(supabaseUrl, supabaseAnonKey);
export const db = { provider: 'supabase' } as const;

export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
  isAnonymous: boolean;
  tenantId: string | null;
  providerData: {
    providerId: string;
    displayName: string | null;
    email: string | null;
    photoURL: string | null;
  }[];
}

const mapAuthUser = (source: any): User => ({
  uid: source.id,
  email: source.email ?? null,
  displayName: source.user_metadata?.full_name ?? source.user_metadata?.name ?? source.user_metadata?.display_name ?? null,
  photoURL: source.user_metadata?.avatar_url ?? source.user_metadata?.picture ?? null,
  emailVerified: !!source.email_confirmed_at,
  isAnonymous: false,
  tenantId: null,
  providerData: source.app_metadata?.providers?.map((provider: string) => ({
    providerId: provider,
    displayName: source.user_metadata?.full_name ?? source.user_metadata?.name ?? null,
    email: source.email ?? null,
    photoURL: source.user_metadata?.avatar_url ?? null
  })) || []
});

export const auth: { currentUser: User | null } = {
  currentUser: null
};

export class GoogleAuthProvider {
  providerId = 'google';
}

export async function signInWithPopup(_auth: typeof auth, _provider: GoogleAuthProvider) {
  if (DEMO_MODE) {
    console.warn('Demo mode: signInWithPopup is a no-op');
    return { data: null, error: null };
  }
  const result = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin
    }
  });
  if (result.error) {
    throw result.error;
  }
  return result;
}

export async function signOut(_auth: typeof auth) {
  if (DEMO_MODE) {
    auth.currentUser = null;
    return { error: null };
  }
  const result = await supabase.auth.signOut();
  auth.currentUser = null;
  return result;
}

export function onAuthStateChanged(_auth: typeof auth, callback: (user: User | null) => void) {
  if (DEMO_MODE) {
    callback(null);
    return () => {};
  }
  supabase.auth.getUser().then(({ data }) => {
    auth.currentUser = data.user ? mapAuthUser(data.user) : null;
    callback(auth.currentUser);
  });

  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    auth.currentUser = session?.user ? mapAuthUser(session.user) : null;
    callback(auth.currentUser);
  });

  return () => data.subscription.unsubscribe();
}

type FirestoreCollectionRef = {
  kind: 'collection';
  path: string;
};

type FirestoreDocRef = {
  kind: 'doc';
  path: string;
  collectionPath: string;
  id: string;
};

type WhereConstraint = {
  kind: 'where';
  field: string;
  op: '==' | 'array-contains';
  value: any;
};

type OrderConstraint = {
  kind: 'orderBy';
  field: string;
  direction: 'asc' | 'desc';
};

type LimitConstraint = {
  kind: 'limit';
  count: number;
};

type FirestoreConstraint = WhereConstraint | OrderConstraint | LimitConstraint;

type FirestoreQuery = {
  kind: 'query';
  path: string;
  constraints: FirestoreConstraint[];
};

type IncrementValue = {
  __operation: 'increment';
  by: number;
};

const createId = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

const isObject = (value: unknown): value is Record<string, any> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const sanitizePayload = (value: any): any => {
  if (Array.isArray(value)) {
    return value.map(sanitizePayload);
  }
  if (isObject(value)) {
    return Object.entries(value).reduce((acc, [key, val]) => {
      if (typeof val !== 'undefined') {
        acc[key] = sanitizePayload(val);
      }
      return acc;
    }, {} as Record<string, any>);
  }
  return value;
};

const getByPath = (obj: Record<string, any>, path: string) =>
  path.split('.').reduce<any>((acc, key) => (typeof acc === 'undefined' || acc === null ? undefined : acc[key]), obj);

const setByPath = (obj: Record<string, any>, path: string, value: any) => {
  const keys = path.split('.');
  let current: Record<string, any> = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (!isObject(current[key])) {
      current[key] = {};
    }
    current = current[key];
  }
  current[keys[keys.length - 1]] = value;
};

const resolveCollectionTarget = (path: string) => {
  const parts = path.split('/').filter(Boolean);
  if (parts.length === 1) {
    return { table: parts[0], fixedData: {} as Record<string, any>, fixedWheres: [] as WhereConstraint[] };
  }
  if (parts.length === 3 && parts[0] === 'conversations' && parts[2] === 'messages') {
    return {
      table: 'messages',
      fixedData: { conversationId: parts[1] },
      fixedWheres: [{ kind: 'where', field: 'conversationId', op: '==', value: parts[1] }]
    };
  }
  throw new Error(`Unsupported collection path: ${path}`);
};

const buildQuery = (path: string, constraints: FirestoreConstraint[]) => {
  const target = resolveCollectionTarget(path);
  const allWheres = [...target.fixedWheres, ...constraints.filter((c): c is WhereConstraint => c.kind === 'where')];
  const order = constraints.find((c): c is OrderConstraint => c.kind === 'orderBy');
  const limitConstraint = constraints.find((c): c is LimitConstraint => c.kind === 'limit');
  return { target, allWheres, order, limitConstraint };
};

const rowToDoc = (row: Record<string, any>) => ({
  id: String(row.id),
  data: () => {
    const copy = { ...row };
    delete copy.id;
    return copy;
  }
});

export function collection(_db: unknown, path: string): FirestoreCollectionRef {
  return { kind: 'collection', path };
}

export function doc(parent: FirestoreCollectionRef): FirestoreDocRef;
export function doc(parent: FirestoreCollectionRef, id: string): FirestoreDocRef;
export function doc(_db: unknown, path: string): FirestoreDocRef;
export function doc(_db: unknown, path: string, id: string): FirestoreDocRef;
export function doc(arg1: any, arg2?: string, arg3?: string): FirestoreDocRef {
  if (arg1?.kind === 'collection') {
    const id = arg2 || createId();
    return {
      kind: 'doc',
      collectionPath: arg1.path,
      id,
      path: `${arg1.path}/${id}`
    };
  }

  const collectionPath = arg2 as string;
  const id = arg3 || createId();
  return {
    kind: 'doc',
    collectionPath,
    id,
    path: `${collectionPath}/${id}`
  };
}

export function where(field: string, op: '==' | 'array-contains', value: any): WhereConstraint {
  return { kind: 'where', field, op, value };
}

export function orderBy(field: string, direction: 'asc' | 'desc' = 'asc'): OrderConstraint {
  return { kind: 'orderBy', field, direction };
}

export function limit(count: number): LimitConstraint {
  return { kind: 'limit', count };
}

export function query(collectionRef: FirestoreCollectionRef, ...constraints: FirestoreConstraint[]): FirestoreQuery {
  return { kind: 'query', path: collectionRef.path, constraints };
}

export function increment(by: number): IncrementValue {
  return { __operation: 'increment', by };
}

export function serverTimestamp() {
  return Date.now();
}

type ArrayUnionValue = {
  __operation: 'arrayUnion';
  elements: any[];
};

type ArrayRemoveValue = {
  __operation: 'arrayRemove';
  elements: any[];
};

export function arrayUnion(...elements: any[]): ArrayUnionValue {
  return { __operation: 'arrayUnion', elements };
}

export function arrayRemove(...elements: any[]): ArrayRemoveValue {
  return { __operation: 'arrayRemove', elements };
}

const applyTransforms = (input: any): any => {
  if (Array.isArray(input)) {
    return input.map(applyTransforms);
  }
  if (isObject(input)) {
    if ((input as IncrementValue).__operation === 'increment') {
      return input;
    }
    if ((input as ArrayUnionValue).__operation === 'arrayUnion') {
      return input;
    }
    if ((input as ArrayRemoveValue).__operation === 'arrayRemove') {
      return input;
    }
    return Object.entries(input).reduce((acc, [key, value]) => {
      acc[key] = applyTransforms(value);
      return acc;
    }, {} as Record<string, any>);
  }
  return input;
};

export async function getDocs(source: FirestoreCollectionRef | FirestoreQuery) {
  if (DEMO_MODE) {
    return { docs: [], empty: true, forEach: () => {} };
  }
  const querySource = source.kind === 'query' ? source : query(source);
  const { target, allWheres, order, limitConstraint } = buildQuery(querySource.path, querySource.constraints);

  let request: any = supabase.from(target.table).select('*');

  for (const constraint of allWheres) {
    if (constraint.op === '==') {
      request = request.eq(constraint.field, constraint.value);
    } else {
      request = request.contains(constraint.field, [constraint.value]);
    }
  }

  if (order) {
    request = request.order(order.field, { ascending: order.direction !== 'desc' });
  }

  if (limitConstraint) {
    request = request.limit(limitConstraint.count);
  }

  const { data, error } = await request;
  if (error) throw error;

  const rows = (data || []) as Record<string, any>[];
  const docs = rows.map(rowToDoc);

  return {
    docs,
    empty: docs.length === 0,
    forEach: (fn: (docSnap: { id: string; data: () => any }) => void) => docs.forEach(fn)
  };
}

export async function getDoc(docRef: FirestoreDocRef) {
  if (DEMO_MODE) {
    return { exists: () => false, data: () => undefined };
  }
  const target = resolveCollectionTarget(docRef.collectionPath);
  let request: any = supabase.from(target.table).select('*').eq('id', docRef.id);

  for (const fixed of target.fixedWheres) {
    request = fixed.op === '==' ? request.eq(fixed.field, fixed.value) : request.contains(fixed.field, [fixed.value]);
  }

  const { data, error } = await request.maybeSingle();
  if (error) throw error;

  return {
    exists: () => !!data,
    data: () => {
      if (!data) return undefined;
      const row = { ...(data as Record<string, any>) };
      delete row.id;
      return row;
    }
  };
}

export const getDocFromServer = getDoc;

export async function addDoc(collectionRef: FirestoreCollectionRef, data: Record<string, any>) {
  if (DEMO_MODE) {
    return { id: createId() };
  }
  const target = resolveCollectionTarget(collectionRef.path);
  const payload = sanitizePayload(applyTransforms({ id: createId(), ...target.fixedData, ...data }));
  const { data: inserted, error } = await supabase.from(target.table).insert(payload).select('id').single();
  if (error) throw error;
  return { id: String(inserted?.id || payload.id) };
}

export async function setDoc(docRef: FirestoreDocRef, data: Record<string, any>, _options?: { merge?: boolean }) {
  if (DEMO_MODE) return;
  const target = resolveCollectionTarget(docRef.collectionPath);
  const payload = sanitizePayload(applyTransforms({ id: docRef.id, ...target.fixedData, ...data }));
  const { error } = await supabase.from(target.table).upsert(payload, { onConflict: 'id' });
  if (error) throw error;
}

export async function updateDoc(docRef: FirestoreDocRef, patch: Record<string, any>) {
  if (DEMO_MODE) return;
  const currentSnap = await getDoc(docRef);
  if (!currentSnap.exists()) {
    throw new Error(`Document does not exist: ${docRef.path}`);
  }

  const current = currentSnap.data() || {};
  const updated = structuredClone(current);
  const changedRoots = new Set<string>();

  for (const [key, rawValue] of Object.entries(patch)) {
    const value = applyTransforms(rawValue);
    const rootKey = key.split('.')[0];
    changedRoots.add(rootKey);

    if (isObject(value) && (value as IncrementValue).__operation === 'increment') {
      const currentValue = Number(getByPath(updated, key) || 0);
      setByPath(updated, key, currentValue + (value as IncrementValue).by);
      continue;
    }

    if (isObject(value) && (value as ArrayUnionValue).__operation === 'arrayUnion') {
      const currentArr = Array.isArray(getByPath(updated, key)) ? getByPath(updated, key) : [];
      const newElements = (value as ArrayUnionValue).elements.filter((el: any) => !currentArr.includes(el));
      setByPath(updated, key, [...currentArr, ...newElements]);
      continue;
    }

    if (isObject(value) && (value as ArrayRemoveValue).__operation === 'arrayRemove') {
      const currentArr = Array.isArray(getByPath(updated, key)) ? getByPath(updated, key) : [];
      setByPath(updated, key, currentArr.filter((el: any) => !(value as ArrayRemoveValue).elements.includes(el)));
      continue;
    }

    if (key.includes('.')) {
      setByPath(updated, key, value);
      continue;
    }

    (updated as Record<string, any>)[key] = value;
  }

  const payload: Record<string, any> = {};
  for (const root of changedRoots) {
    payload[root] = (updated as Record<string, any>)[root];
  }

  const target = resolveCollectionTarget(docRef.collectionPath);
  let request: any = supabase.from(target.table).update(sanitizePayload(payload)).eq('id', docRef.id);
  for (const fixed of target.fixedWheres) {
    request = fixed.op === '==' ? request.eq(fixed.field, fixed.value) : request.contains(fixed.field, [fixed.value]);
  }

  const { error } = await request;
  if (error) throw error;
}

export async function deleteDoc(docRef: FirestoreDocRef) {
  if (DEMO_MODE) return;
  const target = resolveCollectionTarget(docRef.collectionPath);
  let request: any = supabase.from(target.table).delete().eq('id', docRef.id);
  for (const fixed of target.fixedWheres) {
    request = fixed.op === '==' ? request.eq(fixed.field, fixed.value) : request.contains(fixed.field, [fixed.value]);
  }
  const { error } = await request;
  if (error) throw error;
}

export function onSnapshot(
  source: FirestoreCollectionRef | FirestoreQuery,
  onNext: (snapshot: { docs: { id: string; data: () => any }[]; empty: boolean; forEach: (fn: (docSnap: { id: string; data: () => any }) => void) => void }) => void,
  onError?: (error: unknown) => void
) {
  let cancelled = false;

  const run = async () => {
    try {
      const snapshot = await getDocs(source);
      if (!cancelled) onNext(snapshot);
    } catch (error) {
      if (!cancelled && onError) onError(error);
    }
  };

  run();
  const interval = window.setInterval(run, 2000);

  return () => {
    cancelled = true;
    window.clearInterval(interval);
  };
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
