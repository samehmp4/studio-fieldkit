const databaseName = 'release-desk-workspace';
const storeName = 'workspace';
const recordKey = 'current';

export function openWorkspace() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Close other Release Desk tabs and reload.'));
  });
}

export function loadWorkspace(db) {
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName).objectStore(storeName).get(recordKey);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function saveWorkspace(db, revision, workspace) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    const current = store.get(recordKey);
    let conflict;
    current.onsuccess = () => {
      if ((current.result?.revision ?? 0) !== revision) {
        conflict = new Error('Another tab saved changes. Reload this workspace before editing again.');
        transaction.abort();
        return;
      }
      store.put({ revision: revision + 1, workspace }, recordKey);
    };
    transaction.oncomplete = () => resolve(revision + 1);
    transaction.onabort = () => reject(conflict ?? transaction.error ?? new Error('The workspace could not be saved.'));
  });
}
