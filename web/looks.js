// The looks. Each one is a whole scene: material, light, backdrop and one deliberate move.
// Frame 0 is always the finished, front-facing picture, because that is what Discord shows at rest.

export const common = `
uniform sampler2D uS,uArt,uF;uniform float uT,uSeed,uDetail,uIsArt;uniform vec2 uJ;uniform vec4 uM[4];uniform vec3 uMain,uC0,uC1,uC2;
in vec2 v;out vec4 o;
const float PI=3.14159265;
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec2 uvS(vec2 p){return p/(2.*PAD)+.5;}
float over(vec2 p){vec2 q=max(abs(p)-PAD*.985,0.);return length(q);}
vec4 shp(vec2 p){return texture(uS,uvS(p));}
float sd(vec2 p){return texture(uS,uvS(clamp(p,-PAD*.985,PAD*.985))).r+over(p);}
// Smooth (cubic B-spline) read of the shape, so mirror finishes don't show the pixel grid.
vec4 fine(vec2 p){vec2 x=uvS(p)*512.-.5,i=floor(x),f=x-i;vec2 g=1.-f;vec4 X=vec4(g.x*g.x*g.x,3.*f.x*f.x*f.x-6.*f.x*f.x+4.,3.*g.x*g.x*g.x-6.*g.x*g.x+4.,f.x*f.x*f.x)/6.,Y=vec4(g.y*g.y*g.y,3.*f.y*f.y*f.y-6.*f.y*f.y+4.,3.*g.y*g.y*g.y-6.*g.y*g.y+4.,f.y*f.y*f.y)/6.;
  vec4 s=vec4(0);for(int b=0;b<4;b++)for(int a=0;a<4;a++)s+=X[a]*Y[b]*texelFetch(uF,clamp(ivec2(i)+ivec2(a-1,b-1),ivec2(0),ivec2(511)),0);return s;}
vec4 art(vec2 p){vec4 c=texture(uArt,uvS(p));c.rgb=pow(c.rgb,vec3(2.2));return c;}
mat3 rot(vec3 a){vec3 c=cos(a),s=sin(a);return mat3(c.z,s.z,0,-s.z,c.z,0,0,0,1)*mat3(c.y,0,-s.y,0,1,0,s.y,0,c.y)*mat3(1,0,0,0,c.x,s.x,0,-s.x,c.x);}
// A rectangular studio light, seen in direction d.
float softbox(vec3 d,vec3 dir,vec3 up,vec2 size,float soft){vec3 w=normalize(dir),u=normalize(cross(up,w)),t=cross(w,u);float k=dot(d,w);if(k<=0.)return 0.;vec2 p=abs(vec2(dot(d,u),dot(d,t))/k)-size;return smoothstep(soft,-soft,p.x)*smoothstep(soft,-soft,p.y);}
const float CAM=4.6;
void ray(vec2 uv,out vec3 ro,out vec3 rd){ro=vec3(0,0,CAM);rd=normalize(vec3(uv,-CAM));}
float fres(float c,float f0){return f0+(1.-f0)*pow(1.-sat(c),5.);}
`;

// Inflated body shared by the soft looks.
const body = (depth, edge, ne) => `
#define DEPTH ${depth}
#define EDGE ${edge}
#define NE ${ne}
const float MZ=.62;
mat3 gR;float gS;vec3 gO;float gP;
float hgt(vec2 p){return sqrt(max(texture(uS,uvS(p)).g,0.))*DEPTH*gP;}
float map(vec3 p){float d=sd(p.xy);float h=hgt(p.xy);float e=EDGE;
  if(d>.0)return length(vec2(d,max(abs(p.z)-e,0.)))-.012;
  float x=-d;float t=(abs(p.z)-h-e*(1.-sat(x/.03))*.6)*.52;return max(t,-x-.012);}
vec3 nrm(vec3 p){vec2 k=vec2(NE,0);vec4 c=fine(p.xy),dx=(fine(p.xy+k.xy)-fine(p.xy-k.xy))/(2.*NE),dy=(fine(p.xy+k.yx)-fine(p.xy-k.yx))/(2.*NE);
  float h=sqrt(max(c.g,1e-5)),z=p.z<0.?-1.:1.;vec3 n=normalize(vec3(-vec2(dx.g,dy.g)*DEPTH*gP/(2.*h),z));
  vec3 s=normalize(vec3(normalize(vec2(dx.r,dy.r)+1e-6),clamp(p.z*7.,-.8,.8)));return normalize(mix(s,n,smoothstep(.0,.022,-c.r)));}
vec3 toObj(vec3 p){vec3 q=(p-gO)*gR/gS;q.y/=1.+uM[1].w;q.x*=1.+uM[1].w*.8;return q;}
float hit(vec3 a,vec3 d){float bz=dot(a,a)-2.2,h=dot(a,d),q=h*h-bz;if(q<0.)return -1.;float t=max(0.,-h-sqrt(q)),far=-h+sqrt(q);
  if(abs(d.z)>1e-3){float x=(-MZ-a.z)/d.z,y=(MZ-a.z)/d.z;t=max(t,min(x,y));far=min(far,max(x,y));}
  float pt=t;for(int i=0;i<130;i++){float m=map(a+d*t);if(m<.0015){float lo=pt,hi=t+.004;for(int k=0;k<7;k++){float c=.5*(lo+hi);if(map(a+d*c)<.0)hi=c;else lo=c;}return hi;}pt=t;t+=max(m*.9,.0025);if(t>far)return -1.;}return -1.;}
void pose(){gR=rot(uM[0].xyz);gS=uM[0].w;gO=uM[1].xyz;gP=uM[2].x;}
`;

// Damped spring from 0 to 1: z is damping, w is speed. Starts at rest and settles.
export const spring = (t, w, z) => { if (t <= 0) return 0; const d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + z * w / d * Math.sin(d * t)); };
const ring = (t, w, z) => t <= 0 ? 0 : Math.exp(-z * w * t) * Math.sin(w * Math.sqrt(1 - z * z) * t); // a knock that dies away
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const TAU = Math.PI * 2;
export const LOOP = 3; // seconds

const hue = (h, s, l) => { const f = n => { const k = (n + h * 12) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
const toHsl = ([r, g, b]) => { const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; let h = 0; if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h / 6, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
const has = c => Math.max(...c) - Math.min(...c) > .3; // does the icon bring a colour of its own?

// Backdrop hue that makes an icon of hue h jump forward.
const ground = h => { const k = [[0, .70], [.08, .69], [.16, .72], [.3, .76], [.45, .80], [.55, .93], [.68, .94], [.78, .06], [.9, .64], [1, .70]]; for (let i = 1; i < k.length; i++) if (h <= k[i][0]) return Math.abs(h - k[i - 1][0]) < Math.abs(h - k[i][0]) ? k[i - 1][1] : k[i][1]; return .7; };

export const looks = {
  globe: {
    name: 'Globe', line: 'Your logo, locked inside a glass globe. It spins, and the cage turns against it.',
    colors: i => { const h = has(i.accent) ? toHsl(i.accent)[0] : .55; return { bg: hue(h, 1, .15), a: hue(h, .95, .49), b: hue(h, 1, .034) }; },
    bloom: .45, cut: 1.0, vignette: .25,
    motion(t, { info } = {}) { const s = t * LOOP, u = Math.max(0, s - .13), wind = -.07 * ss(0, .16, s) * (1 - ss(.14, .3, s)), whirl = x => 1 - Math.exp(-x * 2.6) * (1 + x * 2.6);
      const sc = Math.min(.93, .80 / (info?.reach || .86)) * (1 - .05 * ss(0, .14, s) + .05 * spring(u, 11, .4)), lon = TAU / 12 - (TAU / 6 * t + TAU / 3 * whirl(u) / whirl(LOOP - .13));
      return [[.08 * ring(u, 7, .4), TAU * (spring(u, 6.6, .76) + wind), 0, sc], [0, -.01, 0, 0], [1, lon, u > 0 ? Math.exp(-u * 3) : 0, 0]]; },
    glsl: body('1.0', '.03', '.012') + `
vec3 env(vec3 d){float y=d.y+.05*sin(d.x*4.+1.);
  vec3 sky=mix(vec3(2.2),uC1*.7+.45,smoothstep(.02,.62,y));sky=mix(sky,vec3(1.5),smoothstep(.72,.98,y));
  vec3 gr=mix(uC1*1.1,uC1*.35,smoothstep(-1.,-.55,y));gr=mix(gr,uC1*1.0,smoothstep(-.5,-.2,y));gr=mix(gr,uC1*.7+.7,smoothstep(-.24,-.08,y));
  vec3 c=mix(gr,sky,smoothstep(-.02,.02,y));c*=1.-.9*smoothstep(.07,.02,abs(y+.045));
  c+=vec3(9.)*softbox(d,vec3(-.6,.62,.8),vec3(0,1,0),vec2(.40,.26),.03)+vec3(4.)*softbox(d,vec3(1.,.05,.45),vec3(0,1,0),vec2(.14,.8),.04);return c;}
const float GR=.93;
// Distance (in angle) from a point on the globe to the nearest bar, and which way the bar faces there.
float bars(vec3 n,out vec3 side){float lat=asin(clamp(n.y,-1.,1.)),lon=atan(n.x,n.z)+uM[2].y,cl=max(cos(lat),.02);
  float a=(fract(lat/(PI/4.)+.5)-.5)*(PI/4.),b=(fract(lon/(PI/3.)+.5)-.5)*(PI/3.)*cl;vec3 e=normalize(vec3(n.z,0,-n.x)+1e-5);
  side=abs(a)<abs(b)?cross(n,e)*sign(a):e*sign(b);return min(abs(a),abs(b));}
vec3 scene(vec2 uv){pose();vec3 ro,rd;ray(uv,ro,rd);
  vec3 c=mix(uC0*.8,uC2*.8,smoothstep(.1,1.7,length(uv-vec2(-.6,.8))));
  float b=dot(ro,rd),q=b*b-dot(ro,ro)+GR*GR;mat3 T=rot(vec3(.34,0,-.22));vec3 Ls=normalize(vec3(-.55,.75,.6)),sd3;const float W=.034;
  float e=length(uv)-.95;
  if(q<=0.){c*=mix(.45,1.,smoothstep(0.,.25,e));return c+uC1*(.10+.5*uM[2].z)*exp(-max(e,0.)*9.);}
  float t0=-b-sqrt(q),t1=-b+sqrt(q);vec3 n0=(ro+rd*t0)/GR,n1=(ro+rd*t1)/GR;float edge=smoothstep(0.,.03,q);
  // 1. far side of the globe
  vec3 g=mix(uC2*.30,uC0*.40,sat(dot(-n1,Ls)*.4+.5));float bk=smoothstep(W,W*.5,bars(n1*T,sd3));
  float sh=1.;{vec3 a=toObj(ro+rd*t1),l=normalize(Ls*gR);float t=.05;for(int i=0;i<18;i++){float d=map(a+l*t);sh=min(sh,.5+4.*d/t);t+=clamp(d,.03,.16);}sh=mix(.35,1.,sat(sh));}
  g=mix(g,uC1*.15*(1.+uM[2].z*1.5),bk)*sh;
  // 2. the logo, inside
  vec3 a=toObj(ro),d=normalize(toObj(ro+rd)-a);float t=hit(a,d);
  if(t>0.){vec3 p=a+d*t,n=nrm(p),wn=normalize(gR*n),w=ro+rd*t;vec3 m=env(reflect(rd,wn))*mix(.5,1.,smoothstep(0.,.05,-sd(p.xy)))*mix(vec3(1.12),uC1*1.1+.25,.22);
    float dm=uIsArt>.5?.85:uDetail*smoothstep(.010,-.010,shp(p.xy).b);if(dm>0.){vec3 al=art(p.xy).rgb;m=mix(m,al*(.35+.85*sat(dot(wn,Ls)))+m*fres(-dot(wn,rd),.04)*.7,dm);}
    float k=dot(w,Ls),x=-k+sqrt(max(k*k-dot(w,w)+GR*GR,0.));float s=bars((w+Ls*x)/GR*T,sd3);m*=mix(.38,1.,smoothstep(W*.5,W*1.7,s));g=m;} // the bars throw shadows on it
  // 3. near side: solid bars and glass, in front of everything
  float f=bars(n0*T,sd3);float gap=smoothstep(W*2.3,W*.9,f);g*=1.-.55*gap;
  float h=f/W,m=smoothstep(1.06,.94,h);vec3 bn=normalize(n0*sqrt(max(1.-h*h,.03))+(T*sd3)*min(h,1.));
  vec3 bar=uC1*(.10+.72*sat(dot(bn,Ls)))*(1.+uM[2].z*1.4)+(uC1*.4+.75)*pow(sat(dot(reflect(rd,bn),Ls)),26.)*.9+uC1*.35*pow(1.-sat(-dot(bn,rd)),2.);
  g=mix(g,bar,m);
  float fr=pow(1.-sat(-dot(n0,rd)),2.6);g=mix(g,uC0*1.2+uC1*.35,fr*.7)+uC1*fr*fr*.9;
  float rr=length(n0.xy),an=atan(n0.y,n0.x);g+=(uC1*.3+.8)*(smoothstep(.045,.02,abs(rr-.83))*smoothstep(.50,.30,abs(an-2.45))*.62+smoothstep(.035,.015,abs(rr-.85))*smoothstep(.34,.18,abs(an+.72))*.28);
  return mix(c,g,edge);}`
  },

  chrome: {
    name: 'Chrome', line: 'Polished metal. One heavy spin, then it settles.',
    colors: i => { const h = has(i.accent) ? toHsl(i.accent)[0] : .97; return { bg: hue(h, .95, .5), a: hue(h, 1, .62), b: hue(h, .9, .16) }; },
    bloom: .3, cut: 1.3, vignette: .2,
    motion(t) { const s = t * LOOP, wind = -.07 * ss(0, .16, s) * (1 - ss(.14, .3, s)), y = TAU * (spring(s - .13, 7.2, .74) + wind);
      return [[.0 + .1 * ring(s - .13, 7, .4), y, 0, 1 - .05 * ss(0, .14, s) + .05 * spring(s - .13, 11, .4)], [0, 0, .1, 0], [1, 0, 0, 0]]; },
    glsl: body('.62', '.05', '.010') + `
vec3 env(vec3 d){float y=d.y+.05*sin(d.x*4.+1.);
  vec3 sky=mix(vec3(1.5),vec3(.10,.11,.16),smoothstep(.02,.62,y));sky=mix(sky,vec3(1.3),smoothstep(.72,.98,y));
  vec3 gr=mix(uC0*.85,uC2*.22,smoothstep(-1.,-.55,y));gr=mix(gr,uC0*.5,smoothstep(-.5,-.2,y));gr=mix(gr,uC1*1.1,smoothstep(-.24,-.10,y));
  vec3 c=mix(gr,sky,smoothstep(-.02,.02,y));c*=1.-.95*smoothstep(.085,.02,abs(y+.045));
  c+=vec3(9.)*softbox(d,vec3(-.6,.62,.8),vec3(0,1,0),vec2(.30,.16),.025);
  c+=vec3(3.)*softbox(d,vec3(1.,.05,.45),vec3(0,1,0),vec2(.10,.8),.03);
  c+=uC1*2.*softbox(d,vec3(-1.,-.15,.25),vec3(0,1,0),vec2(.16,.7),.05);return c;}
vec3 wall(vec3 p){float r=length(p.xy-vec2(-.25,.4));vec3 c=mix(uC1*1.2,uC0*.85,smoothstep(0.,1.3,r));return mix(c,uC2,smoothstep(.8,2.2,r)*.8);}
vec3 scene(vec2 uv){pose();vec3 ro,rd;ray(uv,ro,rd);vec3 a=toObj(ro),d=normalize(toObj(ro+rd)-a);float t=hit(a,d);
  if(t<0.){vec3 p=ro+rd*((-.62-ro.z)/rd.z);vec3 L=normalize(vec3(-.45,.8,1.3));vec3 q=toObj(p),l=normalize(L*gR);float s=1.,k=.05;
    for(int i=0;i<30;i++){float m=map(q+l*k);s=min(s,.5+.5*7.*m/k);if(s<0.)break;k+=clamp(m,.03,.14);if(k>2.6)break;}s=sat(s);s=s*s*(3.-2.*s);return wall(p)*mix(vec3(.16,.13,.20),vec3(1),s);}
  vec3 p=a+d*t,n=nrm(p),wn=normalize(gR*n);vec4 al=art(p.xy);vec3 r=reflect(rd,wn);
  float ao=mix(.45,1.,smoothstep(0.,.10,-sd(p.xy)));vec3 c=env(r)*ao;
  vec3 tint=mix(vec3(.96),uMain/max(max(uMain.r,uMain.g),max(uMain.b,.05)),.28);c*=mix(tint,vec3(1),fres(-dot(wn,rd),0.));
  float m=uIsArt>.5?.8:uDetail*smoothstep(.010,-.010,shp(p.xy).b);
  if(m>0.){vec3 e=al.rgb*(.35+.8*sat(dot(wn,normalize(vec3(-.4,.7,.8)))))+env(r)*fres(-dot(wn,rd),.05)*.8;c=mix(c,e*ao,m);}
  return c;}`
  },

  puff: {
    name: 'Puff', line: 'Blown up like a balloon. Breathes in, pops out, jiggles.',
    colors: i => { const [h, s, l] = toHsl(i.accent); const c = has(i.accent); const H = c ? (h > .1 && h < .2 ? .74 : (h + .5) % 1) : .93; return { bg: hue(H, .92, .62), a: hue(H, 1, .76), b: hue((H + .06) % 1, .85, .36) }; },
    bloom: .22, cut: 1.5, vignette: .12,
    motion(t) { const s = t * LOOP, I = s < .22 ? ss(0, .22, s) : 1 - spring(s - .22, 15, .17), j = ring(s - .22, 13, .13);
      return [[.1 * j, .16 * Math.sin(TAU * t), .07 * j, 1 - .12 * I], [0, .01 * j, .1, .085 * j], [1 - .5 * I, 0, 0, 0]]; }, // breathe in, let go, wobble
    glsl: body('.72', '.035', '.012') + `
vec3 env(vec3 d){vec3 c=mix(uC2*.55,mix(uC0,uC1,.5)*1.1,smoothstep(-1.,.9,d.y));
  c+=vec3(9.)*softbox(d,vec3(-.62,.8,.72),vec3(.2,1,0),vec2(.27,.27),.035);
  c+=vec3(1.7)*softbox(d,vec3(.95,.3,.35),vec3(0,1,0),vec2(.13,.75),.07);
  c+=uC1*1.3*softbox(d,vec3(.1,-1.,.35),vec3(0,0,1),vec2(.9,.35),.25);return c;}
vec3 scene(vec2 uv){pose();vec3 ro,rd;ray(uv,ro,rd);vec3 a=toObj(ro),d=normalize(toObj(ro+rd)-a);float t=hit(a,d);
  if(t<0.){vec3 p=ro+rd*((-.5-ro.z)/rd.z);float r=length(p.xy-vec2(-.3,.45));vec3 c=mix(uC1*1.1,uC0,smoothstep(0.,1.1,r));c=mix(c,mix(uC0,uC2,.55),smoothstep(.9,2.1,r));
    vec2 q=p.xy-gO.xy+vec2(-.10,.17);q=(vec3(q,0)*gR).xy/gS/1.02;float s=sd(q);float sh=smoothstep(-.16,.24,s);float cn=smoothstep(-.02,.13,sd((vec3(p.xy-gO.xy+vec2(-.03,.06),0)*gR).xy/gS));
    return c*mix(mix(uC2*.55/max(max(uC0.r,uC0.g),uC0.b),vec3(1),.12),vec3(1),sh)*mix(.72,1.,cn);}
  vec3 p=a+d*t,n=nrm(p),wn=normalize(gR*n);vec4 al=art(p.xy);vec3 L=normalize(vec3(-.5,.8,.75));
  float nl=dot(wn,L),w=sat((nl+.45)/1.45);vec3 alb=al.rgb;alb=min(alb,vec3(.86));
  float cav=mix(.55,1.,smoothstep(0.,.14,-sd(p.xy)));
  vec3 sc=mix(alb*alb*1.1,alb,.45);vec3 c=mix(sc*.5,alb*1.45,w*w);c+=alb*mix(uC2,uC0,.6)*.38*sat(.5-.5*wn.y);c+=alb*uC1*.5*pow(1.-sat(-dot(wn,rd)),2.5);c*=cav;
  vec3 r=reflect(rd,wn);c+=env(r)*fres(-dot(wn,rd),.05)*mix(.6,1.,cav);return c;}`
  },

  neon: {
    name: 'Neon', line: 'A bent glass tube on a dark wall. Cuts out, stutters, slams back on.',
    colors: i => { const h = has(i.accent) ? toHsl(i.accent)[0] : .9; return { bg: hue((h + .6) % 1, .28, .30), a: hue(h, 1, .56), b: hue((h + .42) % 1, 1, .6) }; },
    bloom: .16, cut: 1.6, vignette: .35,
    motion(t) { const s = t * LOOP; // two dips only: this loops on people's screens, so it never strobes
      const on = s < .05 ? 1 : s < .22 ? .02 : s < .27 ? .5 : s < .46 ? .02 : 1 + .85 * Math.exp(-(s - .46) * 5), two = s < .05 ? 1 : s < .66 ? .02 : 1 + .7 * Math.exp(-(s - .66) * 5);
      return [[0, 0, 0, 1], [0, 0, 0, 0], [on + (s > 1 ? .04 * Math.sin(TAU * 6 * t) : 0), two, 0, 0]]; },
    glsl: `
float tube(vec2 p){return abs(sd(p)+.055)-.0;}
float tube2(vec2 p){float d=texture(uS,uvS(p)).b;return max(abs(d+.012),(sd(p)+.125));}
vec2 grad(vec2 p){vec2 e=vec2(.02,0);return vec2(sd(p+e.xy)-sd(p-e.xy),sd(p+e.yx)-sd(p-e.yx))/.04;}
vec3 scene(vec2 uv){float A=uM[2].x,B=uM[2].y*uDetail;
  // brick wall behind the tube
  vec2 q=uv*vec2(2.3,4.6)+vec2(.25,.2);float row=floor(q.y);q.x+=.5*mod(row,2.);vec2 id=vec2(floor(q.x),row),f=fract(q)-.5;
  vec2 bx=abs(f)-vec2(.5-.028,.5-.056);float e=max(bx.x/2.3,bx.y/4.6);float mort=smoothstep(-.004,.014,e);
  float tone=.55+.75*hash(id*1.7+3.);float gr=fbm(uv*17.+id*3.);vec3 wall=uC0*3.*tone*(.55+.9*gr);wall=mix(wall,uC0*.9,mort);
  vec2 bn=vec2(smoothstep(-.03,.0,bx.x/2.3)*sign(f.x),smoothstep(-.03,.0,bx.y/4.6)*sign(f.y))*(1.-mort)*.9+(vec2(noise(uv*40.),noise(uv*40.+9.))-.5)*.5;
  float d=tube(uv),dd=uDetail>.5?tube2(uv):9.;vec2 g=grad(uv)*sign(sd(uv)+.055);
  float l1=.05/(d*d*4.5+.075)+.05*exp(-d*1.3),l2=.028/(max(dd,0.)*max(dd,0.)*9.+.07);
  float nl=sat(.62-dot(bn,g)*.75);
  vec3 c=wall*(vec3(.22,.24,.34)+uC1*l1*A*nl*6.5+uC2*l2*B*4.);
  if(uIsArt>.5){float in_=smoothstep(-.10,-.11,sd(uv));c=mix(c,art(uv).rgb*(.35+uC1*l1*A*2.2+.55*A),in_);} // full artwork hangs inside the tube as a poster
  // shadow the glass throws, then the glass itself
  float s=tube(uv+vec2(-.028,.042));c*=mix(.55,1.,smoothstep(.0,.06,s));
  const float R=.048;
  for(int i=0;i<2;i++){float x=i==0?d:dd,p=i==0?A:B;if(i==1&&uDetail<.5)break;float r=i==0?R:.034;vec3 k=i==0?uC1:uC2;
    float m=smoothstep(r+.006,r-.006,x);float z=sqrt(max(0.,1.-x*x/(r*r)));
    vec3 off=k*.10+.05+vec3(.5)*pow(sat(z),14.)*.35;vec3 on=mix(k*1.7,vec3(2.2)+k*1.2,smoothstep(.62,1.,z));
    c=mix(c,mix(off,on*max(p,.0),sat(p*1.4)),m);c+=k*p*(.42*exp(-max(x-r,0.)*22.)+.05*exp(-max(x-r,0.)*5.))*(1.-m);}
  return c;}`
  },

  depth: {
    name: 'Depth', line: 'Cut paper, lit from the bottom of the well. A ripple climbs the layers.',
    colors: i => { const H = has(i.accent) ? ground(toHsl(i.accent)[0]) : .70; return { bg: hue(H, .88, .42), a: hue((H + .97) % 1, .85, .09), b: hue((H + .87) % 1, 1, .68) }; },
    bloom: .25, cut: 1.1, vignette: .2,
    motion(t) { const s = t * LOOP; return [[0, 0, 0, .76 * (1 + .13 * ring(s, 10, .2))], [0, 0, 0, 0], [s, Math.sin(TAU * t), .6 * Math.sin(TAU * t + .0), 0]]; },
    glsl: `
const int LN=6;
float wave(float s,float k){float x=s-.06-k*.075;return x<=0.?0.:exp(-x*3.6)*sin(x*13.);}
float lay(vec2 p,int i){float k=float(i);float o=.07+k*.105+.006*k*k+(.05+.02*k)*wave(uM[2].x,k);vec2 par=vec2(uM[2].y,uM[2].z)*.022*(k+1.);return sd((p-par)/.76)*.76-o;}
vec3 sheet(int i){float k=float(i)/float(LN-1);vec3 b=mix(uC2,uC0,smoothstep(0.,.5,k));return mix(b,uC1,smoothstep(.4,1.,k));}
vec3 scene(vec2 uv){vec3 c=uC2*1.5;bool top=false;vec2 L=vec2(-.62,.78);int at=-1;
  for(int i=LN-1;i>=0;i--)if(lay(uv,i)>0.){at=i;break;}
  float s=1.;for(int j=at+1;j<LN;j++){float h=float(j-at);if(h>3.5)break;float e=lay(uv+L*.055*h,j);s*=mix(.30,1.,smoothstep(.018*h,-.05*h,e));}
  if(at>=0){float d=lay(uv,at);vec3 b=sheet(at)*(.9+.2*fbm(uv*38.+float(at)*7.));
    vec2 e=vec2(.01,0);vec2 g=vec2(lay(uv+e.xy,at)-lay(uv-e.xy,at),lay(uv+e.yx,at)-lay(uv-e.yx,at))/.02;float lip=smoothstep(.022,.006,d);
    c=b*s*1.1+lip*sat(-dot(g,L))*(b*.9+.10)+lip*.25*b;
    c+=uC2*.20*exp(-d*3.)*(1.-float(at)/6.);}
  else c*=s;
  vec2 p=uv/uM[0].w;float q=sd((uv+L*.075)/uM[0].w);c*=mix(.25,1.,smoothstep(-.03,.09,q));
  float d=sd(p);vec4 al=art(p);vec3 ic=al.rgb*1.25;vec2 e=vec2(.014,0);vec2 g=vec2(sd(p+e.xy)-sd(p-e.xy),sd(p+e.yx)-sd(p-e.yx))/.028;
  float rim=smoothstep(-.06,-.008,d);ic=ic*(1.+.14*uv.y)+rim*(sat(dot(g,L))*.6-sat(-dot(g,L))*.4*ic);
  return mix(c,ic,smoothstep(.006,-.006,d));}`
  },

  foil: {
    name: 'Foil', line: 'Pressed foil that throws rainbow streaks as it tips. Works on full artwork.',
    colors: i => { const H = has(i.accent) ? ground(toHsl(i.accent)[0]) : .68; return { bg: hue(H, .85, .22), a: hue(H, .9, .6), b: hue(H, .8, .10) }; },
    bloom: .3, cut: 1.1, vignette: .15,
    motion(t) { const w = TAU * t; return [[.20 * Math.sin(w * 2), .46 * Math.sin(w), 0, 1], [0, 0, 0, 0], [t, 0, 0, 0]]; },
    glsl: `
vec3 spec(float x){x=clamp(x,0.,1.);return clamp(vec3(1.6*exp(-pow((x-.80)*4.4,2.))+.25*exp(-pow((x-.1)*9.,2.)),1.25*exp(-pow((x-.50)*4.6,2.)),1.7*exp(-pow((x-.22)*5.,2.))),0.,2.);}
float rr(vec2 p,float b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec3 foil(vec2 p,vec3 r){float a=atan(p.y,p.x),rad=length(p);vec3 c=vec3(0);
  // grooves run in circles, so each light becomes a streak through the centre that swings with the tilt
  for(int i=0;i<3;i++){float a0=float(i)*2.0944+.7+r.x*(1.6+.5*float(i))-r.y*1.3;float da=mod(a-a0+3.14159,6.28318)-3.14159;float w=.20+.10*rad;
    float k=exp(-da*da/(w*w));c+=spec(rad*.62+.05+da*.55+r.y*.35)*k*1.9;c+=vec3(1.)*exp(-da*da/(w*w*.05))*.55;}
  return c*smoothstep(0.,.25,rad)*(.86+.14*sin(rad*150.));}
vec3 scene(vec2 uv){mat3 R=rot(uM[0].xyz);vec3 ro,rd;ray(uv,ro,rd);vec3 a=ro*R,d=normalize(rd*R);
  vec2 p=(a+d*(-a.z/d.z)).xy,hi=(a+d*((.16-a.z)/d.z)).xy;vec3 N=R*vec3(0,0,1),r=reflect(rd,N);r.xy-=reflect(rd,vec3(0,0,1)).xy;
  float e=rr(p,1.24,.32);if(e>0.)return uC2*.25;
  vec3 f=foil(p,r),c=uC0*(.75+.35*p.y)+f;float gl=pow(sat(1.-abs(dot(hi,vec2(.8,.6))+r.x*2.2+.9)*1.5),2.);
  if(uIsArt>.5){vec3 pic=art(p*.82/1.10).rgb;c=pic*.95+f*(.16+.55*dot(pic,vec3(.33)))+gl*.5;}
  else{vec2 h=hi*1.24;float s=sd(p*1.24+vec2(-.04,.14)+r.xy*.1)/1.24;c*=mix(.16,1.,smoothstep(-.05,.13,s));
    float q=sd(h),B=.095;vec2 g2=vec2(.012,0);vec2 g=vec2(sd(h+g2.xy)-sd(h-g2.xy),sd(h+g2.yx)-sd(h-g2.yx))/.024;
    float edge=smoothstep(B-.03,B-.005,q);vec3 bord=vec3(.93)+edge*.35*dot(g,vec2(-.6,.8));c=mix(c,bord,smoothstep(B+.006,B-.006,q));
    vec4 al=art(h);vec3 ic=al.rgb*(1.05+.10*hi.y)+gl*.75;c=mix(c,ic,smoothstep(.006,-.006,q));}
  c+=smoothstep(-.03,-.010,e)*.35*sat(dot(normalize(p),vec2(-.6,.8)));return c;}`
  },

};

// Colour presets: [deep, middle, bright]. Each look puts them where it needs them.
export const palettes = {
  terrabyte: { name: 'TerraByte', c: ['#02231c', '#04966c', '#5cffc9'] },
  sunset: { name: 'Sunset', c: ['#3a0a4a', '#f2355b', '#ffc04a'] },
  ocean: { name: 'Ocean', c: ['#04123f', '#0b5fe0', '#5ff0ff'] },
  candy: { name: 'Candy', c: ['#4a0a5c', '#ff3fa0', '#ffc6f0'] },
  toxic: { name: 'Toxic', c: ['#0d1f05', '#4fbf0a', '#e6ff3d'] },
  ember: { name: 'Ember', c: ['#2a0404', '#d8200f', '#ffb02e'] },
  royal: { name: 'Royal', c: ['#160a45', '#5a2cf0', '#c9a6ff'] },
  gold: { name: 'Gold', c: ['#2b1500', '#eb9a0c', '#ffe27a'] },
  mono: { name: 'Mono', c: ['#0b0b0d', '#55565e', '#f2f2f5'] },
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const lum = c => .3 * c[0] + .6 * c[1] + .1 * c[2];
// palette is a name from the list, one hex colour, or nothing.
export function paint(look, palette, info) {
  if (!palette) return {}; // no palette: colours come from the icon itself
  const one = /^#[0-9a-f]{6}$/i.test(palette) && rgb(palette);
  if (!one && !palettes[palette]) throw new Error(`No palette called "${palette}".`);
  const [d, m, b] = one ? [lerp(one, [0, 0, 0], .82), one, lerp(one, [1, 1, 1], .55)] : palettes[palette].c.map(rgb);
  if (look === 'globe' && palette === 'terrabyte') return { bg: [0, .3, .213], a: [.025, .955, .655], b: [0, .068, .048] };
  if (look === 'globe') return { bg: lerp(d, m, .45), a: lerp(m, b, .62), b: lerp(d, [0, 0, 0], .5) };
  if (look === 'neon') return { bg: lerp(lerp(d, m, .3), [.2, .2, .23], .35), a: lerp(m, b, .5), b };
  const close = info && info.kind !== 'art' && Math.abs(lum(info.main) - lum(lerp(m, b, .5))) < .3; // the icon would melt into a bright backdrop, so go dark behind it
  if (look === 'depth') return close ? { bg: lerp(d, m, .42), a: b, b: lerp(d, [0, 0, 0], .35) } : { bg: m, a: d, b };
  if (look === 'foil') return { bg: lerp(d, m, .25), a: m, b: d };
  return look === 'puff' && close ? { bg: lerp(d, m, .30), a: lerp(d, m, .85), b: lerp(d, m, .15) } : { bg: m, a: lerp(m, b, .55), b: d };
}
