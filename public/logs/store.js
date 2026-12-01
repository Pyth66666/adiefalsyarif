// Saved scans live in this browser's IndexedDB: one record per report file, one per scan's metadata.
// Nothing is sent anywhere. Clearing the site's data in the browser removes them.
const DB = 'logs-checker';

export function open() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { const db = r.result; db.createObjectStore('files'); db.createObjectStore('reports'); };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
const tx = async (stores, mode, fn) => {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(stores, mode);
    let out;
    Promise.resolve(fn(t)).then((v) => { out = v; });
    t.oncomplete = () => { db.close(); resolve(out); };
    t.onerror = t.onabort = () => { db.close(); reject(t.error || new Error('Browser storage failed (it may be full)')); };
  });
};
const req = (r) => new Promise((resolve, reject) => { r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });

/** Saves a finished scan: its files ({ name: text }) and its metadata. */
export const saveReport = (id, files, meta) => tx(['files', 'reports'], 'readwrite', (t) => {
  for (const [name, text] of Object.entries(files)) t.objectStore('files').put(text, id + '/' + name);
  t.objectStore('reports').put({ id, at: Date.now(), ...meta }, id);
});
export const putFile = (id, name, text) => tx(['files'], 'readwrite', (t) => { t.objectStore('files').put(text, id + '/' + name); });
export const listReports =() => tx(['reports'], 'readonly', (t) => req(t.objectStore('reports').getAll()))
  .then((all) => all.sort((a, b) => b.at - a.at));
export const getFile = (id, name) => tx(['files'], 'readonly', (t) => req(t.objectStore('files').get(id + '/' + name)));
export const getFiles = (id) => tx(['files'], 'readonly', async (t) => {
  const range = IDBKeyRange.bound(id + '/', id + '/￿');
  const [keys, vals] = await Promise.all([req(t.objectStore('files').getAllKeys(range)), req(t.objectStore('files').getAll(range))]);
  return Object.fromEntries(keys.map((k, i) => [k.slice(id.length + 1), vals[i]]));
});
export const deleteReport = (id) => tx(['files', 'reports'], 'readwrite', (t) => {
  t.objectStore('files').delete(IDBKeyRange.bound(id + '/', id + '/￿'));
  t.objectStore('reports').delete(id);
});
