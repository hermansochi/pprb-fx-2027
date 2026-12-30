import * as THREE from 'three';

let snowRenderer, snowScene, snowParticles;
let turboMode = false;
export function setSnowTurbo(val) { turboMode = val; if (snowParticles) { snowParticles.material.color.setHex(val ? 0xffd166 : 0xffffff); snowParticles.material.size = val ? 20 : 14; } }
const particleNum = 2800;
const maxRange = 2600;
const minRange = maxRange / 2;
const velocities = [];

function getSnowTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const r = size / 2;

  const gradient = ctx.createRadialGradient(r, r, 0, r, r, r);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
  gradient.addColorStop(0.5, 'rgba(200, 250, 255, 0.55)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function initSnow() {
  snowScene = new THREE.Scene();

  snowRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  snowRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  snowRenderer.setSize(window.innerWidth, window.innerHeight);
  snowRenderer.setClearColor(0x000000, 0);

  const dom = snowRenderer.domElement;
  dom.style.position = 'fixed';
  dom.style.inset = '0';
  dom.style.pointerEvents = 'none';
  dom.style.zIndex = '10';
  document.body.insertBefore(dom, document.body.firstChild);

  const positions = new Float32Array(particleNum * 3);
  for (let i = 0; i < particleNum; i++) {
    positions[i * 3] = Math.random() * maxRange - minRange;
    positions[i * 3 + 1] = Math.random() * maxRange - minRange;
    positions[i * 3 + 2] = Math.random() * maxRange - minRange;

    velocities.push({
      x: (Math.random() * 6 - 3) * 0.15,
      y: -(Math.random() * 1.4 + 0.6),
      z: (Math.random() * 6 - 3) * 0.15
    });
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const material = new THREE.PointsMaterial({
    size: 14,
    color: 0xffffff,
    map: getSnowTexture(),
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  snowParticles = new THREE.Points(geometry, material);
  snowScene.add(snowParticles);
}


const fireworks = [];
const fwPalettes = [
  [0xff3355, 0xff85a1, 0xfff0f3],
  [0x00ffff, 0x7fffff, 0x00b4d8],
  [0xffd166, 0xff9f1c, 0xffffff]
];

export function spawnFirework(clientX, clientY, camera) {
  if (!snowScene || !camera) return;
  const ndcX = (clientX / window.innerWidth) * 2 - 1;
  const ndcY = -(clientY / window.innerHeight) * 2 + 1;
  const vec = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(camera);
  const dir = vec.sub(camera.position).normalize();
  const dist = (150 - camera.position.z) / dir.z;
  const origin = camera.position.clone().add(dir.multiplyScalar(dist));

  const count = 130;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const vels = [];
  const palette = fwPalettes[Math.floor(Math.random() * fwPalettes.length)];

  for (let i = 0; i < count; i++) {
    positions[i * 3] = origin.x;
    positions[i * 3 + 1] = origin.y;
    positions[i * 3 + 2] = origin.z;
    const c = new THREE.Color(palette[Math.floor(Math.random() * palette.length)]);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const speed = 6 + Math.random() * 14;
    vels.push({
      x: Math.sin(phi) * Math.cos(theta) * speed,
      y: Math.sin(phi) * Math.sin(theta) * speed,
      z: Math.cos(phi) * speed
    });
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 18,
    map: getSnowTexture(),
    vertexColors: true,
    transparent: true,
    opacity: 1,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const points = new THREE.Points(geo, mat);
  snowScene.add(points);
  fireworks.push({ points, vels, life: 1.0 });
}

function updateFireworks() {
  for (let f = fireworks.length - 1; f >= 0; f--) {
    const fw = fireworks[f];
    const pos = fw.points.geometry.attributes.position.array;
    for (let i = 0; i < fw.vels.length; i++) {
      const v = fw.vels[i];
      v.x *= 0.96;
      v.y = v.y * 0.96 - 0.18;
      v.z *= 0.96;
      pos[i * 3] += v.x;
      pos[i * 3 + 1] += v.y;
      pos[i * 3 + 2] += v.z;
    }
    fw.points.geometry.attributes.position.needsUpdate = true;
    fw.life -= 0.018;
    fw.points.material.opacity = Math.max(0, fw.life);
    if (fw.life <= 0) {
      snowScene.remove(fw.points);
      fw.points.geometry.dispose();
      fw.points.material.dispose();
      fireworks.splice(f, 1);
    }
  }
}

export function updateSnow(camera, timeStamp = performance.now()) {
  if (!snowParticles || !snowRenderer || !camera) return;

  const posAttr = snowParticles.geometry.attributes.position;
  const arr = posAttr.array;

  for (let i = 0; i < particleNum; i++) {
    const v = velocities[i];
    const ix = i * 3;
    const iy = ix + 1;
    const iz = ix + 2;

    arr[ix] += Math.sin(timeStamp * 0.001 * v.x) * 0.35;
    arr[iy] += v.y * (turboMode ? 2.8 : 1);
    arr[iz] += Math.cos(timeStamp * 0.0015 * v.z) * 0.35;

    if (arr[iy] < -minRange) {
      arr[iy] = minRange;
    }
  }

  posAttr.needsUpdate = true;
  updateFireworks();
  snowRenderer.render(snowScene, camera);
}

export function resizeSnow() {
  if (!snowRenderer) return;
  snowRenderer.setSize(window.innerWidth, window.innerHeight);
}
