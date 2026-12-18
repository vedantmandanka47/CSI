import { describe, it, expect, vi, beforeEach } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { apiClient } from '@/lib/api-client';
import {
  enqueueOfflineOperation,
  getAllQueuedOperations,
  quarantinePendingOperations,
  clearSyncedOperations,
  syncPendingOperations,
} from '@/lib/offline-queue';
import { AttendanceMethod, type AttendanceSyncOperationInput } from '@csi/shared';
const scan = () => ({
  session_id: crypto.randomUUID(),
  client_uuid: crypto.randomUUID(),
  method: AttendanceMethod.QR_SCAN,
  payload: 'csi_pass.fixture.signature',
  client_marked_at: new Date().toISOString(),
});
describe('Offline attendance queue', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubGlobal('window', { indexedDB: new IDBFactory() });
  });
  it('quarantines only the departing operator and strips credentials', async () => {
    await enqueueOfflineOperation('a', scan());
    await enqueueOfflineOperation('b', scan());
    await quarantinePendingOperations('a');
    expect(await getAllQueuedOperations('a')).toMatchObject([{ queue_status: 'quarantined', payload: '' }]);
    expect(await getAllQueuedOperations('b')).toMatchObject([{ queue_status: 'pending' }]);
  });
  it('atomically rejects duplicate scans and isolates operators', async () => {
    const item = scan();
    const added = await Promise.all([
      enqueueOfflineOperation('a', item),
      enqueueOfflineOperation('a', { ...item, client_uuid: crypto.randomUUID() }),
    ]);
    expect(added.sort()).toEqual([false, true]);
    expect(await getAllQueuedOperations('a')).toHaveLength(1);
    expect(await getAllQueuedOperations('b')).toEqual([]);
  });
  it('preserves the original request ID after network failure and scrubs resolved payloads', async () => {
    const item = scan();
    await enqueueOfflineOperation('a', item);
    const post = vi
      .spyOn(apiClient, 'post')
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockResolvedValueOnce({
        data: {
          synced_count: 1,
          conflict_count: 0,
          rejected_count: 0,
          results: [{ client_uuid: item.client_uuid, status: 'verified', message: 'ok' }],
        },
      });
    await expect(syncPendingOperations('a')).rejects.toThrow('offline');
    expect((await getAllQueuedOperations('a'))[0]).toMatchObject({
      ...item,
      queue_status: 'pending',
    });
    await Promise.all([syncPendingOperations('a'), syncPendingOperations('a')]);
    expect(post).toHaveBeenCalledTimes(2);
    expect(post).toHaveBeenLastCalledWith('/attendance/sync', { operations: [item] });
    expect((await getAllQueuedOperations('a'))[0]).toMatchObject({
      queue_status: 'synced',
      payload: '',
    });
    await clearSyncedOperations('a');
    expect(await getAllQueuedOperations('a')).toEqual([]);
  });
  it('splits requests at the API limit and preserves conflicts and rejections for review', async () => {
    for (let i = 0; i < 101; i++) await enqueueOfflineOperation('a', scan());
    const post = vi.spyOn(apiClient, 'post').mockImplementation(async (_path, body) => {
      const { operations } = body as { operations: AttendanceSyncOperationInput[] };
      return {
        data: {
          synced_count: 0,
          rejected_count: 1,
          conflict_count: operations.length - 1,
          results: operations.map((op, i) => ({
            client_uuid: op.client_uuid,
            status: i ? 'flagged_conflict' : 'rejected',
            message: 'review',
          })),
        },
      };
    });
    const result = await syncPendingOperations('a');
    expect(post).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({ rejected_count: 2, conflict_count: 99 });
    await clearSyncedOperations('a');
    expect(await getAllQueuedOperations('a')).toHaveLength(101);
  });
});
