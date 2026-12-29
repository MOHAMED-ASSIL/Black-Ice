// Vertex buffers and fixed WebGL state.
'use strict';

const snakeMesh = createMesh(snakeShader, 7, [
  ['pos', 2],
  ['V', 1],
  ['S', 1],
  ['T', 2],
  ['w', 1],
]);
const dotMesh = createMesh(dotShader, 6, [
  ['a', 4],
  ['k', 2],
]);
const quadMesh = createMesh(glowShader, 2, [['c', 2]]);
for (const pr of [snowBakeShader, snowShader, fishShader, stormShader, visitorShader]) {
  gl.bindAttribLocation(pr.p, gl.getAttribLocation(glowShader.p, 'c'), 'c');
  gl.linkProgram(pr.p);
  for (const k in pr.u) pr.u[k] = gl.getUniformLocation(pr.p, k);
}

gl.bindBuffer(gl.ARRAY_BUFFER, quadMesh.b);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
gl.enable(gl.BLEND);
gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
gl.clearColor(0, 0, 0, 1);
