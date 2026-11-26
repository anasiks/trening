/* Warstwa danych – IndexedDB */
'use strict';

const DB = (() => {
  const NAME = 'trening-db';
  const VERSION = 1;
  const DATA_STORES = ['exercises', 'workouts', 'sessions'];
  let dbPromise = null;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const r = indexedDB.open(NAME, VERSION);
      r.onupgradeneeded = () => {
        const db = r.result;
        for (const s of DATA_STORES) {
          if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
      };
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    return dbPromise;
  }

  const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const done = (t) => new Promise((res, rej) => { t.oncomplete = () => res(); t.onerror = t.onabort = () => rej(t.error); });

  async function all(store) {
    const db = await open();
    return req(db.transaction(store).objectStore(store).getAll());
  }
  async function get(store, id) {
    const db = await open();
    return req(db.transaction(store).objectStore(store).get(id));
  }
  async function put(store, obj) {
    const db = await open();
    const t = db.transaction(store, 'readwrite');
    t.objectStore(store).put(obj);
    await done(t);
    return obj;
  }
  async function putMany(store, list) {
    const db = await open();
    const t = db.transaction(store, 'readwrite');
    const os = t.objectStore(store);
    for (const o of list) os.put(o);
    await done(t);
  }
  async function del(store, id) {
    const db = await open();
    const t = db.transaction(store, 'readwrite');
    t.objectStore(store).delete(id);
    await done(t);
  }
  async function getMeta(key) {
    const row = await get('meta', key);
    return row ? row.value : undefined;
  }
  function setMeta(key, value) {
    return put('meta', { key, value });
  }

  async function exportAll() {
    const [exercises, workouts, sessions] = await Promise.all(DATA_STORES.map(all));
    return { app: 'trening', format: 1, exportedAt: new Date().toISOString(), exercises, workouts, sessions };
  }

  /* Zastępuje wszystkie dane zawartością kopii (w jednej transakcji). */
  async function importAll(data) {
    const db = await open();
    const t = db.transaction(DATA_STORES, 'readwrite');
    for (const s of DATA_STORES) {
      const os = t.objectStore(s);
      os.clear();
      for (const o of data[s]) os.put(o);
    }
    await done(t);
  }

  async function clearAll() {
    const db = await open();
    const t = db.transaction(DATA_STORES, 'readwrite');
    for (const s of DATA_STORES) t.objectStore(s).clear();
    await done(t);
  }

  return { all, get, put, putMany, del, getMeta, setMeta, exportAll, importAll, clearAll };
})();
