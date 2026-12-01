// Node modules the browser edition never reaches (spawning programs, streaming files, reading .evtx).
const no = (what) => () => { throw new Error(what + ' is not available in the browser'); };
export const spawn = no('Running programs');
export const createInterface = no('Reading files line by line');
export const fileURLToPath = (u) => new URL(u).pathname;
export const pathToFileURL = (p) => new URL(p, location.href);
export class StringDecoder { constructor(e) { this.d = new TextDecoder(e === 'utf16le' ? 'utf-16le' : 'utf-8'); } write(b) { return this.d.decode(b, { stream: true }); } end() { return this.d.decode(); } }
export const runInNewContext = no('node:vm');
export const createGunzip = no('Streaming gunzip');
export const createInflateRaw = no('Streaming inflate');
export default { spawn, createInterface, fileURLToPath, pathToFileURL, StringDecoder, runInNewContext, createGunzip, createInflateRaw };
