import{V as S,C as E,r as v,e as oe,u as O,j as m,B as Me,f as Re,h as we,P as Te,i as ce,k as Fe,A as Ee,Q as _,M as X,F as le,S as Pe,E as Ce,l as be,m as ue,n as He,o as Ne,p as We,q as $e,s as Ve,L as J}from"./three-Kb90vY00.js";import{P as M}from"./palette-CVIhEJ05.js";import{i as _e}from"./index-BuABY6c2.js";const De=9.81,Ie=.85,Ge=[{deg:8,L:52,amp:.95,chop:.95,phase:0,group:1},{deg:-14,L:34,amp:.55,chop:.95,phase:1.3,group:1},{deg:27,L:22,amp:.36,chop:1,phase:2.9,group:.6},{deg:-38,L:14.5,amp:.21,chop:1,phase:4.1,group:.5},{deg:52,L:9.2,amp:.12,chop:1,phase:.7,group:.3},{deg:-61,L:6.1,amp:.075,chop:.9,phase:5.3,group:.2},{deg:81,L:3.9,amp:.045,chop:.9,phase:2.2,group:0},{deg:-97,L:2.6,amp:.028,chop:.8,phase:3.7,group:0},{deg:125,L:1.7,amp:.016,chop:.7,phase:1.9,group:0}],ae=Ge.map(e=>{const o=e.deg*Math.PI/180,r=2*Math.PI/e.L;return{...e,dir:[Math.sin(o),Math.cos(o)],k:r,omega:Math.sqrt(De*r)*Ie}}),te=4,b=e=>Number.isInteger(e)?e.toFixed(1):e.toFixed(6),Be=(e,o)=>e.group>0?`(1.0 - ${b(e.group*.45)} + ${b(e.group*.45)} * sin(dot(vec2(${b(e.dir[0])}, ${b(e.dir[1])}), p) * ${b(e.k*.11)} - t * ${b(e.omega*.055)} + ${b(o*1.7)}) * sin(dot(vec2(${b(e.dir[1])}, ${b(-e.dir[0])}), p) * 0.013 + ${b(o*2.3)} + t * 0.01))`:"1.0",Ue=`
uniform float uTime;
uniform float uAmp;
uniform vec4 uMouse;            // xz, strength, unused
uniform vec4 uSplash[${te}]; // x, z, startTime, strength

struct WaveOut { vec3 disp; vec3 normal; float jacobian; };

WaveOut gerstner(vec2 p, float t) {
  vec3 disp = vec3(0.0);
  float nx = 0.0, nz = 0.0, ny = 1.0;
  float jxx = 1.0, jzz = 1.0, jxz = 0.0;
  float th, A, c, s, kA;
  vec2 d;
  ${ae.map((e,o)=>`
  d = vec2(${b(e.dir[0])}, ${b(e.dir[1])});
  A = ${b(e.amp)} * uAmp * ${Be(e,o)};
  th = dot(d, p) * ${b(e.k)} - t * ${b(e.omega)} + ${b(e.phase)};
  c = cos(th); s = sin(th); kA = ${b(e.k)} * A;
  disp += vec3(${b(e.chop)} * A * d.x * c, A * s, ${b(e.chop)} * A * d.y * c);
  nx -= d.x * kA * c; nz -= d.y * kA * c; ny -= ${b(e.chop)} * kA * s;
  jxx -= ${b(e.chop)} * kA * d.x * d.x * s; jzz -= ${b(e.chop)} * kA * d.y * d.y * s; jxz -= ${b(e.chop)} * kA * d.x * d.y * s;`).join("")}
  WaveOut o;
  o.disp = disp;
  o.normal = normalize(vec3(nx, ny, nz));
  o.jacobian = jxx * jzz - jxz * jxz;
  return o;
}

// Pointer ripple + click splash rings: height and analytic gradient in one pass.
// returns vec3(height, dh/dx, dh/dz)
vec3 extraWave(vec2 p, float t) {
  vec2 dm = p - uMouse.xy;
  float d = max(length(dm), 1e-4);
  float env = exp(-d * d * 0.05);
  float ph = d * 2.2 - t * 6.0;
  float sh = 0.55 * sin(ph) + 0.25;
  float h = uMouse.z * env * sh;
  float dhd = uMouse.z * env * (-0.1 * d * sh + 1.21 * cos(ph));
  vec2 g = dhd * dm / d;
  for (int i = 0; i < ${te}; i++) {
    vec4 sp = uSplash[i];
    float age = t - sp.z;
    float on = step(0.001, sp.w) * step(0.0, age) * step(age, 6.0);
    vec2 ds2 = p - sp.xy;
    float ds = max(length(ds2), 1e-4);
    float r = age * 3.2;
    float x = ds - r;
    float e = exp(-x * x * 0.9);
    float ring = e * sin(x * 3.4);
    float dring = e * (-1.8 * x * sin(x * 3.4) + 3.4 * cos(x * 3.4));
    float crater = exp(-ds * ds * 1.4) * exp(-age * 4.0) * -1.2;
    float k = on * sp.w * exp(-age * 0.9) / (1.0 + r * 0.25);
    h += k * (0.55 * ring + crater);
    g += k * (0.55 * dring + crater * -2.8 * ds) * ds2 / ds;
  }
  return vec3(h, g);
}
`;function Oe(e,o,r,t,a){if(!e.group)return 1;const c=e.group*.45;return 1-c+c*Math.sin((e.dir[0]*r+e.dir[1]*t)*e.k*.11-a*e.omega*.055+o*1.7)*Math.sin((e.dir[1]*r-e.dir[0]*t)*.013+o*2.3+a*.01)}const ee=[0,0,0];function pe(e,o,r,t=1,a=ee){let c=0,l=0,n=0;for(let u=0;u<ae.length;u++){const s=ae[u],d=s.amp*t*Oe(s,u,e,o,r),f=(s.dir[0]*e+s.dir[1]*o)*s.k-r*s.omega+s.phase,i=Math.cos(f);c+=s.chop*d*s.dir[0]*i,l+=d*Math.sin(f),n+=s.chop*d*s.dir[1]*i}return a[0]=c,a[1]=l,a[2]=n,a}function qe(e,o,r,t,a){let c=0;if(t){const l=Math.hypot(e-t.x,o-t.y);c+=t.z*Math.exp(-l*l*.05)*(.55*Math.sin(l*2.2-r*6)+.25)}if(a)for(const l of a){const n=r-l.t0;if(!l.strength||n<0||n>6)continue;const u=Math.hypot(e-l.x,o-l.z),s=n*3.2,d=Math.exp(-((u-s)**2)*.9)*Math.sin((u-s)*3.4),f=Math.exp(-u*u*1.4)*Math.exp(-n*4)*-1.2;c+=l.strength*Math.exp(-n*.9)*(d*.55+f)/(1+s*.25)}return c}function U(e,o,r,t,a=1,c){let l=e,n=o;for(let u=0;u<2;u++)pe(l,n,r,a),l=e-ee[0],n=o-ee[2];return pe(l,n,r,a),ee[1]+qe(e,o,r,t,c)}function Ye(e,o,r,t,a=1,c=[0,1,0],l){const u=U(e-.35,o,r,t,a,l),s=U(e+.35,o,r,t,a,l),d=U(e,o-.35,r,t,a,l),f=U(e,o+.35,r,t,a,l),i=u-s,p=2*.35,h=d-f,w=Math.hypot(i,p,h);return c[0]=i/w,c[1]=p/w,c[2]=h/w,c}const ze=`
uniform vec3 uSkyTop;
uniform vec3 uSkyMid;
uniform vec3 uSkyHorizon;
uniform vec3 uSkyHaze;
uniform vec3 uSunColor;
uniform vec3 uSunDir;

vec3 skyColor(vec3 dir) {
  float y = dir.y;
  float up = clamp(y, 0.0, 1.0);
  vec3 col = mix(uSkyHorizon, uSkyMid, smoothstep(0.0, 0.22, up));
  col = mix(col, uSkyTop, smoothstep(0.2, 0.85, up));
  // warm-white haze band hugging the horizon, stronger toward the sun
  float sunAmt = max(dot(normalize(dir), uSunDir), 0.0);
  float haze = exp(-abs(y) * 9.0);
  col = mix(col, uSkyHaze, haze * (0.22 + 0.5 * pow(sunAmt, 4.0)));
  // below the horizon (seen in reflections at grazing angles)
  col = mix(col, uSkyHorizon * 0.85, smoothstep(0.0, -0.15, y));
  return col;
}

vec3 sunGlow(vec3 dir, float diskPower) {
  float s = max(dot(normalize(dir), uSunDir), 0.0);
  return uSunColor * (pow(s, diskPower) * 3.0 + pow(s, 32.0) * 0.35 + pow(s, 6.0) * 0.12);
}
`,Se=`
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
// value noise with analytic derivatives (iq)
vec3 noised(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec2 du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  float a = hash12(i), b = hash12(i + vec2(1, 0)), c = hash12(i + vec2(0, 1)), d = hash12(i + vec2(1, 1));
  float k1 = b - a, k2 = c - a, k4 = a - b - c + d;
  return vec3(a + k1 * u.x + k2 * u.y + k4 * u.x * u.y, du * vec2(k1 + k4 * u.y, k2 + k4 * u.x));
}
float noise(vec2 p) { return noised(p).x; }
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 3; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; } return v; }
// cellular pattern for foam bubbles
float cells(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); float m = 1.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 o = vec2(hash12(i + g), hash12(i + g + 17.1));
    m = min(m, length(g + o - f));
  }
  return m;
}
`,Xe=`
${Ue}
varying vec3 vWorld;
varying vec3 vNormal;
varying float vJacobian;
varying float vHeight;
varying float vExtra;

void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vec2 p = world.xz;
  WaveOut w = gerstner(p, uTime);
  vec3 pos = world.xyz + w.disp;

  // pointer ripple + splash rings (analytic gradient -> normal)
  vec3 ex = extraWave(pos.xz, uTime);
  pos.y += ex.x;
  vec3 n = w.normal;
  n = normalize(vec3(n.x - ex.y * n.y, n.y, n.z - ex.z * n.y));
  float h0 = ex.x;

  vWorld = pos;
  vNormal = n;
  vJacobian = w.jacobian;
  vHeight = w.disp.y;
  vExtra = h0;
  gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
}
`,Je=`
uniform float uTime;
uniform vec3 uDeep;
uniform vec3 uWater;
uniform vec3 uShallow;
uniform vec3 uScatter;
uniform vec3 uFoam;
uniform float uFoamAmount;
uniform vec4 uRiders[3];   // x, z, dirX, dirZ
uniform float uRiderOn[3];
${ze}
${Se}
varying vec3 vWorld;
varying vec3 vNormal;
varying float vJacobian;
varying float vHeight;
varying float vExtra;

// Two layers of scrolling capillary ripples as a detail normal.
vec3 detailNormal(vec2 p, float fade) {
  vec3 a = noised(p * 0.9 + vec2(uTime * 0.32, uTime * 0.21));
  vec3 b = noised(p * 2.3 - vec2(uTime * 0.41, -uTime * 0.27));
  vec2 g = a.yz * 0.6 + b.yz * 0.4;
  return vec3(-g.x, 1.0 / max(fade, 0.001) * 3.2, -g.y);
}

void main() {
  vec3 viewVec = cameraPosition - vWorld;
  float dist = length(viewVec);
  vec3 V = viewVec / dist;
  float detailFade = 1.0 - smoothstep(18.0, 140.0, dist);

  vec3 N = normalize(vNormal);
  vec3 dn = normalize(detailNormal(vWorld.xz, 0.35 + detailFade));
  N = normalize(N + vec3(dn.x, 0.0, dn.z) * (0.18 + 0.32 * detailFade));
  if (dot(N, V) < 0.02) N = normalize(N + V * (0.02 - dot(N, V)));

  float NdotV = clamp(dot(N, V), 0.0, 1.0);
  float NdotL = clamp(dot(N, uSunDir), 0.0, 1.0);
  // Schlick Fresnel, F0 of water ≈ 0.02
  float F = 0.02 + 0.98 * pow(1.0 - NdotV, 5.0);

  // --- reflection: sky dome + sun
  vec3 R = reflect(-V, N);
  R.y = abs(R.y);
  vec3 refl = skyColor(R) * 0.92 + sunGlow(R, 1400.0) * 0.0;

  // --- water body: absorption gets darker looking straight down (deeper path),
  //     lighter teal at grazing angles; crests thin enough to let light through.
  float crest = clamp((vHeight + 0.6) / 2.2, 0.0, 1.0);
  vec3 body = mix(uDeep, uWater, 0.15 + 0.6 * pow(1.0 - NdotV, 2.0));
  body = mix(body, uShallow, smoothstep(0.45, 1.0, crest) * 0.55);
  // subsurface scattering through the backlit wave tops
  float sss = pow(clamp(dot(V, -uSunDir) * 0.5 + 0.5, 0.0, 1.0), 3.0);
  float thin = smoothstep(0.35, 1.0, crest) * (0.4 + 0.6 * pow(1.0 - NdotV, 2.0));
  body += uScatter * (sss * thin * 0.9 + thin * 0.12);
  // ambient sky light falling into the water
  body *= 0.8 + 0.3 * NdotL;

  vec3 col = mix(body, refl, F);

  // --- sun specular (GGX-ish lobe + tight glitter)
  vec3 H = normalize(uSunDir + V);
  float NdotH = clamp(dot(N, H), 0.0, 1.0);
  float rough = 0.06 + 0.12 * (1.0 - detailFade);
  float a2 = rough * rough;
  float denom = NdotH * NdotH * (a2 - 1.0) + 1.0;
  float ggx = a2 / (3.14159 * denom * denom);
  float glitter = pow(NdotH, 900.0) * step(0.62, noise(vWorld.xz * 6.0 + uTime * 2.0)) * 6.0;
  col += uSunColor * (ggx * F * 2.2 + glitter * detailFade) * NdotL;

  // --- foam: where the surface folds (Jacobian < 1) plus pointer/splash churn
  float churn = smoothstep(0.08, 0.45, abs(vExtra));
  float fold = smoothstep(0.72, 0.2, vJacobian) * uFoamAmount;
  vec2 fp = vWorld.xz;
  // whitewater trail left behind each surfer's board
  float wake = 0.0;
  for (int i = 0; i < 3; i++) {
    if (uRiderOn[i] < 0.5) continue;
    vec2 rel = vWorld.xz - uRiders[i].xy;
    vec2 dir = uRiders[i].zw;
    float along = dot(rel, -dir);
    float lat = dot(rel, vec2(-dir.y, dir.x));
    float width = 0.28 + max(along, 0.0) * 0.11;
    float w = exp(-lat * lat / (width * width)) * smoothstep(-0.9, 0.2, along) * exp(-max(along, 0.0) * 0.22);
    wake = max(wake, w);
  }
  float foamPotential = fold + churn + wake;
  float foam = 0.0;
  if (foamPotential > 0.01) {
    float bubbles = 1.0 - cells(fp * 2.4 + vec2(uTime * 0.12, uTime * 0.05));
    float streaks = fbm(vec2(fp.x * 0.35, fp.y * 1.4) + vec2(0.0, uTime * 0.18));
    float foamTex = smoothstep(0.35, 0.85, bubbles * 0.65 + streaks * 0.75);
    foam = clamp(fold * (0.55 + 0.9 * foamTex) + churn * foamTex * 1.2 + wake * (0.35 + 0.9 * foamTex), 0.0, 1.0);
  }
  foam *= 1.0 - smoothstep(60.0, 160.0, dist) * 0.6;
  vec3 foamLit = uFoam * (0.62 + 0.38 * NdotL) + uSunColor * 0.06 * sss;
  col = mix(col, foamLit, foam * 0.92);

  // --- aerial perspective: haze toward the horizon matches the sky dome
  vec3 fogCol = skyColor(normalize(vec3(-V.x, 0.015, -V.z)));
  float fog = 1.0 - exp(-pow(max(dist - 40.0, 0.0) * 0.0046, 1.5));
  col = mix(col, fogCol, clamp(fog, 0.0, 1.0));

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,Qe=`
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww; // always at the far plane
}
`,Ze=`
uniform float uTime;
uniform vec3 uCloud;
${ze}
${Se}
varying vec3 vDir;
void main() {
  vec3 dir = normalize(vDir);
  vec3 col = skyColor(dir) + sunGlow(dir, 900.0);
  // soft, slowly drifting high clouds projected on a dome
  if (dir.y > 0.0) {
    vec2 uv = dir.xz / (dir.y + 0.12) * 1.4 + vec2(uTime * 0.006, uTime * 0.002);
    float c = fbm(uv * 1.3);
    c = smoothstep(0.52, 0.85, c) * smoothstep(0.0, 0.25, dir.y) * (1.0 - smoothstep(0.55, 0.95, dir.y));
    float lit = pow(max(dot(dir, uSunDir), 0.0), 4.0);
    col = mix(col, mix(uCloud, uSkyHaze, 0.4 + 0.6 * lit), c * 0.55);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,V=e=>new E(e),se=new S(-.28,.16,-1).normalize();function ke(){return{uSkyTop:{value:V(M.abyss)},uSkyMid:{value:V(M.navy).lerp(V(M.steel),.35)},uSkyHorizon:{value:V(M.steel).lerp(V(M.sea),.55)},uSkyHaze:{value:V(M.mist)},uSunColor:{value:V(M.mist).multiplyScalar(1.25)},uSunDir:{value:se.clone()}}}const B=e=>new E(e);function Ke(e,o){const a=new Float32Array((e+1)*(o+1)*3);let c=0;for(let u=0;u<=e;u++){const d=26+-346*Math.pow(u/e,2.15),f=22+(26-d)*1.05;for(let i=0;i<=o;i++){const p=i/o-.5;a[c++]=p*2*f*(1+Math.abs(p)*.6),a[c++]=0,a[c++]=d}}const l=[];for(let u=0;u<e;u++)for(let s=0;s<o;s++){const d=u*(o+1)+s,f=d+1,i=d+o+1,p=i+1;l.push(d,f,i,f,p,i)}const n=new Me;return n.setAttribute("position",new Re(a,3)),n.setIndex(l),n}function et({stateRef:e,quality:o="high"}){const r=v.useRef(),t=v.useMemo(()=>{const[c,l]={low:[140,140],medium:[220,190],high:[300,260]}[o]||[220,190];return Ke(c,l)},[o]);v.useEffect(()=>()=>t.dispose(),[t]);const a=v.useMemo(()=>({uTime:{value:0},uAmp:{value:1},uMouse:{value:new oe},uSplash:{value:Array.from({length:te},()=>new oe(0,0,-100,0))},uDeep:{value:B(M.abyss)},uWater:{value:B(M.navy)},uShallow:{value:B(M.teal)},uScatter:{value:B(M.sea).lerp(B(M.sky),.5)},uFoam:{value:B(M.mist)},uFoamAmount:{value:1},uRiders:{value:[0,1,2].map(()=>new oe)},uRiderOn:{value:[0,0,0]},...ke()}),[]);return O(({clock:c})=>{if(!r.current)return;const l=r.current.uniforms,n=e.current;l.uTime.value=c.elapsedTime,l.uMouse.value.set(n.mouse.x,n.mouse.y,n.mouse.z,0);for(let u=0;u<3;u++){const s=n.riders[u];l.uRiderOn.value[u]=s&&s.visible?1:0,s&&l.uRiders.value[u].set(s.x,s.z,s.dx,s.dz)}for(let u=0;u<te;u++){const s=n.splashes[u];s?l.uSplash.value[u].set(s.x,s.z,s.t0,s.strength):l.uSplash.value[u].set(0,0,-100,0)}}),m.jsx("mesh",{geometry:t,frustumCulled:!1,children:m.jsx("shaderMaterial",{ref:r,vertexShader:Xe,fragmentShader:Je,uniforms:a})})}function tt({stateRef:e}){const{camera:o,raycaster:r,pointer:t,gl:a,clock:c}=we(),l=v.useMemo(()=>new Te(new S(0,1,0),0),[]),n=v.useMemo(()=>new S,[]),u=v.useRef(new ce(0,0)),s=v.useRef(0),d=v.useRef(!1);return v.useEffect(()=>{const f=a.domElement,i=p=>{const h=f.getBoundingClientRect(),w=new ce((p.clientX-h.left)/h.width*2-1,-((p.clientY-h.top)/h.height)*2+1);r.setFromCamera(w,o);const g=new S;if(!r.ray.intersectPlane(l,g))return;const j=e.current,F={x:g.x,z:g.z,t0:c.elapsedTime,strength:1};j.splashes=[F,...j.splashes].slice(0,4),j.bursts.push(F)};return f.addEventListener("pointerdown",i),()=>f.removeEventListener("pointerdown",i)},[a,o,r,l,e,c]),O((f,i)=>{r.setFromCamera(t,o);const p=e.current.mouse;if(r.ray.intersectPlane(l,n)&&n.z>-60){const h=u.current.distanceTo(t)/Math.max(i,.001);u.current.copy(t),s.current=Math.min(.9,s.current+h*.012),d.current||(p.x=n.x,p.y=n.z,d.current=!0),p.x+=(n.x-p.x)*.15,p.y+=(n.z-p.y)*.15}s.current*=Math.pow(.3,i),p.z=s.current}),null}function ot(){const e=v.useRef(),o=v.useMemo(()=>({uTime:{value:0},uCloud:{value:new E(M.sea)},...ke()}),[]);return O(({clock:r})=>{e.current&&(e.current.uniforms.uTime.value=r.elapsedTime)}),m.jsxs("mesh",{scale:500,frustumCulled:!1,renderOrder:-1,children:[m.jsx("sphereGeometry",{args:[1,48,24]}),m.jsx("shaderMaterial",{ref:e,side:Fe,depthWrite:!1,vertexShader:Qe,fragmentShader:Ze,uniforms:o})]})}function nt(e){const o=new Map,r=new Map,t=e.clone();return Le(e,t,function(a,c){o.set(c,a),r.set(a,c)}),t.traverse(function(a){if(!a.isSkinnedMesh)return;const c=a,l=o.get(a),n=l.skeleton.bones;c.skeleton=l.skeleton.clone(),c.bindMatrix.copy(l.bindMatrix),c.skeleton.bones=n.map(function(u){return r.get(u)}),c.bind(c.skeleton,c.bindMatrix)}),t}function Le(e,o,r){r(e,o);for(let t=0;t<e.children.length;t++)Le(e.children[t],o.children[t],r)}const Q=["Hips","Spine","Spine1","Spine2","Neck","Head","LeftShoulder","RightShoulder","LeftArm","RightArm","LeftForeArm","RightForeArm","LeftHand","RightHand","LeftUpLeg","RightUpLeg","LeftLeg","RightLeg","LeftFoot","RightFoot","LeftToeBase","RightToeBase"],H=new S(1,0,0),W=new S(0,1,0),N=new S(0,0,1),de=new _,Z=new _,fe=new _,he=new _,rt=new S,at=new S,st=new S;function it(e,o=[]){const r={};e.traverse(d=>{if(!d.isBone)return;const f=d.name.replace(/^mixamorig[:_]?/,"");Q.includes(f)&&!r[f]&&(r[f]=d)});const t=Q.filter(d=>!r[d]);if(t.length)throw new Error(`Surfer rig is missing bones: ${t.join(", ")}`);const a=o.find(d=>/t-?pose/i.test(d.name));if(a){const d=new Ee(e);d.clipAction(a).play(),d.update(0),d.stopAllAction(),d.uncacheRoot(e)}const c={};Q.forEach(d=>{c[d]=r[d].quaternion.clone()});const l=r.Hips.position.clone();function n(d,f,i){if(!i)return;const p=r[d];p.parent.updateWorldMatrix(!0,!1),e.getWorldQuaternion(he).invert(),p.parent.getWorldQuaternion(Z),Z.premultiply(he),fe.copy(Z).invert(),de.setFromAxisAngle(f,i),p.quaternion.premultiply(Z).premultiply(de).premultiply(fe)}function u(d,f){return d.getWorldPosition(f),e.worldToLocal(f)}function s({crouch:d=.5,lean:f=0,reach:i=.5,look:p=0,twist:h=0,t:w=0}={}){Q.forEach(T=>r[T].quaternion.copy(c[T])),r.Hips.position.copy(l);const g=X.clamp(d,0,1),j=Math.sin(w*1.3)*.02;n("Hips",W,.32+h*.12),n("Hips",H,.12+g*.18),n("Hips",N,-f*.06),n("LeftUpLeg",N,.5),n("RightUpLeg",N,-.5),n("LeftUpLeg",H,-(.55+.75*g)-f*.12),n("RightUpLeg",H,-(.5+.7*g)-f*.12),n("LeftLeg",H,.95+1.15*g),n("RightLeg",H,.9+1.1*g),n("LeftFoot",H,-(.45+.4*g)),n("RightFoot",H,-(.42+.38*g)),n("LeftFoot",N,-.35),n("RightFoot",N,.35),n("Spine",H,.18+g*.22+j),n("Spine1",W,.18+h*.25),n("Spine1",N,-f*.12),n("Spine2",H,.08+g*.08);const F=Math.sin(w*1.9)*.08;n("LeftArm",N,-(1.05-i*.55)+F),n("LeftArm",W,-.35-i*.2),n("LeftForeArm",W,-(.45-i*.3)),n("RightArm",N,1.15-i*.45-F),n("RightArm",W,.55+f*.2),n("RightForeArm",W,.55),n("LeftHand",N,-.2),n("RightHand",N,.25),n("Neck",W,.55+p*.25),n("Head",W,.35+p*.2),n("Head",H,.18+g*.1),e.updateWorldMatrix(!0,!0);const R=u(r.LeftToeBase,rt),y=u(r.RightToeBase,at),x=u(r.LeftFoot,new S),k=u(r.RightFoot,new S),L=Math.min(R.y,y.y,x.y-.06,k.y-.06),A=(x.x+k.x)/2,P=(x.z+k.z+R.z+y.z)/4,z=r.Hips.getWorldPosition(st),$=e.localToWorld(new S(-A,-L+.012,-P)).sub(e.localToWorld(new S));r.Hips.position.copy(r.Hips.parent.worldToLocal(z.add($)))}return{pose:s,bones:r}}function ct({length:e=1.93,width:o=.5,thickness:r=.063,nu:t=96,nv:a=36}={}){const c=o/2,l=y=>c*Math.pow(Math.max(Math.sin(Math.PI*Math.pow(y,.86)),0),.55)*(1-.5*Math.pow(y,7))+c*.3*Math.pow(1-y,9),n=y=>.125*Math.pow(y,3.1)+.045*Math.pow(1-y,2.6),u=y=>Math.max(r*Math.pow(Math.max(Math.sin(Math.PI*Math.pow(y,.92)),0),.5),.01),s=new E(M.mist),d=new E(M.sky),f=new E(M.teal),i=new E(M.abyss),p=new E(M.sky).lerp(new E(M.mist),.35),h=[],w=[],g=new E;for(let y=0;y<=t;y++){const x=y/t,k=(x-.5)*e,L=l(x),A=u(x),P=n(x);for(let z=0;z<a;z++){const $=z/a*Math.PI*2,T=Math.cos($),C=Math.sin($),D=L*Math.sign(T)*Math.pow(Math.abs(T),.45),I=C>=0,q=P+(I?A*.62*Math.pow(C,.75):-A*.38*Math.pow(-C,1.6));h.push(k,q,D);const G=Math.pow(Math.abs(T),6);I?(g.copy(s),Math.abs(D)<.006&&g.copy(f),x<.2&&Math.abs(D)<L*.85&&g.copy(i),g.lerp(d,G)):g.copy(p).lerp(d,G*.6),w.push(g.r,g.g,g.b)}}const j=[];for(let y=0;y<t;y++)for(let x=0;x<a;x++){const k=y*a+x,L=y*a+(x+1)%a,A=(y+1)*a+x,P=(y+1)*a+(x+1)%a;j.push(k,L,A,L,P,A)}const F=h.length/3;h.push(-e/2,n(0),0),w.push(d.r,d.g,d.b);for(let y=0;y<a;y++)j.push(F,(y+1)%a,y);const R=new Me;return R.setAttribute("position",new le(h,3)),R.setAttribute("color",new le(w,3)),R.setIndex(j),R.computeVertexNormals(),{geometry:R,rocker:n,foil:u,length:e}}function lt(e=1){const o=new Pe;o.moveTo(0,0),o.bezierCurveTo(.02,-.04,.05,-.09,.085,-.115),o.bezierCurveTo(.07,-.08,.06,-.03,.105,0),o.lineTo(0,0);const r=new Ce(o,{depth:.006,bevelEnabled:!0,bevelThickness:.002,bevelSize:.002,bevelSegments:2,curveSegments:12});return r.translate(-.05,0,-.003),r.scale(e,e,e),r}const Ae="/ocean-watch-data-detective/models/surfer.glb",ut=1.72;let ne=null;function pt(){if(!ne){const e=ct(),o=lt();ne={...e,fin:o}}return ne}const me=new S(0,1,0),ve=new S,ge=new _,xe=new _,re=new _,K=[0,1,0];function dt({stateRef:e,index:o,laneZ:r=0,speed:t=4.2,offset:a=0,span:c=30,carve:l=1.6,flip:n=!1,tint:u}){const{scene:s,animations:d}=be(Ae),f=pt(),i=v.useRef(),p=v.useRef(),h=v.useRef(null),{model:w,rig:g,scale:j}=v.useMemo(()=>{const x=nt(s);x.traverse(z=>{z.isMesh&&(z.frustumCulled=!1,z.castShadow=!0,z.material=z.material.clone(),z.material.metalness=0,z.material.roughness=.75,z.material.envMapIntensity=.9,u&&(z.material.color=new E(u)))});const k=it(x,d);x.updateWorldMatrix(!0,!0);const L=x.worldToLocal(k.bones.Head.getWorldPosition(new S)),A=x.worldToLocal(k.bones.LeftToeBase.getWorldPosition(new S)),P=Math.abs(L.y-A.y)*1.12||1;return{model:x,rig:k,scale:ut/P}},[s,d,u]);v.useEffect(()=>()=>w.traverse(x=>x.isMesh&&x.material.dispose()),[w]);const F=f.rocker(.5)+f.foil(.5)*.62,R=v.useMemo(()=>new ue({vertexColors:!0,roughness:.32,clearcoat:1,clearcoatRoughness:.18,sheen:.2}),[]),y=v.useMemo(()=>new ue({color:"#0A4174",roughness:.2,transmission:.4,thickness:.01,clearcoat:1}),[]);return O(({clock:x})=>{const k=i.current;if(!k)return;const L=x.elapsedTime,A=e.current,P=n?-1:1,z=L*.55+a,$=((L*t+a*7)%c+c)%c-c/2,T=$*P,C=r+Math.sin(z)*l+Math.sin(z*2.3)*l*.15,D=U(T,C,L,A.mouse,1,A.splashes)-.02,I=h.current&&Math.abs(T-h.current.x)>2,q=I||!h.current?t*P*.016:T-h.current.x,G=I||!h.current?0:C-h.current.z;h.current={x:T,z:C},k.position.set(T,D,C),Ye(T,C,L,A.mouse,1,K,A.splashes),ve.set(K[0],K[1],K[2]),ge.setFromUnitVectors(me,ve),xe.setFromAxisAngle(me,Math.atan2(-G,q)),re.copy(ge).multiply(xe),I?k.quaternion.copy(re):k.quaternion.slerp(re,.18);const je=Math.cos(z)*l*.55,Y=X.clamp(je/1.6,-1,1)*P;p.current&&(p.current.rotation.x=X.lerp(p.current.rotation.x,-Y*.42,.12)),g.pose({crouch:.42+.22*Math.sin(z*2+.6)+Math.abs(Y)*.18,lean:Y,reach:.55+.25*Math.sin(z+1.2),look:Math.sin(z*.7)*.5,twist:Y*.6,t:L+o*3});const ie=Math.hypot(q,G)||1;A.riders[o]={x:T,y:D,z:C,dx:q/ie,dz:G/ie,carve:Math.abs(Y),visible:Math.abs($)<c/2-1}}),m.jsx("group",{ref:i,children:m.jsxs("group",{ref:p,children:[m.jsx("mesh",{geometry:f.geometry,material:R,castShadow:!0}),[[-.83,.13,.08],[-.83,-.13,-.08],[-.9,0,0]].map(([x,k,L],A)=>m.jsx("mesh",{geometry:f.fin,material:y,position:[x,f.rocker(.07)-.02,k],rotation:[Math.PI,L,0]},A)),m.jsx("group",{position:[0,F,0],scale:j,children:m.jsx("primitive",{object:w})})]})})}be.preload(Ae);const ft=`
attribute float aLife;
attribute float aSize;
uniform float uPixelScale;
varying float vLife;
varying float vSize;
void main() {
  vLife = aLife;
  vSize = aSize;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = max(aSize * uPixelScale / -mv.z * (0.45 + 0.55 * aLife), 1.5);
  gl_Position = projectionMatrix * mv;
}
`,ht=`
uniform vec3 uColor;
varying float vLife;
varying float vSize;
void main() {
  if (vLife <= 0.0) discard;
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  float a = smoothstep(0.5, 0.0, d);
  a *= a * smoothstep(0.0, 0.25, vLife) * 0.85;
  a *= clamp(0.22 / vSize, 0.12, 1.0); // large puffs = thin mist
  gl_FragColor = vec4(uColor * (0.85 + 0.3 * (1.0 - d)), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;function mt({stateRef:e,max:o=2400}){const r=v.useRef(),t=v.useMemo(()=>({pos:new Float32Array(o*3),vel:new Float32Array(o*3),life:new Float32Array(o),decay:new Float32Array(o),size:new Float32Array(o),cursor:0,acc:[]}),[o]),a=v.useMemo(()=>new He({vertexShader:ft,fragmentShader:ht,transparent:!0,depthWrite:!1,uniforms:{uColor:{value:new E(M.mist)},uPixelScale:{value:800}}}),[]);v.useEffect(()=>()=>a.dispose(),[a]);const c=(l,n,u,s,d,f,i,p)=>{const h=t.cursor;t.cursor=(t.cursor+1)%o,t.pos.set([l,n,u],h*3),t.vel.set([s,d,f],h*3),t.life[h]=1,t.decay[h]=p,t.size[h]=i};return O(({size:l,camera:n,gl:u},s)=>{a.uniforms.uPixelScale.value=l.height*u.getPixelRatio()*.5/Math.tan(n.fov*Math.PI/360),s=Math.min(s,1/30);const d=e.current;for(d.riders.forEach((i,p)=>{if(!i||!i.visible)return;t.acc[p]=(t.acc[p]||0)+s*(70+i.carve*260);const h=-i.dz,w=i.dx,g=Math.sign(i.carve)||1;for(;t.acc[p]>=1;){t.acc[p]-=1;const j=-.6-Math.random()*.5,F=.22*g+(Math.random()-.5)*.15,R=1.2+i.carve*3.2;c(i.x+i.dx*j+h*F,i.y+.05,i.z+i.dz*j+w*F,-i.dx*(.8+Math.random())+h*g*R*(.6+Math.random()),R*(.9+Math.random()*.9),-i.dz*(.8+Math.random())+w*g*R*(.6+Math.random()),Math.random()<.18?.5+Math.random()*.6:.05+Math.random()*.09,.9+Math.random()*.6)}});d.bursts.length;){const i=d.bursts.shift();for(let p=0;p<340;p++){const h=Math.random()*Math.PI*2,w=p<70,g=w?Math.random()*.8:1.5+Math.random()*3.2;c(i.x+Math.cos(h)*.3,.1,i.z+Math.sin(h)*.3,Math.cos(h)*g,w?5+Math.random()*4:2.5+Math.random()*4.5,Math.sin(h)*g,w?.12+Math.random()*.14:.07+Math.random()*.12,.55+Math.random()*.5)}for(let p=0;p<50;p++){const h=Math.random()*Math.PI*2,w=Math.random()*1.4;c(i.x,.3,i.z,Math.cos(h)*w,1.5+Math.random()*2.5,Math.sin(h)*w,.7+Math.random()*.9,.45+Math.random()*.3)}}for(let i=0;i<o;i++){if(t.life[i]<=0)continue;t.life[i]-=s*t.decay[i];const p=i*3;t.vel[p+1]-=9.81*s;const h=1-s*.6;t.vel[p]*=h,t.vel[p+2]*=h,t.pos[p]+=t.vel[p]*s,t.pos[p+1]+=t.vel[p+1]*s,t.pos[p+2]+=t.vel[p+2]*s,t.pos[p+1]<-1.5&&(t.life[i]=0)}const f=r.current.geometry;f.attributes.position.needsUpdate=!0,f.attributes.aLife.needsUpdate=!0,f.attributes.aSize.needsUpdate=!0}),m.jsx("points",{ref:r,frustumCulled:!1,material:a,renderOrder:2,children:m.jsxs("bufferGeometry",{children:[m.jsx("bufferAttribute",{attach:"attributes-position",args:[t.pos,3]}),m.jsx("bufferAttribute",{attach:"attributes-aLife",args:[t.life,1]}),m.jsx("bufferAttribute",{attach:"attributes-aSize",args:[t.size,1]})]})})}const vt=e=>1-Math.pow(1-e,3);function gt({stateRef:e}){const o=v.useMemo(()=>new S(0,1.1,-6),[]),r=v.useMemo(()=>new S,[]);return O(({camera:t,pointer:a,clock:c},l)=>{const n=c.elapsedTime,u=vt(Math.min(n/4.2,1)),s=1-Math.pow(.03,l),d=U(t.position.x,t.position.z-4,n,null)*.35,f=a.x*2.4+Math.sin(n*.11)*1.2,i=X.lerp(11,3.3,u)+a.y*.9+d,p=X.lerp(34,17,u);t.position.x+=(f-t.position.x)*s,t.position.y+=(i-t.position.y)*s,t.position.z+=(p-t.position.z)*s,r.copy(o).setX(a.x*1.2).setY(o.y+a.y*.4+d*.5),t.lookAt(r),t.rotation.z+=Math.sin(n*.4)*.006,e.current.camera=t.position}),null}function xt(){return m.jsxs(m.Fragment,{children:[m.jsxs(Ve,{resolution:128,frames:1,children:[m.jsx(J,{form:"rect",intensity:1.2,color:M.navy,scale:[40,40,1],position:[0,18,0],"rotation-x":Math.PI/2}),m.jsx(J,{form:"rect",intensity:1.6,color:M.sea,scale:[60,6,1],position:[0,2,-25]}),m.jsx(J,{form:"circle",intensity:6,color:M.mist,scale:6,position:se.clone().multiplyScalar(30).toArray()}),m.jsx(J,{form:"rect",intensity:.6,color:M.teal,scale:[60,6,1],position:[0,-4,10],"rotation-x":-Math.PI/2})]}),m.jsx("hemisphereLight",{args:[M.mist,M.abyss,.55]}),m.jsx("directionalLight",{position:se.clone().multiplyScalar(50).toArray(),intensity:2.4,color:M.mist}),m.jsx("directionalLight",{position:[4,-2,12],intensity:.35,color:M.sea})]})}const ye=[{laneZ:7,speed:5,offset:0,carve:1.7,span:40},{laneZ:-3,speed:5,offset:20/7,carve:2,span:40},{laneZ:-18,speed:6,offset:1.3,carve:2.6,span:64,flip:!0}];function yt({quality:e}){const o=v.useRef({mouse:{x:0,y:-10,z:0},splashes:[],bursts:[],riders:[],camera:null}),r=e==="low"?ye.slice(0,2):ye;return m.jsxs(m.Fragment,{children:[m.jsx(ot,{}),m.jsx(xt,{}),m.jsx(et,{stateRef:o,quality:e}),m.jsx(tt,{stateRef:o}),m.jsx(_e,{fallback:null,children:m.jsx(v.Suspense,{fallback:null,children:r.map((t,a)=>m.jsx(dt,{index:a,stateRef:o,...t},a))})}),m.jsx(mt,{stateRef:o,max:e==="low"?1200:2400}),m.jsx(gt,{stateRef:o})]})}function Mt(){const e=window.matchMedia("(max-width: 768px)").matches,o=navigator.hardwareConcurrency||8,r=navigator.deviceMemory||8;let t="";try{const a=document.createElement("canvas").getContext("webgl2")||document.createElement("canvas").getContext("webgl"),c=a&&a.getExtension("WEBGL_debug_renderer_info");t=c?String(a.getParameter(c.UNMASKED_RENDERER_WEBGL)):""}catch{}return e||o<=4||r<=4||/swiftshader|llvmpipe|software|mali|adreno|powervr/i.test(t)?"low":/intel|apple gpu|uhd|iris/i.test(t)?"medium":"high"}function wt({onReady:e}){const{gl:o,scene:r,camera:t}=we(),a=v.useRef(e);return a.current=e,v.useEffect(()=>{let c=!1;const l=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{var n;return!c&&((n=a.current)==null?void 0:n.call(a))}));return(o.compileAsync?o.compileAsync(r,t):Promise.resolve()).then(l,l),()=>{c=!0}},[o,r,t]),null}function kt({onReady:e}){const o=v.useRef(),[r,t]=v.useState(!0),[a]=v.useState(Mt),[c,l]=v.useState(a==="high"?1.5:1);return v.useEffect(()=>{const n=new IntersectionObserver(([s])=>t(s.isIntersecting),{threshold:.01});o.current&&n.observe(o.current);const u=()=>t(!document.hidden);return document.addEventListener("visibilitychange",u),()=>{n.disconnect(),document.removeEventListener("visibilitychange",u)}},[]),m.jsx("div",{ref:o,className:"ocean-canvas","aria-hidden":"true",children:m.jsxs(Ne,{frameloop:r?"always":"never",dpr:c,camera:{position:[0,11,34],fov:42,near:.1,far:1200},gl:{antialias:!0,powerPreference:"high-performance",stencil:!1},onCreated:({gl:n})=>{n.toneMapping=$e,n.toneMappingExposure=.95},children:[m.jsx(We,{bounds:()=>[45,58],onDecline:()=>l(n=>Math.max(.75,n-.25)),onIncline:()=>l(n=>Math.min(a==="high"?1.75:1.25,n+.25)),flipflops:3,onFallback:()=>l(.75)}),m.jsx(yt,{quality:a}),m.jsx(wt,{onReady:e})]})})}export{kt as default};
