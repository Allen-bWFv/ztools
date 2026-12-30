importScripts('../engine.js', './po.js');
self.onmessage = event => {
  try { self.postMessage({result:PoCheck.compare(event.data.template, event.data.target, LocCheck, event.data.options)}); }
  catch (error) { self.postMessage({error:String(error.message || error)}); }
};
