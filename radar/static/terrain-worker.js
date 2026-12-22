// One offscreen canvas per mounted landscape. Only the latest requested camera
// is retained by the caller while this worker renders a frame.
import { landscapeRenderer } from './terrain.js';
let renderer, site;
self.onmessage = ({ data }) => {
  try {
    if (data.type === 'init') {
      data.canvas.addEventListener('webglcontextlost', () => self.postMessage({ type: 'fallback' }));
      renderer = landscapeRenderer(data.canvas);
    } else if (data.type === 'site') {
      site = data.site.meta.id;
      renderer.setSite(data.site);
    } else if (data.type === 'paint') {
      renderer.resize(data.width, data.height);
      const passes = renderer.draw(data.time, data.view, data.night);
      self.postMessage({ type: 'rendered', site, passes });
    }
  } catch {
    self.postMessage({ type: 'fallback' });
  }
};
