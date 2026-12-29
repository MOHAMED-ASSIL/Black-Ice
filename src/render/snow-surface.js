// The snow relief texture, and the track the snake presses into it.
'use strict';

const trackCanvas = document.createElement('canvas');
const trackContext = trackCanvas.getContext('2d', { willReadFrequently: true });
const trackTexture = gl.createTexture();
trackCanvas.width = 640;
trackCanvas.height = 400;

let trackFadeTimer = 0;
let lastTrackX = null;
let lastTrackY = 0;
gl.bindTexture(gl.TEXTURE_2D, trackTexture);

for (const [k, v] of [
  [gl.TEXTURE_WRAP_S, gl.REPEAT],
  [gl.TEXTURE_WRAP_T, gl.REPEAT],
  [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
  [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
])
  gl.texParameteri(gl.TEXTURE_2D, k, v);

function pressTrack(dt) {
  // press the track where the neck passes; falling snow slowly fills it in
  const kx = trackCanvas.width / worldWidth;
  const ky = trackCanvas.height / worldHeight;
  const x = snake.x - Math.cos(snake.direction) * 30;
  const y = snake.y - Math.sin(snake.direction) * 30;
  trackContext.setTransform(1, 0, 0, 1, 0, 0);
  if ((trackFadeTimer += dt) > 0.2) {
    trackFadeTimer = 0;
    trackContext.globalCompositeOperation = 'source-over';
    trackContext.fillStyle = 'rgba(0,0,0,.022)';
    trackContext.fillRect(0, 0, trackCanvas.width, trackCanvas.height);
  }
  trackContext.globalCompositeOperation = 'lighten';
  const n = lastTrackX == null ? 1 : Math.max(1, Math.ceil(Math.hypot(x - lastTrackX, y - lastTrackY) / 3));
  for (let i = 1; i <= n; i++) {
    const u = i / n;
    const px = mod(lastTrackX == null ? x : lastTrackX + (x - lastTrackX) * u, worldWidth);
    const py = mod(lastTrackX == null ? y : lastTrackY + (y - lastTrackY) * u, worldHeight);
    const R1 = 33;
    for (const ox of [-worldWidth, 0, worldWidth])
      for (const oy of [-worldHeight, 0, worldHeight]) {
        const X = px + ox;
        const Y = py + oy;
        if (X < -R1 || Y < -R1 || X > worldWidth + R1 || Y > worldHeight + R1) continue;
        trackContext.setTransform(kx, 0, 0, ky, X * kx, Y * ky);
        const g = trackContext.createRadialGradient(0, 0, 9, 0, 0, R1);
        g.addColorStop(0, '#fff');
        g.addColorStop(0.38, '#aaa');
        g.addColorStop(0.7, '#4a4a4a');
        g.addColorStop(1, '#000');
        trackContext.fillStyle = g;
        trackContext.fillRect(-R1, -R1, R1 * 2, R1 * 2);
      }
  }
  lastTrackX = x;
  lastTrackY = y;
}

gl.useProgram(snowShader.p);
gl.uniform1i(snowShader.u.track, 0);
gl.uniform1i(snowShader.u.base, 1);

const snowTexture = gl.createTexture();
const snowFramebuffer = gl.createFramebuffer();
function bakeSnow() {
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, snowTexture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, k, gl.MIRRORED_REPEAT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, snowFramebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, snowTexture, 0);
  gl.useProgram(snowBakeShader.p);
  gl.bindVertexArray(quadMesh.v);
  gl.uniform2f(snowBakeShader.u.world, worldWidth, worldHeight);
  gl.disable(gl.BLEND);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.enable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.activeTexture(gl.TEXTURE0);
}
