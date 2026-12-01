// Runs a scan in the background of the browser tab and saves the report in this browser's storage.
// The logs are read from the visitor's disk by the browser; nothing is uploaded.
import { runScan } from './scan.js';
import { saveReport } from './store.js';

self.onmessage = async ({ data }) => {
  try {
    const { files, meta } = await runScan(data, (m) => self.postMessage(m));
    await saveReport(data.id, files, meta);
    self.postMessage({ type: 'done', meta });
  } catch (e) {
    self.postMessage({ type: 'failed', error: e.message || String(e) });
  }
};
