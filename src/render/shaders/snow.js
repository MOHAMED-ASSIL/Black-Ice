// Snow shaders. "snowBakeShader" computes the powder relief once per window size;
// "snowShader" lights it every frame and adds the track.
'use strict';

const QUAD_VERTEX = `
  in vec2 c;
  out vec2 q;

  void main() {
    q = vec2(c.x, -c.y)*.5+.5;
    gl_Position = vec4(c, 0, 1);
  }
`;

const HASH_FUNCTION = `
  float h(vec2 p) {
    p = fract(p*vec2(.1031, .1030));
    p += dot(p, p.yx+33.33);
    return fract((p.x+p.y)*p.x);
  }
`;

const snowBakeShader = createProgram(
  QUAD_VERTEX,
  `
  in vec2 q;
  out vec4 o;
  uniform vec2 world;
  ${HASH_FUNCTION}

  float n2(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(h(i), h(i+vec2(1, 0)), f.x), mix(h(i+vec2(0, 1)), h(i+vec2(1, 1)), f.x), f.y);
  }

  float fbm(vec2 p) {
    float a = .5, s = 0.;
    for (int i = 0;i < 4;i++) {
      s += a*n2(p);
      p = mat2(1.6, 1.2, -1.2, 1.6)*p+7.;
      a *= .5;
    }
    return s;
  }

  float cover(vec2 P) {
    return smoothstep(.27, .60, fbm(P*vec2(.0060, .0100)+3.));
  }

  float height(vec2 P) {
    return (fbm(P*vec2(.012, .032)+vec2(0., fbm(P*.008)*3.))*10.+n2(P*.42)*.35)*cover(P);
  }

  vec2 h2(vec2 p) {
    return vec2(h(p), h(p+41.7));
  }

  // Cracks in the lake ice: thin lines between irregular cells, some finer than others.
  float cracks(vec2 P, float size) {
    P += (vec2(n2(P*.02), n2(P*.02+9.))-.5)*50.;
    vec2 p = P/size, i = floor(p), f = fract(p);
    float a = 9., b = 9.;
    for (int y = -1;y < 2;y++) for (int x = -1;x < 2;x++) {
      vec2 g = vec2(x, y);
      float d = length(g+h2(i+g)-f);
      if (d < a) {
        b = a;
        a = d;
      } else b = min(b, d);
    }
    float e = (b-a)*size;
    return (1.-smoothstep(.3, 1.7, e))+.22*(1.-smoothstep(0., 16., e))*n2(P*.09);
  }

  void main() {
    vec2 P = vec2(q.x, 1.-q.y)*world;
    float a = 1.4, k = height(P);
    vec3 n = normalize(vec3(k-height(P+vec2(a, 0)), k-height(P+vec2(0, a)), 1.7));
    o = vec4(n.xy*.5+.5, cover(P), min(1., cracks(P, 190.)+cracks(P+70., 74.)*.35*smoothstep(.45, .7, n2(P*.007))));
  }
`,
);

const snowShader = createProgram(
  QUAD_VERTEX.replace('out vec2 q;', 'out vec2 q;\n  uniform vec3 cam;').replace(
    /}\s*$/,
    '  gl_Position.xy = gl_Position.xy*cam.z-cam.xy*(cam.z-1.);\n  }',
  ),
  `
  in vec2 q;
  out vec4 o;
  uniform vec2 world;
  uniform vec3 orb[2];
  uniform sampler2D track, base;
  uniform vec4 air; // aurora, storm, lake, dawn
  uniform vec3 moon;
  uniform float time, sun;
  ${HASH_FUNCTION}

  float tr(vec2 P) {
    return clamp((texture(track, P/world).r-.12)/.8, 0., 1.);
  }

  float bank(float t) {
    return 6.5*smoothstep(.04, .28, t)*(1.-smoothstep(.28, .60, t))-3.*smoothstep(.4, .9, t);
  }

  // Curtains of northern light: a bright lower edge that fades upward, with moving rays.
  vec3 curtains(vec2 P) {
    vec3 col = vec3(0);
    for (int i = 0;i < 3;i++) {
      float k = float(i), x = P.x*.0046+k*2.3;
      float edge = 215.+k*185.+sin(x*1.2+time*.09+k)*78.+sin(x*2.7-time*.15+k*3.)*30.+sin(x*7.1+time*.2)*7.;
      float d = edge-P.y;
      float fold = sin(P.x*.016+time*.17+k*1.9)*2.6;
      float ray = .5+.5*sin(P.x*.075+fold+time*.4);
      ray = .35+.65*ray*(.6+.4*sin(P.x*.19-fold*2.));
      float v = smoothstep(-7., 9., d)*(exp(-max(d, 0.)*.0125/ray)+.55*exp(-max(d, 0.)*.09));
      v *= .30+.70*smoothstep(-.5, .7, sin(x*1.5-time*.12+k*2.2));
      vec3 hue = mix(vec3(.10, 1., .50), vec3(.08, .55, .85), smoothstep(15., 90., d));
      hue = mix(hue, vec3(.62, .18, .95), smoothstep(70., 190., d));
      col += hue*v*(1.-.15*k);
    }
    return col;
  }

  void main() {
    vec2 P = q*world;
    vec4 bk = texture(base, q);
    float cv = bk.b, t = tr(P), a = 1.8;
    vec2 m = bk.rg*2.-1.;
    float mz = sqrt(max(.05, 1.-dot(m, m))), k = bank(t);
    vec2 sl = vec2(k-bank(tr(P+vec2(a, 0))), k-bank(tr(P+vec2(0, a))))*(.35+.65*cv);
    vec3 n = normalize(vec3(m/mz*(1.-t)+sl/1.8, 1.));
    float ridge = smoothstep(.06, .28, t)*(1.-smoothstep(.30, .60, t));
    float lake = air.z, drifts = smoothstep(.70, 1., cv)*.85;
    cv = mix(cv, drifts, lake);
    float g = max(cv, ridge*mix(.55, .16, lake))*(1.-.95*smoothstep(.34, .72, t));
    vec3 L = normalize(mix(vec3(-.62, -.70, .42), vec3(.80, -.42, .34), air.w));
    float d = max(0., dot(n, L));
    vec2 e = q-.5;
    float vg = 1.-smoothstep(.18, .74, length(e));
    float bright = g*(.10+1.9*d*d)*(.35+.65*vg);
    vec3 col = vec3(.215, .255, .305)*moon*bright;
    float ice = 1.-smoothstep(.0, .5, g);
    if (air.x > .01) { // northern lights, mirrored in the ice and tinting the snow
      vec3 sky = curtains(P+m*26.*(1.-ice))*air.x;
      col += sky*(ice*.46+(1.-ice)*(.10+.62*d));
    }
    if (lake > .01) { // clear, deep ice with cracks, and fainter ones further down
      float deep = texture(base, q*.94+.03).a;
      vec3 water = vec3(.010, .034, .052)+vec3(.012, .045, .060)*(1.-length(e)*1.2);
      col += lake*ice*(water+vec3(.17, .27, .33)*bk.a*.62+vec3(.04, .10, .13)*deep*.5);
    }
    if (air.w > .01) { // dawn: rose light from the right, violet in the shadows
      float sun = smoothstep(-.05, 1.25, q.x*.85+(1.-q.y)*.45);
      float disc = length((q-vec2(1.02, .16))*vec2(world.x/world.y, 1.));
      vec3 sky = mix(vec3(.040, .042, .125), vec3(.270, .190, .390), smoothstep(0., .5, sun));
      sky = mix(sky, vec3(.700, .470, .600), smoothstep(.4, 1., sun));
      sky += vec3(.30, .22, .06)*exp(-disc*2.6)+vec3(.30, .22, .12)*exp(-disc*9.);
      vec3 shade = mix(vec3(.115, .110, .235), vec3(.330, .210, .330), sun);
      vec3 lit = mix(vec3(.36, .32, .52), vec3(.98, .66, .56), sun);
      float powder = smoothstep(.02, .22, g);
      vec3 morning = mix(sky, shade+lit*bright*.95, powder);
      col = mix(col, morning*mix(1., .50+.50*vg, powder), air.w);
    }
    if (sun > .01) { // sunrise: the sun mirrored in the ice, and gold over the snow
      vec2 at = mix(vec2(1.05, -.12), vec2(.76, .22), sun);
      float ds = length((q-at)*vec2(world.x/world.y, 1.)), snow = 1.-ice;
      col *= mix(vec3(1.), vec3(1.10, .96, .82), sun);
      col += sun*vec3(.95, .50, .20)*exp(-ds*2.6)*(.55+.35*d*snow);
      col += sun*vec3(1., .84, .58)*(smoothstep(.092, .078, ds)*(1.-.55*snow)+.45*exp(-ds*11.));
    }
    float gl = step(.9988-.0010*sun, h(floor(P*1.4)))*g;
    col += vec3(.30, .36, .42)*gl*d;
    for (int i = 0;i < 2;i++) {
      if (orb[i].z <= 0.) continue;
      vec2 v = orb[i].xy-P;
      v -= world*round(v/world);
      float ds = length(v);
      vec3 lc = i == 0 ? vec3(1., .42, .12) : vec3(.4, .65, 1.);
      float at = orb[i].z/(1.+ds*ds*.00026+ds*.010)*smoothstep(360., 60., ds), dl = max(0., dot(n, normalize(vec3(v, 38.))));
      col += lc*at*dl*(g*.8+.035)+lc*gl*at*.6+lc*at*lake*ice*(bk.a*.5+.05);
    }
    o = vec4(col+(h(gl_FragCoord.xy)-.5)/200., 1.);
  }
`,
);
