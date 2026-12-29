// Shader for the rare visitors, all seen from above. Each one is painted from simple shapes.
// The nose points toward +x.
'use strict';

const visitorShader = createProgram(
  `
  in vec2 c;
  uniform vec3 cam;
  uniform vec2 world;
  uniform vec4 place; // x, y, heading, size
  out vec2 p, q;

  void main() {
    p = c;
    float cs = cos(place.z), sn = sin(place.z);
    vec2 P = place.xy+mat2(cs, sn, -sn, cs)*c*place.w;
    q = P/world;
    gl_Position = vec4(q.x*2.-1., 1.-q.y*2., 0, 1);
    gl_Position.xy = gl_Position.xy*cam.z-cam.xy*(cam.z-1.);
  }
`,
  `
  in vec2 p, q;
  uniform sampler2D base;
  uniform vec3 moon;
  uniform int kind; // the world it belongs to
  uniform float phase, amount, shadow;
  out vec4 o;
  ${HASH_FUNCTION}

  float n2(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(h(i), h(i+vec2(1, 0)), f.x), mix(h(i+vec2(0, 1)), h(i+vec2(1, 1)), f.x), f.y);
  }

  // Irregular patches, without the square look of a single layer.
  float patches(vec2 p) {
    p = mat2(.80, .60, -.60, .80)*p+31.;
    return n2(p+1.6*n2(p*.7))*.62+n2(mat2(.6, .8, -.8, .6)*p*2.1)*.38;
  }

  float oval(vec2 p, vec2 at, vec2 r) {
    return (length((p-at)/r)-1.)*min(r.x, r.y);
  }

  // A rounded limb from a to b, with a radius at each end.
  float limb(vec2 p, vec2 a, vec2 b, float ra, float rb) {
    vec2 d = b-a;
    float u = clamp(dot(p-a, d)/dot(d, d), 0., 1.);
    return length(p-a-d*u)-mix(ra, rb, u);
  }

  float soft(float a, float b, float k) {
    float u = clamp(.5+.5*(b-a)/k, 0., 1.);
    return mix(b, a, u)-k*u*(1.-u);
  }

  float fill(float d) {
    float w = max(fwidth(d), .004);
    return 1.-smoothstep(-w, w, d);
  }

  vec4 star() {
    float along = clamp((.8-p.x)/1.7, 0., 1.), w = .006+.016*(1.-along);
    float streak = exp(-p.y*p.y/(w*w))*pow(1.-along, 2.2)*smoothstep(.83, .79, p.x);
    float r = length(p-vec2(.8, 0));
    vec3 c = vec3(.62, .82, 1.)*streak+vec3(1.)*exp(-r*46.)*1.6+vec3(.35, .6, 1.)*exp(-r*11.)*.5;
    return vec4(c*smoothstep(.19, .08, max(r*step(.8, p.x), abs(p.y))), 0.);
  }

  vec4 owl() {
    float beat = sin(phase), s = abs(p.y), reach = .94-.12*max(0., beat), u = min(s/reach, 1.);
    float front = .17+.07*sin(u*2.9)-.20*u*u*u, back = -.23+.03*u+.13*u*u*u*u;
    float fingers = .07*smoothstep(.72, 1., u)*abs(sin(p.x*34.));
    float scallop = .012*abs(sin(s*42.));
    float wing = max(max(p.x-front, back+scallop-p.x), s-reach+fingers+.10*pow(abs(p.x-.02)*3.2, 3.));
    float body = limb(p, vec2(.20, 0), vec2(-.22, 0), .125, .085);
    float tail = max(oval(p, vec2(-.24, 0), vec2(.24, .15)), -p.x-.45+.02*abs(sin(p.y*46.)));
    float head = oval(p, vec2(.315, 0), vec2(.115, .118));
    float trunk = soft(soft(body, head, .05), tail, .04);
    float back2 = p.x-back, spot = patches(p*vec2(26., 34.));
    // rows of fine dark bars across the wing, broken up like real feathers
    float bars = smoothstep(.45, .95, sin(back2*74.+sin(s*42.)*.7))*smoothstep(.35, .6, spot)*smoothstep(.12, .3, s);
    float shade = .80+.17*beat*(u-.35)-.22*smoothstep(.10, .0, s-.10)+.10*smoothstep(-.1, .15, p.x);
    vec3 c = vec3(.88, .91, .95)*shade*(.93+.07*sin(s*84.));
    c = mix(c, vec3(.27, .28, .33), bars*.62);
    vec3 down = vec3(.97, .98, 1.)*(.72+.30*smoothstep(.0, -.10, trunk));
    float flecks = smoothstep(.56, .68, patches(p*vec2(34., 48.)))*smoothstep(.24, .05, p.x);
    down = mix(down, vec3(.36, .36, .40), flecks*.6);
    down *= 1.-.25*smoothstep(.02, .0, abs(head))*step(p.x, .32);
    c = mix(c, down, fill(trunk));
    c = mix(c, vec3(.10, .10, .12), fill(oval(p, vec2(.425, 0), vec2(.022, .014))));
    return vec4(c, max(fill(wing), fill(trunk)));
  }

  vec4 fox(vec2 p) {
    float run = sin(phase), sway = .035*cos(phase);
    vec2 m = vec2(p.x, abs(p.y));
    float chest = limb(p, vec2(.16, 0), vec2(-.06, 0), .098, .078), hips = limb(p, vec2(-.06, 0), vec2(-.24, 0), .076, .096);
    float neck = limb(p, vec2(.18, 0), vec2(.38, 0), .085, .066);
    float head = oval(p, vec2(.42, 0), vec2(.092, .096)), snout = limb(p, vec2(.46, 0), vec2(.61, 0), .046, .014);
    float body = soft(soft(chest, hips, .03), neck, .03);
    body = soft(body, soft(head, snout, .035), .03);
    float ears = limb(m, vec2(.385, .066), vec2(.325, .152), .040, .004);
    vec2 a = vec2(-.29, 0), b = vec2(-.55, sway), t = vec2(-.80, -sway*.6);
    float tail = soft(limb(p, a, b, .036, .092), limb(p, b, t, .096, .058), .05);
    tail = soft(tail, limb(p, t, vec2(-.95, -sway*2.2), .055, .008), .05);
    float legs = min(limb(m, vec2(.15, .07), vec2(.27+.19*run, .125), .034, .020),
      limb(m, vec2(-.23, .07), vec2(-.31-.19*run, .140), .042, .020));
    float d = min(min(body, tail), min(legs, ears));
    float fur = n2(vec2(p.x*26., p.y*80.));
    vec3 white = vec3(.90, .93, .98);
    vec3 c = white*(.46+.44*smoothstep(.0, -.085, min(body, ears)));
    c *= .90+.14*fur;
    c = mix(white*(.42+.16*fur), c, max(fill(body), fill(ears)));
    float brush = smoothstep(.0, -.08, tail);
    c = mix(c, white*(.46+.46*brush)*(.86+.18*fur), fill(tail)*(1.-fill(body)));
    c = mix(c, vec3(.30, .27, .31), fill(limb(m, vec2(.378, .078), vec2(.340, .132), .020, .003)));
    c *= 1.-.30*exp(-pow(p.y/.012, 2.))*smoothstep(.2, .0, abs(p.x-.02));
    c = mix(c, vec3(.02), fill(length(p-vec2(.612, 0))-.018));
    c = mix(c, vec3(.03, .02, .02), fill(length(m-vec2(.482, .050))-.013));
    float body2 = fill(d+.010*(fur-.5)), ground = .55*smoothstep(.075, -.02, d); // a soft shadow in the snow
    return vec4(c*body2, max(body2, ground));
  }

  vec4 narwhal() {
    float bend = sin(p.x*2.2+phase)*.07*(1.-p.x)*.6;
    vec2 m = vec2(p.x, p.y-bend), s = vec2(m.x, abs(m.y));
    float body = limb(m, vec2(-.18, 0), vec2(.36, 0), .125, .118);
    body = soft(body, limb(m, vec2(-.18, 0), vec2(-.70, 0), .120, .022), .05);
    float flipper = limb(s, vec2(.18, .09), vec2(.03, .235), .045, .014);
    float fluke = max(limb(s, vec2(-.70, .01), vec2(-.84, .17), .05, .012), -(length(s-vec2(-.93, .0))-.10));
    float tusk = limb(m, vec2(.46, .012), vec2(.97, .012), .013, .003);
    float d = min(soft(body, flipper, .03), fluke);
    float spots = smoothstep(.46, .62, patches(m*vec2(20., 28.)))*.65+smoothstep(.52, .66, patches(m*52.+4.))*.35;
    vec3 c = mix(vec3(.50, .62, .68), vec3(.10, .17, .22), spots*smoothstep(.0, -.09, d));
    c *= .55+.6*smoothstep(.02, -.11, d);
    c = mix(c, vec3(.88, .90, .84)*(.8+.2*sin(m.x*150.+m.y*300.)), fill(tusk));
    float a = max(1.-smoothstep(-.02, .025, d), fill(tusk));
    // under the ice: bluer, dimmer, and hidden by drifts of snow
    c = mix(c, vec3(.03, .13, .19), .38);
    return vec4(c, a*(1.-.6*smoothstep(.70, .95, texture(base, q).b))*.86);
  }

  vec4 crane() {
    float beat = sin(phase), s = abs(p.y), reach = .90-.16*max(0., beat), u = s/reach;
    float front = .10+.16*sin(min(u, 1.)*2.4)-.26*u*u, width = .20*(1.-.55*u*u);
    float slots = .05*smoothstep(.72, 1., u)*abs(sin(p.x*70.));
    float wing = max(max(p.x-front, front-width-p.x), s-reach+slots);
    float body = oval(p, vec2(.0, 0), vec2(.25, .062));
    float neck = limb(p, vec2(.2, 0), vec2(.60, 0), .026, .016), beak = limb(p, vec2(.62, 0), vec2(.76, 0), .013, .003);
    float legs = limb(p, vec2(-.2, 0), vec2(-.66, 0), .018, .008);
    float d = min(min(wing, body), min(min(neck, beak), legs));
    vec3 c = mix(vec3(.93, .88, .90), vec3(.10, .07, .13), smoothstep(.56, .70, u+.8*(front-width*.55-p.x)));
    c *= .82+.18*beat*(1.-u);
    c = mix(c, vec3(.96, .92, .92), fill(body));
    c = mix(c, vec3(.13, .09, .14), max(fill(neck), max(fill(legs), fill(beak))));
    c = mix(c, vec3(.75, .08, .07), fill(length(p-vec2(.585, 0))-.022));
    return vec4(c, fill(d));
  }

  void main() {
    if (kind == 0) {
      o = star()*amount;
      return;
    }
    vec4 v = kind == 1 ? owl() : kind == 2 ? fox(p*vec2(1., .8)) : kind == 3 ? narwhal() : crane();
    v.a *= amount;
    if (shadow > 0.) o = vec4(0, 0, 0, v.a*shadow);
    else o = vec4(v.rgb*(.5+.4*moon)*(kind == 2 ? amount : v.a), v.a); // the fox comes with its shadow
  }
`,
);
