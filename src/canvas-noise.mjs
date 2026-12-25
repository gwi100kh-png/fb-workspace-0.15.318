function mix(id) {
  let h = 2166136261;
  const s = String(id || 'profile');
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const WIN_GPUS = [
  ['Google Inc. (NVIDIA)', 'ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 Direct3D11 vs_5_0 ps_5_0, D3D11)'],
  ['Google Inc. (NVIDIA)', 'ANGLE (NVIDIA, NVIDIA GeForce GTX 1660 SUPER Direct3D11 vs_5_0 ps_5_0, D3D11)'],
  ['Google Inc. (NVIDIA)', 'ANGLE (NVIDIA, NVIDIA GeForce RTX 2060 Direct3D11 vs_5_0 ps_5_0, D3D11)'],
  ['Google Inc. (NVIDIA)', 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)'],
  ['Google Inc. (Intel)', 'ANGLE (Intel, Intel(R) UHD Graphics 630 Direct3D11 vs_5_0 ps_5_0, D3D11)'],
  ['Google Inc. (Intel)', 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)'],
];
const MAC_GPUS = [
  ['Google Inc. (Apple)', 'ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)'],
  ['Google Inc. (Apple)', 'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)'],
  ['Google Inc. (Apple)', 'ANGLE (Apple, ANGLE Metal Renderer: Apple M3, Unspecified Version)'],
  ['Google Inc. (ATI Technologies Inc.)', 'ANGLE (AMD, AMD Radeon Pro 5500M OpenGL Engine, OpenGL 4.1)'],
];
const CORES = [4, 8, 8, 12, 16];
const MEMORY = [4, 8, 8, 16];
export function canvasWebglNoiseScript(platform, profileId) {
  const n = mix(profileId);
  const mac = platform === 'MacIntel';
  const gpus = mac ? MAC_GPUS : WIN_GPUS;
  const [vendor, renderer] = gpus[n % gpus.length];
  const cores = CORES[n % CORES.length];
  const memory = MEMORY[(n >>> 8) % MEMORY.length];
  const battery = (72 + (n % 20)) / 100;
  return `(function(){
  try {
    if (window.__fwNoise) return;
    window.__fwNoise = 1;
    const seed = ${n};
    const vendor = ${JSON.stringify(vendor)};
    const renderer = ${JSON.stringify(renderer)};
    const cores = ${cores};
    const memory = ${memory};
    const battery = ${battery};
    const shift = (i) => { let x = Math.imul(seed ^ i, 374761393); x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) & 7) - 3; };
    const tagged = new WeakMap();
    const nativeToString = Function.prototype.toString;
    const mark = (fn, name) => { try { tagged.set(fn, 'function ' + name + '() { [native code] }'); } catch (_) {} return fn; };
    Function.prototype.toString = mark(function toString() {
      if (tagged.has(this)) return tagged.get(this);
      return nativeToString.call(this);
    }, 'toString');
    const shown = (canvas) => !!(canvas && canvas.isConnected && (canvas.width > 300 || canvas.height > 200));
    const origToDataURL = HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toDataURL = mark(function toDataURL(...args) {
      try {
        if (!shown(this) && this.width > 0 && this.height > 0 && this.width < 2500 && this.height < 2500) {
          const tmp = document.createElement('canvas'); tmp.width = this.width; tmp.height = this.height;
          const tctx = tmp.getContext('2d');
          if (tctx) {
            tctx.drawImage(this, 0, 0);
            const w = Math.min(this.width, 40), h = Math.min(this.height, 40);
            const img = tctx.getImageData(0, 0, w, h);
            for (let i = 0; i < img.data.length; i += 7) img.data[i] = Math.max(0, Math.min(255, img.data[i] + shift(i)));
            tctx.putImageData(img, 0, 0);
            return origToDataURL.apply(tmp, args);
          }
        }
      } catch (_) {}
      return origToDataURL.apply(this, args);
    }, 'toDataURL');
    const origGet = CanvasRenderingContext2D.prototype.getImageData;
    CanvasRenderingContext2D.prototype.getImageData = mark(function getImageData(...args) {
      const data = origGet.apply(this, args);
      try {
        if (shown(this.canvas)) return data;
        const copy = new ImageData(new Uint8ClampedArray(data.data), data.width, data.height);
        for (let i = 0; i < copy.data.length; i += 19) copy.data[i] = Math.max(0, Math.min(255, copy.data[i] + shift(i + 3)));
        return copy;
      } catch (_) {}
      return data;
    }, 'getImageData');
    const patchGL = (proto) => {
      if (!proto) return;
      if (proto.getParameter) {
        const orig = proto.getParameter;
        proto.getParameter = mark(function getParameter(p) {
          if (p === 37445) return vendor;
          if (p === 37446) return renderer;
          return orig.apply(this, arguments);
        }, 'getParameter');
      }
      if (proto.readPixels) {
        const origRead = proto.readPixels;
        proto.readPixels = mark(function readPixels(x, y, w, h, format, type, pixels) {
          const result = origRead.apply(this, arguments);
          try {
            if (shown(this.canvas) || !pixels || !pixels.length) return result;
            const limit = Math.min(pixels.length, 128);
            for (let i = 0; i < limit; i += 4) {
              const v = pixels[i] + shift(i + 11);
              pixels[i] = v < 0 ? 0 : v > 255 ? 255 : v;
            }
          } catch (_) {}
          return result;
        }, 'readPixels');
      }
    };
    patchGL(WebGLRenderingContext.prototype);
    if (typeof WebGL2RenderingContext !== 'undefined') patchGL(WebGL2RenderingContext.prototype);
    if (typeof OfflineAudioContext !== 'undefined') {
      const origStart = OfflineAudioContext.prototype.startRendering;
      OfflineAudioContext.prototype.startRendering = mark(function startRendering() {
        return Promise.resolve(origStart.apply(this, arguments)).then((buf) => {
          try {
            const data = buf.getChannelData(0);
            for (let i = 0; i < data.length; i += 100) data[i] = data[i] + shift(i) * 0.0000001;
          } catch (_) {}
          return buf;
        });
      }, 'startRendering');
    }
    if (typeof RTCPeerConnection !== 'undefined') {
      const local = (value) => typeof value === 'string' && / typ host(?: |$)/i.test(value);
      const proto = RTCPeerConnection.prototype;
      const origAdd = proto.addEventListener;
      proto.addEventListener = mark(function addEventListener(type, fn, opts) {
        if (type === 'icecandidate' && typeof fn === 'function') {
          const wrapped = function(ev) {
            if (ev && ev.candidate && local(ev.candidate.candidate)) return;
            return fn.apply(this, arguments);
          };
          return origAdd.call(this, type, wrapped, opts);
        }
        return origAdd.apply(this, arguments);
      }, 'addEventListener');
      const ice = Object.getOwnPropertyDescriptor(proto, 'onicecandidate');
      if (ice && ice.set && ice.get) {
        Object.defineProperty(proto, 'onicecandidate', {
          configurable: true,
          enumerable: ice.enumerable,
          get() { return ice.get.call(this); },
          set(fn) {
            const wrapped = typeof fn === 'function' ? function(ev) {
              if (ev && ev.candidate && local(ev.candidate.candidate)) return;
              return fn.apply(this, arguments);
            } : fn;
            return ice.set.call(this, wrapped);
          }
        });
      }
    }
    if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
      const hex = (k) => { let x = Math.imul(seed ^ k, 2246822507); x ^= x >>> 16; return (x >>> 0).toString(16).padStart(8, '0'); };
      const id = (k) => hex(k) + hex(k + 17) + hex(k + 29) + hex(k + 41);
      navigator.mediaDevices.enumerateDevices = mark(function enumerateDevices() {
        const group = id(1);
        return Promise.resolve([
          { kind: 'audioinput', deviceId: id(2), groupId: group, label: '' },
          { kind: 'videoinput', deviceId: id(3), groupId: group, label: '' },
          { kind: 'audiooutput', deviceId: id(4), groupId: group, label: '' }
        ]);
      }, 'enumerateDevices');
    }
    try {
      navigator.getBattery = mark(function getBattery() {
        return Promise.resolve({ charging: true, chargingTime: 0, dischargingTime: Infinity, level: battery, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; } });
      }, 'getBattery');
    } catch (_) {}
    try { Object.defineProperty(navigator, 'webdriver', { get: () => false, configurable: true }); } catch (_) {}
    try { Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => cores, configurable: true }); } catch (_) {}
    try { Object.defineProperty(navigator, 'deviceMemory', { get: () => memory, configurable: true }); } catch (_) {}
  } catch (_) {}
})();`;
}
