// Shared by the two moving photographs: a full-screen shader, and a title drawn as a texture.
const plane = (gl, frag, samplers, uniforms) => {
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }'], [gl.FRAGMENT_SHADER, frag]]) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    gl.attachShader(prog, sh);
  }
  gl.bindAttribLocation(prog, 0, 'a');
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  samplers.forEach((name, unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.uniform1i(gl.getUniformLocation(prog, name), unit);
  });
  return {
    U: Object.fromEntries(uniforms.map(n => [n, gl.getUniformLocation(prog, n)])),
    // Throws if the browser treats a file:// image as foreign; the still photograph then stays.
    texture: (unit, source) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); },
    draw: () => gl.drawArrays(gl.TRIANGLES, 0, 3),
  };
};

// Draws each <span> of a heading exactly where the page has it, white on clear.
const sheet = (title, box, w, h, ratio) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const css = getComputedStyle(title);
  ctx.font = `400 ${parseFloat(css.fontSize)}px "Six Caps"`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = css.letterSpacing;
  ctx.fillStyle = '#fff';
  for (const span of title.children) {
    const r = span.getBoundingClientRect();
    const m = ctx.measureText(span.textContent);
    const asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
    ctx.setTransform(ratio, 0, 0, ratio * r.height / span.offsetHeight, (r.left - box.left) * ratio, (r.top - box.top) * ratio);
    ctx.fillText(span.textContent, 0, span.offsetHeight / 2 + (asc - desc) / 2);
  }
  return c;
};
