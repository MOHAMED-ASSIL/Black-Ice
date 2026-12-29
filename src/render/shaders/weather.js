// Shaders for the fish under the ice and the driving snow above it.
'use strict';

const fishShader = createProgram(
  `
  in vec2 c;
  uniform vec3 cam;
  uniform vec2 world;
  uniform vec4 fish; // x, y, heading, size
  out vec2 p, q;

  void main() {
    p = c*vec2(1.25, .75);
    float cs = cos(fish.z), sn = sin(fish.z);
    vec2 P = fish.xy+mat2(cs, sn, -sn, cs)*p*fish.w;
    q = P/world;
    gl_Position = vec4(q.x*2.-1., 1.-q.y*2., 0, 1);
    gl_Position.xy = gl_Position.xy*cam.z-cam.xy*(cam.z-1.);
  }
`,
  `
  in vec2 p, q;
  uniform sampler2D base;
  uniform float phase, colour, amount;
  out vec4 o;

  void main() {
    // the nose points toward +x, and the swimming wave grows toward the tail
    float x = p.x, y = p.y-sin(x*3.+phase)*.09*(1.-x);
    float body = .23*sqrt(max(0., 1.-pow(abs(x-.1)/.9, 2.)))*smoothstep(-.95, .1, x);
    float tail = smoothstep(-.55, -1.15, x)*.34;
    float notch = smoothstep(-1.0, -1.2, x+abs(y)*.5);
    float fins = .30*exp(-pow((x-.18+abs(y)*.5)/.12, 2.));
    float d = abs(y);
    float a = 1.-smoothstep(body-.02, body+.05, d);
    a = max(a, (1.-smoothstep(tail-.04, tail+.03, d))*step(x, -.55)*(1.-notch)*.7);
    a = max(a, (1.-smoothstep(fins-.05, fins+.02, d))*.45);
    float patches = smoothstep(.1, .5, sin(x*5.+colour*30.)+sin(y*9.+colour*17.)*.6);
    vec3 col = mix(vec3(.62, .70, .74), vec3(.95, .34, .10), patches*step(.25, colour));
    col *= .55+.45*(1.-d/.3);
    // deeper water is darker and bluer, and drifts of snow hide the fish
    col = mix(col, vec3(.02, .10, .16), .45);
    a *= amount*(1.-smoothstep(.66, .92, texture(base, vec2(q.x, q.y)).b))*.62;
    o = vec4(col*a, a);
  }
`,
);

const stormShader = createProgram(
  QUAD_VERTEX,
  `
  in vec2 q;
  uniform sampler2D base;
  uniform vec2 world, head;
  uniform float drift, storm, gust;
  out vec4 o;

  void main() {
    // two sheets of blowing snow made from the snow relief, sliding at different speeds
    float a = texture(base, q*vec2(.55, .9)+vec2(-drift*.55, -drift*.10)).b;
    float b = texture(base, q*vec2(.8, 1.5)+vec2(-drift*.95+.4, -drift*.22+.3)).b;
    float sheet = a*.55+b*.45+.6*a*b;
    float clear = smoothstep(70., 330., length((q-head)*world));
    float k = storm*(.05+sheet*(.16+.16*gust))*(.30+.70*clear);
    o = vec4(vec3(.50, .58, .68)*k, k);
  }
`,
);
