// ─── The skyline ───────────────────────────────────────────────────────────
// The landing photograph drawn in WebGL, with the name standing between sky and buildings.
// lights.webp holds the windows where the photograph has them, measured facade by facade: red is the
// moment each one comes on, green how bright it gets, blue the outline of the buildings (up to .7)
// and, inside it, one colour of light for the whole building (.75 to 1). Without WebGL the plain
// photograph and name stay in place.
window.startCity = async (scene, still) => {
  const canvas = scene.querySelector('canvas');
  const title = scene.querySelector('h1');
  const photo = scene.querySelector('.sky img');
  const TOUCHES = 14;

  // Per photograph: window map, waterline, moon (x, y, radius), how far it moves by night, CSS object-position.
  const VIEWS = {
    wide: { map: 'img/lights.webp', shore: .795, moon: [.3303, .3919, .0170], rise: [-.014, -.10], pos: [.5, .62] },
    tall: { map: 'img/lights-tall.webp', shore: .86, moon: [.4795, .4451, .0190], rise: [.045, -.06], pos: [.5, .5] },
  };

  const FRAG = `
    precision highp float;
    uniform vec2 res, size, pos, rise;
    uniform float night, time, shore, shown;
    uniform vec3 moon;
    uniform vec3 touch[${TOUCHES}];   // x, y in the photograph (height = 1), strength
    uniform sampler2D pic, map, word;

    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float dark(vec2 h){
      float a = 0.;
      for (int i = 0; i < ${TOUCHES}; i++) { vec2 v = h - touch[i].xy; a += touch[i].z * exp(-dot(v, v) / .0075); }
      return min(a, 1.);
    }
    float built(vec2 uv){ return min(texture2D(map, uv).b / .7, 1.); }
    vec3 lit(vec2 uv, float level){
      vec3 k = texture2D(map, uv).rgb;
      float on = smoothstep(k.r, k.r + .07, level * 1.08);
      vec3 warm = mix(vec3(1., .69, .34), vec3(1., .88, .66), clamp((k.b - .75) * 4., 0., 1.));
      return warm * k.g * on;
    }
    void main(){
      vec2 s = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / res;
      float scale = max(res.x / size.x, res.y / size.y);
      vec2 uv = s * res / (scale * size) + pos * (1. - res / (scale * size));
      float ratio = size.x / size.y;
      vec2 h = vec2(uv.x * ratio, uv.y);
      float near = dark(h);

      vec3 c = texture2D(pic, uv).rgb;
      float city = built(uv);
      vec2 home = vec2(moon.x * ratio, moon.y);              // where the photograph has the moon
      float hd = distance(h, home);
      city *= smoothstep(moon.z * 1.25, moon.z * 1.4, hd);   // the moon is no building

      // The moon climbs a little as night falls; sky from either side closes over its old place.
      float climb = smoothstep(0., 1., night);
      vec2 shift = rise * climb;
      float md = distance(h, home + shift);
      vec3 face = texture2D(pic, uv - vec2(shift.x / ratio, shift.y)).rgb;
      vec2 lu = vec2((home.x - moon.z * 1.8) / ratio, uv.y), ru = vec2((home.x + moon.z * 1.8) / ratio, uv.y);
      float side = clamp((h.x - home.x) / (moon.z * 3.6) + .5, 0., 1.);
      float lw = (1. - side) * (1. - built(lu)) + .001, rw = side * (1. - built(ru)) + .001;
      vec3 behind = (texture2D(pic, lu).rgb * lw + texture2D(pic, ru).rgb * rw) / (lw + rw);
      c = mix(c, behind, (1. - smoothstep(moon.z * 1.1, moon.z * 1.5, hd)) * smoothstep(0., .06, climb) * (1. - city));
      float level = max(night, near * (1. - smoothstep(shore, shore + .02, uv.y)));

      // Evening: first the pink goes violet, then the blue takes over.
      float dim = max(night, near * city * .62);
      vec3 tint = mix(vec3(1.), vec3(.60, .44, .62), smoothstep(0., .5, dim));
      tint = mix(tint, vec3(.105, .15, .30), smoothstep(.35, 1., dim));
      vec3 e = c * tint;
      float g = dot(c, vec3(.3, .59, .11));
      e = mix(e, vec3(.13, .19, .34) * pow(g, 1.3), smoothstep(.3, 1., dim) * city * .8);

      // A few faint stars, high up and clear of the moon.
      vec2 cell = floor(h * 30.);
      float seed = hash(cell);
      vec2 star = (cell + .15 + .7 * vec2(hash(cell + 17.), hash(cell + 41.))) / 30.;
      float sd = distance(h, star) / max(.0008, .8 / (scale * size.y));
      float shine = step(.92, seed) * exp(-sd * sd) * (.18 + .42 * hash(cell + 73.)) * (.85 + .15 * sin(time * .9 + seed * 400.));
      e += vec3(.86, .91, 1.) * shine * smoothstep(.55, 1., night) * (1. - smoothstep(.12, .55, uv.y)) * (1. - city) * smoothstep(moon.z * 1.5, moon.z * 5., md);

      // The name, behind the buildings.
      float a = texture2D(word, s).a * (1. - city) * shown;
      e = mix(e, vec3(.984, .890, .722) * mix(1., .93, night), a);

      // The moon and its glow.
      float disc = (1. - smoothstep(moon.z * .94, moon.z * 1.03, md)) * (1. - city);
      e = mix(e, face * mix(1., 1.14, night), disc);
      e += vec3(.95, .85, .66) * night * .30 * exp(-max(md - moon.z, 0.) * 26.) * (1. - city) * (1. - disc);

      if (uv.y < shore) {
        e += lit(uv, level) * mix(.75, 1., night);
      } else {
        // The river carries the lit windows as long, broken streaks.
        float d = uv.y - shore;
        vec3 r = vec3(0.);
        for (int i = 0; i < 7; i++) {
          float f = float(i);
          float y = shore - .012 - d * (.55 + f * .16) - f * .006;
          float wob = (sin(uv.y * 520. + time * 1.7 + f) + .6 * sin(uv.y * 210. - time * 1.1)) * (.0009 + d * .012);
          r += lit(vec2(uv.x + wob, y), max(night, dark(vec2((uv.x + wob) * ratio, y))));
        }
        e += r * .17 * (1. - smoothstep(0., .2, d)) * (.72 + .28 * sin(uv.y * 900. + sin(uv.x * 60.) * 2. + time * 2.));
      }
      gl_FragColor = vec4(e, 1.);
    }`;

  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) return null;
  await Promise.all([photo.decode(), document.fonts.load('400 100px "Six Caps"')]);
  const { U, texture, draw: paint } = plane(gl, FRAG, ['pic', 'map', 'word'], ['res', 'size', 'pos', 'rise', 'night', 'time', 'shore', 'shown', 'moon', 'touch']);

  let view, w = 0, h = 0, night = 0, awake = true, frame = 0, last = -9, next = 0;
  const born = performance.now();
  const now = () => (performance.now() - born) / 1000;
  const spots = Array.from({ length: TOUCHES }, () => ({ x: 0, y: 0, t: -99, p: 0 }));
  const arr = new Float32Array(TOUCHES * 3);

  const pick = async () => {
    const v = photo.currentSrc.includes('vertical') ? VIEWS.tall : VIEWS.wide;
    if (v === view) return;
    const [map] = await Promise.all([load(v.map), photo.decode()]);
    texture(0, photo);
    texture(1, map);
    gl.uniform2f(U.size, photo.naturalWidth, photo.naturalHeight);
    gl.uniform2f(U.pos, ...v.pos);
    gl.uniform2f(U.rise, ...v.rise);
    gl.uniform3f(U.moon, ...v.moon);
    gl.uniform1f(U.shore, v.shore);
    view = v;
  };

  // From a point on screen to a point in the photograph (height = 1).
  const place = (x, y) => {
    const W = photo.naturalWidth, H = photo.naturalHeight, k = Math.max(w / W, h / H);
    const u = x * w / (k * W) + view.pos[0] * (1 - w / (k * W));
    const v = y * h / (k * H) + view.pos[1] * (1 - h / (k * H));
    return [u * W / H, v];
  };
  const touch = (x, y, p) => {
    const [px, py] = place(x, y);
    Object.assign(spots[next], { x: px, y: py, t: now(), p });
    next = (next + 1) % TOUCHES;
  };

  const layout = () => {
    const box = scene.getBoundingClientRect();
    const ratio = Math.min(devicePixelRatio || 1, 1.75);
    w = canvas.width = Math.round(box.width * ratio);
    h = canvas.height = Math.round(box.height * ratio);
    gl.viewport(0, 0, w, h);
    gl.uniform2f(U.res, w, h);
    texture(2, sheet(title, box, w, h, ratio));
  };

  const draw = () => {
    const t = now();
    if (!still && night < .5 && t - last > 1.5) { // nobody around: somewhere, someone comes home
      last = t - .5 + Math.random() * .6;
      touch(.06 + Math.random() * .88, .5 + Math.random() * .2, .85);
    }
    spots.forEach((s, i) => {
      const age = t - s.t;
      arr.set([s.x, s.y, s.p * Math.min(1, age / .35) * Math.max(0, Math.min(1, (4.2 - age) / 2.6))], i * 3);
    });
    gl.uniform3fv(U.touch, arr);
    gl.uniform1f(U.time, still ? 0 : t);
    gl.uniform1f(U.night, night);
    gl.uniform1f(U.shown, still ? 1 : Math.min(1, t / 1.6));
    paint();
    frame = awake && !still ? requestAnimationFrame(draw) : 0;
  };

  await pick();
  layout();
  draw();
  scene.classList.add('drawn');
  new ResizeObserver(async () => { await pick(); layout(); if (!frame) draw(); }).observe(scene);
  canvas.addEventListener('webglcontextlost', () => { awake = false; scene.classList.remove('drawn'); });

  if (!still) {
    let px = 0, py = 0;
    scene.addEventListener('pointermove', e => {
      const b = scene.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      if (Math.hypot(x - px, y - py) < .03) return;
      px = x; py = y; last = now() + 1;
      touch(x, y, 1);
    });
    scene.addEventListener('pointerdown', e => {
      const b = scene.getBoundingClientRect();
      touch((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height, 1);
    });
  }
  return {
    night: v => { night = v; if (still) draw(); },
    wake: on => { if (on === awake) return; awake = on; if (on && !frame) draw(); },
  };
};
