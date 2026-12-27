// ─── The lake ──────────────────────────────────────────────────────────────
// Below HORIZON the picture is treated as a flat water surface seen in perspective, so
// ripples spread as true circles on it. The words are mirrored into the water and bend with it.
window.startLake = async (scene, still) => {
  const HORIZON = 0.4755; // where the shore sits in glass-lake-wide.webp
  const canvas = scene.querySelector('canvas');
  const photo = scene.querySelector('img');
  const title = scene.querySelector('h2');
  const N = 14;

  const FRAG = `
    precision highp float;
    uniform vec2 res, size;
    uniform float hor, time, calm;
    uniform vec4 drops[${N}];   // x and z on the water, birth, strength
    uniform sampler2D pic, word;

    vec2 plane(vec2 s){ float d = max(s.y - hor, .004); return vec2((s.x - .5) * res.x / res.y, 1.) * .1 / d; }

    void main(){
      vec2 s = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / res;
      float scale = max(res.x / size.x, res.y / size.y);
      vec2 off = vec2(0.);
      float glint = 0.;
      float d = s.y - hor;
      if (d > 0.) {
        vec2 p = plane(s);
        vec2 slope = vec2(0.);
        slope.y += .16 * sin(p.y * 42. + time * 1.1 + 1.7 * sin(p.x * 7. + time * .3));
        slope.x += .12 * sin(p.x * 31. - time * .8 + 1.3 * sin(p.y * 9.));
        slope *= calm;
        for (int i = 0; i < ${N}; i++) {
          float age = time - drops[i].z;
          if (drops[i].w <= 0. || age < 0. || age > 6.) continue;
          vec2 v = p - drops[i].xy;
          float r = length(v) + 1e-4;
          float f = r - age * .17;
          float w = sin(f * 95.) * exp(-abs(f) * 15.) * exp(-age * .75) * drops[i].w * smoothstep(0., .03, r);
          slope += v / r * w;
          glint += w;
        }
        float far = smoothstep(0., .12, d);
        off = slope * vec2(.016, .022) * far * (.35 + d * 1.6);
        glint *= far;
      }
      vec2 q = s + off;
      if (d > 0.) q.y = max(q.y, hor + .0015);
      vec2 uv = ((q - .5) * res) / (scale * size) + .5;
      vec3 c = texture2D(pic, uv).rgb;
      if (d > 0.) {
        float a = texture2D(word, vec2(q.x, 2. * hor - q.y)).a;
        c = mix(c, vec3(.90, .965, .98), a * .62 * (1. - smoothstep(.1, .5, d) * .45));
        c += glint * .11 * vec3(.75, .95, 1.);
      } else {
        c = mix(c, vec3(1.), texture2D(word, s).a);
      }
      gl_FragColor = vec4(c, 1.);
    }`;

  const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) return null;
  await Promise.all([photo.decode(), document.fonts.load('400 100px "Six Caps"')]);
  const { U, texture, draw: paint } = plane(gl, FRAG, ['pic', 'word'], ['res', 'size', 'hor', 'time', 'calm', 'drops']);
  texture(0, photo);
  gl.uniform2f(U.size, photo.naturalWidth, photo.naturalHeight);

  const drops = new Float32Array(N * 4);
  let next = 0, w = 0, h = 0, hor = HORIZON, last = 0, awake = false, frame = 0;
  const born = performance.now();
  const now = () => (performance.now() - born) / 1000 + 10;

  const drop = (x, y, power) => { // x, y as fractions of the scene
    const d = y - hor;
    if (d < .025) return;
    drops.set([(x - .5) * (w / h) * .1 / d, .1 / d, now(), power], next * 4);
    next = (next + 1) % N;
  };

  const layout = () => {
    const box = scene.getBoundingClientRect();
    const ratio = Math.min(devicePixelRatio || 1, 1.75);
    w = canvas.width = Math.round(box.width * ratio);
    h = canvas.height = Math.round(box.height * ratio);
    const scale = Math.max(w / photo.naturalWidth, h / photo.naturalHeight);
    hor = ((HORIZON - .5) * photo.naturalHeight * scale) / h + .5;
    gl.viewport(0, 0, w, h);
    texture(1, sheet(title, box, w, h, ratio));
    gl.uniform2f(U.res, w, h);
    gl.uniform1f(U.hor, hor);
  };

  const draw = () => {
    const t = now();
    if (!still && t - last > 2.6) { // nobody at the shore: let something fall in
      last = t - .6 + Math.random();
      drop(.18 + Math.random() * .64, hor + .1 + Math.random() * .34, .9);
    }
    gl.uniform1f(U.time, t);
    gl.uniform1f(U.calm, still ? 0 : 1);
    gl.uniform4fv(U.drops, drops);
    paint();
    frame = awake && !still ? requestAnimationFrame(draw) : 0;
  };

  layout();
  draw();
  scene.classList.add('drawn');
  new ResizeObserver(() => { layout(); if (!frame) draw(); }).observe(scene);
  canvas.addEventListener('webglcontextlost', () => { awake = false; scene.classList.remove('drawn'); });

  if (!still) {
    let px = 0, py = 0;
    const at = e => { const b = scene.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; };
    scene.addEventListener('pointermove', e => {
      const [x, y] = at(e);
      if (Math.hypot(x - px, y - py) < .045) return;
      px = x; py = y;
      last = now();
      drop(x, y, .75);
    });
    scene.addEventListener('pointerdown', e => { last = now(); drop(...at(e), 1.9); });
  }
  return { wake: on => { if (on === awake) return; awake = on; if (on && !frame) draw(); } };
};
