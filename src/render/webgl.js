// WebGL setup: the canvas, and helpers for compiling shaders and creating meshes.
'use strict';

const canvas = $('game');
const gl = canvas.getContext('webgl2', {
  alpha: false,
  antialias: true,
  powerPreference: 'high-performance',
});
if (!gl) {
  $('instructions').textContent =
    'This game needs WebGL 2, which this browser has turned off. Try a current Chrome, Edge, Firefox or Safari.';
  $('play-button').hidden = true;
  throw new Error('WebGL 2 is not available');
}

// The browser can drop the graphics after sleep or a driver restart. Loading again brings them back.
canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
canvas.addEventListener('webglcontextrestored', () => location.reload());

// Compiles a shader pair and looks up its uniforms.
const createProgram = (v, f) => {
  const p = gl.createProgram();
  for (const [t, s] of [
    [gl.VERTEX_SHADER, v],
    [gl.FRAGMENT_SHADER, f],
  ]) {
    const o = gl.createShader(t);
    gl.shaderSource(o, '#version 300 es\nprecision highp float;\n' + s);
    gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o));
    gl.attachShader(p, o);
  }
  gl.linkProgram(p);
  const u = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const n = gl.getActiveUniform(p, i).name.replace('[0]', '');
    u[n] = gl.getUniformLocation(p, n);
  }
  return { p, u };
};

// Creates a vertex buffer from a list of [attribute name, component count].
const createMesh = (pr, size, spec) => {
  const v = gl.createVertexArray();
  const b = gl.createBuffer();
  gl.bindVertexArray(v);
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  let o = 0;
  for (const [n, c] of spec) {
    const l = gl.getAttribLocation(pr.p, n);
    if (l >= 0) {
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, c, gl.FLOAT, false, size * 4, o * 4);
    }
    o += c;
  }
  return { v, b };
};
