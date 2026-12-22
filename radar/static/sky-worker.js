import { globeSurface } from './constellation.js';

let canvas, surface;
self.onmessage = ({ data }) => {
  try {
    if (data.canvas) {
      canvas = data.canvas;
      const gl = canvas.getContext('webgl', {
        antialias: false,
        alpha: true,
        depth: true,
        stencil: false,
        powerPreference: 'low-power',
      });
      if (!gl) throw Error('WebGL unavailable');
      canvas.addEventListener('webglcontextlost', () => self.postMessage('fallback'));
      surface = globeSurface(gl);
    } else {
      if (canvas.width !== data.w || canvas.height !== data.h) {
        canvas.width = data.w;
        canvas.height = data.h;
      }
      surface.draw(data.state);
      self.postMessage('drawn');
    }
  } catch {
    self.postMessage('fallback');
  }
};
