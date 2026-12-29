// Snake shader: turns a flat ribbon into a round, scaly, lit body.
'use strict';

const snakeShader = createProgram(
  `
  in vec2 pos;
  in float V, S;
  in vec2 T;
  in float w;
  uniform vec2 world, off;
  uniform vec3 cam;
  uniform float wide;
  out vec2 P, Tn;
  out float v, s, hw;

  void main() {
    vec2 N = vec2(-T.y, T.x);
    P = pos+off+N*V*w*wide;
    v = V;
    s = S;
    hw = w;
    Tn = T;
    gl_Position = vec4(P.x/world.x*2.-1., 1.-P.y/world.y*2., 0, 1);
    gl_Position.xy = gl_Position.xy*cam.z-cam.xy*(cam.z-1.);
  }
`,
  `
  in vec2 P, Tn;
  in float v, s, hw;
  out vec4 o;
  uniform vec2 world;
  uniform int mode;
  uniform vec3 orb[2];
  uniform float pulse[8];
  uniform float frost, len, flow, time, appear, dawn;
  uniform vec3 moon, glow, lipColour;
  uniform int species;

  float h1(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453);
  }

  float ns(float x) {
    float i = floor(x), f = fract(x);
    f = f*f*(3.-2.*f);
    return mix(h1(vec2(i, 3.)), h1(vec2(i+1., 3.)), f);
  }

  // The colour of one scale. s: distance from the snout. side: 0 on the spine, 1 at the belly.
  // r: a random number for the scale.
  vec3 skin(float s, float side, float head, float r, float edge, vec2 id, float lod) {
    vec3 c;
    float shade = .78+.44*r;
    if (species == 1) { // ivory python: warm cream with broken golden saddles
      c = mix(vec3(.80, .70, .50), vec3(.92, .88, .78), smoothstep(.1, .8, side));
      float saddle = ns(s*.036+3.)*.75+ns(s*.11+side*2.)*.25+(.30-side)*.32;
      float gold = smoothstep(.50, .58, saddle)*(1.-smoothstep(.62, .92, side));
      c = mix(c, vec3(.97, .92, .80), smoothstep(.42, .50, saddle)*(1.-gold)*.7);
      c = mix(c, vec3(.84, .37, .035), gold*(1.-.55*head));
      return c*(.88+.20*r);
    }
    if (species == 2) { // coral snake: red, yellow and black rings
      float k = mod(s-34.+(r-.5)*3.*lod, 104.);
      vec3 red = vec3(.66, .028, .018), yellow = vec3(.92, .62, .09), black = vec3(.013, .013, .018);
      c = mix(red, yellow, smoothstep(43., 45., k));
      c = mix(c, black, smoothstep(55., 57., k));
      c = mix(c, yellow, smoothstep(91., 93., k));
      if (s < 34.) c = mix(black, yellow, smoothstep(24., 26., s+(r-.5)*2.));
      return c*(.84+.30*r);
    }
    if (species == 3) { // blue viper: a dark zigzag down the back, edged in turquoise
      c = mix(vec3(.010, .085, .42), vec3(.015, .26, .62), smoothstep(.15, .7, side));
      c = mix(c, vec3(.22, .68, .78), smoothstep(.68, .98, side)*.8);
      float zig = .12+.46*abs(fract(s/52.)-.5)*2.;
      float body = 1.-head;
      c = mix(c, vec3(.12, .72, .88), (1.-smoothstep(.03, .10, abs(side-zig)))*body*.85);
      c = mix(c, vec3(.004, .020, .105), smoothstep(.02, -.03, side-zig)*body*.92);
      return c*shade;
    }
    // green tree python: emerald back, lime flanks, pale belly, broken white line down the spine
    c = mix(vec3(.012, .25, .115), vec3(.075, .44, .12), smoothstep(.05, .62, side));
    c = mix(c, vec3(.55, .62, .16), smoothstep(.6, .98, side)*.85);
    float band = ns(s*.028)*.6+ns(s*.071+9.)*.4;
    c = mix(c, vec3(.004, .105, .10), smoothstep(.5, .72, band)*(1.-smoothstep(.3, .75, side))*.8*(1.-head));
    c *= shade;
    float cl = ns((id.x+id.y)*.16+20.);
    float fleck = step(1.-.5*smoothstep(.3, .75, cl), h1(id+7.))*(1.-smoothstep(.10, .17, side))*(1.-head)*smoothstep(.5, .3, edge);
    return mix(c, vec3(.86, .95, .88), fleck*.8*max(lod, .4));
  }

  void main() {
    float aa = fwidth(v), e = abs(v), shown = 1.-smoothstep(appear-70., appear, s);
    if (mode == 1) { // soft contact shadow and sheen on the ice
      float a = pow(max(0., 1.-e), 2.)*smoothstep(0., 40., s)*smoothstep(len, len-60., s)*shown;
      o = vec4(vec3(.012, .05, .042)*a, a*.8);
      return;
    }
    if (mode == 2) { // tongue
      float a = 1.-smoothstep(1.-aa*1.5, 1., e);
      o = vec4(vec3(.72, .10, .15)*a, a);
      return;
    }
    if (mode == 3) { // open mouth
      float a = 1.-smoothstep(1.-aa*1.5, 1., e);
      vec3 m = mix(vec3(.20, .03, .05), vec3(.80, .36, .38), smoothstep(.10, .75, e));
      m = mix(m, lipColour*.85, smoothstep(.80, .90, e));
      o = vec4(m*a, a);
      return;
    }
    if (mode == 4) { // glow cast on the snow while in flow
      float a = pow(max(0., 1.-e), 2.2)*smoothstep(0., 60., s)*smoothstep(len, len-90., s)*shown;
      o = vec4(glow*.45*a*flow*(.8+.2*sin(s*.03-time*4.)), 0.);
      return;
    }
    if (mode == 5) { // reflection in clear ice
      float a = (1.-smoothstep(.35, 1., e))*smoothstep(0., 30., s)*shown;
      o = vec4((glow*.075+vec3(.006, .012, .020))*a, a*.72);
      return;
    }
    float alpha = (1.-smoothstep(1.-aa*1.6, 1., e))*shown, vv = clamp(v, -.995, .995), head = 1.-smoothstep(44., 62., s);
    vec2 T = normalize(Tn), N = vec2(-T.y, T.x);
    float b = asin(vv)/1.5708;
    // overlapping diamond scales, in body coordinates so they travel with the skin
    float big = mix(1., .62, head);
    vec2 p = vec2(s/(8.2*big), b*4.4/big), q = vec2(p.x+p.y, p.x-p.y), f = fract(q)-.5, id = floor(q);
    float lod = 1.-smoothstep(.3, .95, max(fwidth(q.x), fwidth(q.y))), edge = max(abs(f.x), abs(f.y)), lx = (f.x+f.y)*.5, ly = (f.x-f.y)*.5, r = h1(id);
    float amp = lod*mix(1., .42, head), groove = mix(1., smoothstep(.5, .37, edge), amp*.85);
    float nz = sqrt(1.-vv*vv*mix(.94, .72, head));
    vec3 n = normalize(vec3(N*vv*mix(1., .8, head)-T*lx*1.25*amp+N*ly*1.1*amp, nz));
    float side = abs(b);
    vec3 c = skin(s, side, head, r, edge, id, lod);
    c *= mix(species == 1 ? .42 : .2, 1., groove);
    float y = vv*hw, gloss = 1.;
    vec3 em = vec3(0);
    if (s < 62.) { // head: brow ridges, nostrils, heat pits, eyes
      float ridge = exp(-pow((abs(y)-hw*.52)/2.6, 2.))*smoothstep(6., 16., s)*(1.-smoothstep(34., 52., s));
      c *= 1.+ridge*.5;
      c *= 1.-.35*exp(-y*y/9.)*smoothstep(8., 20., s)*(1.-smoothstep(36., 56., s));
      float lip = smoothstep(.66, .84, e)*(1.-smoothstep(36., 46., s));
      c = mix(c, lipColour, lip*.75);
      c *= 1.-.92*smoothstep(1.7, .8, length(vec2(s-5., (abs(y)-3.6)*1.2)));
      float stripe = smoothstep(3.2, 1., abs(abs(y)-13.8-(s-24.)*.09))*smoothstep(24., 28., s)*(1.-smoothstep(38., 50., s));
      c *= 1.-.62*stripe;
      vec2 ey = vec2(s-20.5, abs(y)-10.1);
      float d = length(ey*vec2(.86, 1.08)), fw = fwidth(s)+.25;
      c *= mix(.25, 1., smoothstep(4.2, 5.8, d));
      float eye = 1.-smoothstep(4.4-fw*.6, 4.4+fw*.6, d);
      if (eye > 0.) {
        float rr = d/4.4;
        vec3 inner = vec3(1., .72, .2), outer = vec3(.5, .2, .03);
        if (species == 1) { inner = vec3(1., .42, .30); outer = vec3(.55, .05, .05); }
        if (species == 2) { inner = vec3(.75, .60, .40); outer = vec3(.22, .10, .05); }
        if (species == 3) { inner = vec3(1., .86, .35); outer = vec3(.85, .30, .02); }
        vec3 iris = mix(inner, outer, rr*rr)*(.8+.3*h1(floor(vec2(atan(ey.y, ey.x)*9., 1.))));
        float slit = smoothstep(.55, 1.25, abs(ey.y)/(1.-min(.95, abs(ey.x)/4.2)));
        iris *= slit;
        iris *= 1.-smoothstep(.72, 1., rr)*.8;
        n = normalize(mix(n, vec3(-T*ey.x*.17+N*sign(y)*ey.y*.17, .75), eye));
        c = mix(c, iris*.95, eye);
        gloss = mix(1., 5., eye);
        em += iris*.16*eye;
      }
    }
    // light: cool moon, dim sky, and the warm orbs
    vec3 L = normalize(mix(vec3(-.42, -.62, .66), vec3(.66, -.40, .56), dawn)), E = vec3(0, 0, 1);
    float wrap = max(0., dot(n, L)*.85+.15);
    vec3 col = c*(mix(vec3(.09, .12, .14), vec3(.15, .11, .19), dawn)*(.4+.6*n.z)+vec3(.95, 1.05, 1.12)*moon*wrap*1.15);
    float sp = pow(max(0., dot(n, normalize(L+E))), 46.);
    col += vec3(.75, .9, 1.)*moon*sp*.5*gloss*mix(.45, 1., groove);
    float fr = pow(1.-n.z, 3.);
    col += mix(vec3(.10, .32, .40), vec3(.25, .2, .42), r)*fr*.4*groove;
    for (int i = 0;i < 2;i++) {
      if (orb[i].z <= 0.) continue;
      vec2 d = orb[i].xy-P;
      d -= world*round(d/world);
      float ds = length(d);
      vec3 Lo = normalize(vec3(d, 26.));
      float at = orb[i].z/(1.+ds*ds*.00032);
      vec3 lc = i == 0 ? vec3(1., .50, .16) : vec3(.55, .75, 1.);
      col += lc*(c*1.7+.03)*max(0., dot(n, Lo)*.9+.1)*at*1.25;
      col += lc*pow(max(0., dot(n, normalize(Lo+E))), 30.)*at*.8*groove;
    }
    // swallowed light glowing through the skin
    for (int i = 0;i < 8;i++) {
      if (pulse[i] < 0.) continue;
      float d = (s-pulse[i])/24., g = exp(-d*d);
      col += vec3(1., .46, .12)*g*(.25+.95*(1.-groove)+.5*n.z)*(1.-.45*e)*smoothstep(26., 60., s+10.);
    }
    // flow: light wells up between the scales and runs toward the tail
    float run = pow(.5+.5*sin(s*.032-time*4.5), 3.);
    col += glow*flow*((1.-groove)*(.35+.9*run)+.10*run)*(1.-.5*e)*(1.-head*.6);
    col *= mix(1., .35, smoothstep(.72, 1., e));
    float ice = smoothstep(0., 60., frost-s+r*46.);
    vec3 ic = vec3(.62, .80, .92)*(.13+.62*wrap)*(.55+.45*groove)*(.75+.5*r)+sp*1.1+fr*.35;
    col = mix(col, ic, ice*.94);
    col = col/(1.+max(max(col.r, col.g), col.b)*.22);
    o = vec4(pow(col, vec3(.4545))*alpha, alpha);
  }
`,
);
