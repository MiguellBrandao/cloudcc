// Dictation: hands the microphone's samples to the page (lib/dictation.ts). A file of its own, not a blob: URL, so the
// page's Content-Security-Policy can stay at script-src 'self'.
class P extends AudioWorkletProcessor {
  process(i) {
    const c = i[0] && i[0][0];
    if (c) this.port.postMessage(c.slice(0));
    return true;
  }
}
registerProcessor('cloudcc-mic', P);
