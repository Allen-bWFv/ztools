importScripts('./engine.js?v=20261218-release');
self.onmessage = function (event) {
  try {
    const x = event.data;
    self.postMessage({ result: LocCheck.analyze(x.source, x.targets, x.options) });
  } catch (error) {
    self.postMessage({ error: String(error.message || error) });
  }
};
