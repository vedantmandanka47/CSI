import {
  AttendanceSyncOperationInput,
  BatchSyncAttendanceResponse,
  BatchSyncAttendanceResponseSchema,
  AttendanceStatus,
} from '@csi/shared';
import { apiClient } from './api-client';

export interface QueuedAttendanceOperation extends AttendanceSyncOperationInput {
  operator_id: string;
  queue_status: 'pending' | 'synced' | 'conflict' | 'rejected' | 'quarantined';
  reconcile_message?: string;
  reconcile_record_id?: string;
  created_at_local: string;
  synced_at?: string;
}

const DB_NAME = 'csi_offline_attendance';
const DB_VERSION = 1;
const STORE_NAME = 'pending_operations';

/**
 * Open or initialize browser IndexedDB store.
 */
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB is not supported or running in server environment.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'client_uuid' });
        store.createIndex('queue_status', 'queue_status', { unique: false });
        store.createIndex('session_id', 'session_id', { unique: false });
        store.createIndex('client_marked_at', 'client_marked_at', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Read and mutate inside a single transaction. Only report success after commit.
async function withQueue<T>(
  operator: string,
  mode: IDBTransactionMode,
  apply: (items: QueuedAttendanceOperation[], store: IDBObjectStore) => T,
): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, mode);
      const store = tx.objectStore(STORE_NAME);
      const request = store.getAll();
      let result: T;
      request.onsuccess = () => {
        const items = request.result as QueuedAttendanceOperation[];
        try {
          result = apply(
            items.filter((item) => item.operator_id === operator),
            store,
          );
        } catch (error) {
          tx.abort();
          reject(error);
        }
      };
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error || new Error('Attendance storage unavailable'));
    });
  } finally {
    db.close();
  }
}

// Explicit operator arguments scope reads. Stop queued batches when a session changes.
let currentOperator: string | null | undefined;
export function setCurrentQueueUserId(operator: string | null) {
  currentOperator = operator;
}

export function quarantinePendingOperations(operator: string) {
  return withQueue(operator, 'readwrite', (items, store) => {
    for (const item of items) {
      if (item.queue_status !== 'pending') continue;
      item.queue_status = 'quarantined';
      item.payload = '';
      delete item.member_id;
      delete item.notes;
      item.reconcile_message = 'Signed out before sync. Check attendance and scan again if needed.';
      store.put(item);
    }
  });
}

export function enqueueOfflineOperation(operator: string, op: AttendanceSyncOperationInput) {
  return withQueue(operator, 'readwrite', (items, store) => {
    const duplicate = items.some(
      (item) =>
        item.queue_status === 'pending' &&
        item.session_id === op.session_id &&
        (item.client_uuid === op.client_uuid ||
          (op.member_id ? op.member_id === item.member_id : item.payload === op.payload)),
    );
    if (duplicate) return false;
    const item: QueuedAttendanceOperation = {
      ...op,
      operator_id: operator,
      created_at_local: new Date().toISOString(),
      queue_status: 'pending',
    };
    store.add(item);
    return true;
  });
}

export function getAllQueuedOperations(operator: string) {
  return withQueue(operator, 'readonly', (items) =>
    items.sort((a, b) => b.created_at_local.localeCompare(a.created_at_local)),
  );
}

export function clearSyncedOperations(operator: string) {
  return withQueue(operator, 'readwrite', (items, store) => {
    for (const item of items) if (item.queue_status === 'synced') store.delete(item.client_uuid);
  });
}

async function reconcile(operator: string) {
  const pending = (await getAllQueuedOperations(operator))
    .filter((item) => item.queue_status === 'pending')
    .reverse();
  if (!pending.length) return null;
  const summary: BatchSyncAttendanceResponse = {
    synced_count: 0,
    rejected_count: 0,
    conflict_count: 0,
    results: [],
  };
  while (pending.length) {
    const operations = pending
      .splice(0, 100)
      .map(({ client_uuid, session_id, member_id, method, payload, client_marked_at, notes }) => ({
        client_uuid,
        session_id,
        member_id,
        method,
        payload,
        client_marked_at,
        notes,
      }));
    if (currentOperator !== undefined && currentOperator !== operator)
      throw new Error('Attendance session changed. Sign in again.');
    const response = await apiClient.post<{ data: unknown }>('/attendance/sync', { operations });
    const data = BatchSyncAttendanceResponseSchema.parse(response.data);
    const byId = new Map(data.results.map((result) => [result.client_uuid, result]));
    if (byId.size !== operations.length || operations.some((op) => !byId.has(op.client_uuid)))
      throw new Error('Incomplete sync response');
    await withQueue(operator, 'readwrite', (items, store) => {
      for (const item of items) {
        const result = byId.get(item.client_uuid);
        if (!result || item.queue_status !== 'pending') continue;
        item.queue_status =
          result.status === AttendanceStatus.VERIFIED
            ? 'synced'
            : result.status === AttendanceStatus.FLAGGED_CONFLICT
              ? 'conflict'
              : 'rejected';
        item.reconcile_message = result.message;
        item.reconcile_record_id = result.record_id;
        item.synced_at = new Date().toISOString();
        // Resolved scans no longer need a credential on the device.
        item.payload = '';
        delete item.member_id;
        delete item.notes;
        store.put(item);
      }
    });
    summary.synced_count += data.synced_count;
    summary.rejected_count += data.rejected_count;
    summary.conflict_count += data.conflict_count;
    summary.results.push(...data.results);
  }
  return summary;
}

const running = new Map<string, Promise<BatchSyncAttendanceResponse | null>>();
export function syncPendingOperations(operator: string) {
  const existing = running.get(operator);
  if (existing) return existing;
  const job = reconcile(operator).finally(() => running.delete(operator));
  running.set(operator, job);
  return job;
}
