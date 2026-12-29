// Shaders for soft dots (snowflakes, sparks) and the glow around each light.
'use strict';

const dotShader = createProgram(
  `
  in vec4 a;
  in vec2 k;
  uniform vec2 world;
  uniform vec3 cam;
  uniform float px;
  uniform vec3 moon;
  uniform vec3 orb[2];
  out float al, soft;
  out vec3 col;

  void main() {
    gl_Position = vec4(a.x/world.x*2.-1., 1.-a.y/world.y*2., 0, 1);
    gl_Position.xy = gl_Position.xy*cam.z-cam.xy*(cam.z-1.);
    gl_PointSize = max(1.5, a.z*px*cam.z);
    al = a.w*min(1., a.z*px/1.5);
    soft = k.x;
    col = vec3(.80, .90, 1.)*moon;
    if (k.y == 1.) col = vec3(1., .62, .28);
    else for (int i = 0;i < 2;i++) {
      vec2 d = orb[i].xy-a.xy;
      d -= world*round(d/world);
      float g = orb[i].z/(1.+dot(d, d)*.0007);
      col += (i == 0 ? vec3(2.6, 1.1, .2) : vec3(.8, 1.4, 2.6))*g;
      al *= 1.+g*1.6;
    }
    al = min(al, 1.);
  }
`,
  `
  in float al, soft;
  in vec3 col;
  out vec4 o;

  void main() {
    vec2 p = (gl_PointCoord-.5)*2.;
    float a = (1.-smoothstep(soft, 1., length(p)))*al;
    if (soft < 0.) { // a snowflake smeared by the wind
      p = mat2(.965, -.262, .262, .965)*p;
      p.y *= 1.-soft*5.;
      a = (1.-smoothstep(0., 1., length(p)))*al;
    }
    if (soft > 1.) { // ice shard: a slim, tilted splinter with one bright face
      float t = soft*6.2832;
      p = mat2(cos(t), sin(t), -sin(t), cos(t))*p;
      float edge = max(abs(p.x)*2.6+p.y*.8, -p.y);
      a = (1.-smoothstep(.72, .95, edge))*al*(p.x > 0. ? .95 : .45);
    }
    o = vec4(min(col, vec3(1.3))*a, a*.7);
  }
`,
);

const glowShader = createProgram(
  `
  in vec2 c;
  uniform vec2 world, at;
  uniform vec3 cam;
  uniform float rad;
  out vec2 q;

  void main() {
    q = c;
    vec2 P = at+c*rad;
    gl_Position = vec4(P.x/world.x*2.-1., 1.-P.y/world.y*2., 0, 1);
    gl_Position.xy = gl_Position.xy*cam.z-cam.xy*(cam.z-1.);
  }
`,
  `
  in vec2 q;
  uniform vec3 tint;
  uniform float power;
  out vec4 o;

  float h(vec2 p) {
    return fract(sin(dot(p, vec2(12.98, 78.23)))*43758.5);
  }

  void main() {
    float d = length(q);
    if (d > 1.) discard;
    float f = (1.-d);
    vec3 c = tint*(f*f*f*.06+1.5*exp(-d*22.)+.30*exp(-d*7.)*f);
    c += vec3(1., .80, .50)*smoothstep(.060, .0, d);
    o = vec4(c*power+(h(gl_FragCoord.xy)-.5)/255., 0.);
  }
`,
);
