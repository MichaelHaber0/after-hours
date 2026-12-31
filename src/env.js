import * as THREE from 'three';
import { G, rnd, rr, lerp0, smooth } from './util.js';
import { night } from './world.js';

const KEYS = [ // hour, sky top, horizon, sun colour, sun power, hemi power
  [0, '#030512', '#111a33', '#6f8cff', .35, .28], [5, '#070b1f', '#2a2444', '#6f8cff', .3, .3], [6.5, '#34508c', '#ff9a6a', '#ffb27a', 1.6, .65],
  [9, '#3f7fd0', '#bcd9f2', '#fff1dc', 2.6, 1], [15, '#3a78c8', '#c6ddf0', '#ffeccc', 2.7, 1], [17.8, '#3d5a9c', '#ffad66', '#ff9c4a', 2.2, .75],
  [19.3, '#1c2457', '#c25a72', '#ff6a50', .9, .5], [20.5, '#060a1d', '#1b2244', '#7f9cff', .38, .32], [24, '#030512', '#111a33', '#6f8cff', .35, .28],
];
export function createSky(scene) {
  const uni = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() }, stars: { value: 0 }, time: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), new THREE.ShaderMaterial({
    uniforms: uni, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 top,hor,sunDir,sunCol; uniform float stars,time; varying vec3 d;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.);
        vec3 c=mix(hor,top,pow(y,.55));
        float s=max(dot(v,sunDir),0.); c+=sunCol*(pow(s,900.)*6.+pow(s,12.)*.22);
        vec2 uv=v.xz/(v.y+.25)*1.6+vec2(time*.004,0.);
        float cl=n(uv)*.55+n(uv*2.3)*.3+n(uv*5.1)*.15; cl=smoothstep(.52,.85,cl)*smoothstep(.02,.25,v.y);
        c=mix(c,hor*1.15+sunCol*.08,cl*.6);
        vec2 st=floor(v.xz/(abs(v.y)+.4)*260.); c+=vec3(step(.9965,h(st)))*stars*(1.-cl)*smoothstep(.05,.3,v.y);
        gl_FragColor=vec4(c,1.); }`,
  }));
  dome.renderOrder = -1; dome.frustumCulled = false; scene.add(dome);
  const sun = new THREE.DirectionalLight(); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 220 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .04;
  const hemi = new THREE.HemisphereLight('#bcd4ff', '#4a4030', 1);
  scene.add(sun, sun.target, hemi);
  scene.fog = new THREE.FogExp2('#888', .006);
  const rainGeo = new THREE.BufferGeometry(), rp = new Float32Array(2400 * 6);
  for (let i = 0; i < 2400; i++) { const x = rr(-25, 25), y = rr(0, 18), z = rr(-25, 25); rp.set([x, y, z, x + .03, y + .45, z], i * 6); }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#a8c0dd', transparent: true, opacity: .35 }));
  rain.visible = false; scene.add(rain);
  const a = new THREE.Color(), b = new THREE.Color();
  return {
    sun, rain,
    update(minutes, pos, t, dt, inside, gloom = 0) {
      const hr = (minutes / 60) % 24;
      let i = 0; while (KEYS[i + 1][0] < hr) i++;
      const k0 = KEYS[i], k1 = KEYS[i + 1], f = (hr - k0[0]) / (k1[0] - k0[0]);
      const col = (n, out) => out.copy(a.set(k0[n])).lerp(b.set(k1[n]), f);
      col(1, uni.top.value); col(2, uni.hor.value); col(3, uni.sunCol.value);
      if (G.rain) { uni.top.value.lerp(a.set('#242b36'), .7); uni.hor.value.lerp(a.set('#4a525e'), .65); }
      const toon = G.mode?.toon > .5, moon = G.mode?.moon > .5;
      if (toon) { uni.top.value.set('#1f8cff'); uni.hor.value.set('#aee6ff'); }
      if (moon) { uni.top.value.set('#05031a'); uni.hor.value.set('#2a1a5a'); }
      const day = smooth(5.2, 7, hr) * (1 - smooth(18.8, 20.6, hr));
      const ang = day > .02 ? ((hr - 5.5) / 15) * Math.PI : .9;
      uni.sunDir.value.set(Math.cos(ang), Math.max(.12, Math.sin(ang)), .45).normalize();
      uni.stars.value = 1 - day; uni.time.value = t; dome.position.copy(pos);
      sun.color.copy(uni.sunCol.value); sun.intensity = lerp0(k0[4], k1[4], f) * (G.rain ? .4 : 1);
      sun.position.copy(uni.sunDir.value).multiplyScalar(90).add(pos); sun.target.position.copy(pos);
      hemi.intensity = lerp0(k0[5], k1[5], f) * (inside ? 1.25 : 1);
      scene.fog.color.copy(uni.hor.value).multiplyScalar(.85);
      const forest = smooth(-115, -150, pos.x);
      scene.fog.density = .0045 + forest * .014 + (1 - day) * .002 + (G.rain ? .006 : 0);
      scene.environmentIntensity = inside ? .35 : .12 + day * .33;
      if (gloom) { sun.intensity *= 1 - gloom; hemi.intensity *= 1 - gloom * .65; scene.environmentIntensity *= 1 - gloom * .5; scene.fog.color.lerp(a.set('#1a0826'), gloom); scene.fog.density += (.022 - scene.fog.density) * gloom; }
      if (moon) uni.stars.value = 1;
      if (toon) { uni.stars.value = 0; sun.intensity = 2.8; hemi.intensity = 1.7; sun.color.set('#fff6dd'); scene.fog.color.set('#aee6ff'); scene.fog.density = .0035; scene.environmentIntensity = .5; }
      if (G.hell) { uni.top.value.set('#120000'); uni.hor.value.set('#c22a00'); uni.sunCol.value.set('#ff5a00'); uni.stars.value = 0; sun.color.set('#ff7a3a'); sun.intensity = 1.1; hemi.intensity = 1; scene.environmentIntensity = .25; scene.fog.color.set('#4a0c00'); scene.fog.density = .013; rain.visible = false; }
      else if (G.eerie) { uni.top.value.setHSL((t * .07) % 1, .9, .18); uni.hor.value.setHSL((t * .07 + .4) % 1, .9, .45); scene.fog.color.copy(uni.hor.value).multiplyScalar(.6); scene.fog.density = .014; uni.stars.value = 1; }
      const n = 1 - day;
      night.windows.emissiveIntensity = n * 1.3; night.bulbs.emissiveIntensity = .1 + n * 3.5;
      night.lamps.forEach((l) => (l.intensity = n * 30));
      rain.visible = G.rain && !inside && !G.hell;
      if (rain.visible) { rain.position.set(pos.x, pos.y - 2 - ((t * 16) % 6), pos.z); }
      return day;
    },
  };
}
