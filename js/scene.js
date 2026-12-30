import * as THREE from 'three';
import { TrackballControls } from 'three/addons/controls/TrackballControls.js';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';
import TWEEN from 'tween';
import { initSnow, updateSnow, resizeSnow, setSnowTurbo, spawnFirework } from './snow.js?v=1.0.51';
import { mainGreetingLines, mainGreetingLinesMobile, randomOrderLines, randomOrderLinesMobile } from './data.js?v=1.0.51';

export let camera, scene, renderer, controls;
export let homeCameraZ = 2200;
export function setHomeCameraZ(z) { homeCameraZ = z; }
let springTimeout = null;
let springTweens = [];
export const letterObjects = [];
export const tableCardObjects = [];
export let memberCardObj = null;
export let memberWrapperEl = null;
export let authorCardObj = null;

let isInitialized = false;

export function hideCard(obj) {
  if (!obj) return;
  obj.visible = true;
  if (obj.element) {
    obj.element.style.opacity = '0';
    obj.element.style.pointerEvents = 'none';
  }
}

export function showCard(obj) {
  if (!obj) return;
  obj.visible = true;
  if (obj.element) {
    obj.element.style.visibility = 'visible';
    obj.element.style.opacity = '1';
    obj.element.style.pointerEvents = 'auto';
  }
}

export function parkCard(obj) {
  if (!obj) return;
  hideCard(obj);
  obj.position.set(0, 0, 6000);
  obj.rotation.set(0, 0, 0);
}

export function initScene(onCardClick, onRestartClick) {
  if (isInitialized) return;
  isInitialized = true;

  camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 1, 10000);
  camera.position.z = 2200;
  scene = new THREE.Scene();

  const countChars = (arr) => arr.join("").replace(/\s/g, "").length;
  const maxChars = Math.max(
    countChars(mainGreetingLines),
    countChars(mainGreetingLinesMobile),
    countChars(randomOrderLines),
    countChars(randomOrderLinesMobile)
  );

  for (let i = 0; i < maxChars; i++) {
    const el = document.createElement('div');
    el.className = 'letter-tile';
    el.style.opacity = '0';
    const obj = new CSS3DObject(el);
    obj.visible = false;
    obj.position.set(
      Math.random() * 5000 - 2500,
      Math.random() * 5000 - 2500,
      Math.random() * 5000 - 2500
    );
    scene.add(obj);
    letterObjects.push(obj);
  }

  memberWrapperEl = document.createElement("div");
  memberWrapperEl.className = "member-card-flat";
  memberWrapperEl.innerHTML = `
    <div id="faceFront" class="flat-content">
      <div class="card-header">
        <span id="cIndex">#01 / 14</span>
        
      </div>
      <div class="card-ticker" id="cTicker">ЮВ</div>
      <div class="card-fullname" id="cName">ФИО</div>
      <div>
        <div class="card-role" id="cRole">Role</div>
        <div class="card-hint">Нажмите на карточку для пожелания</div>
      </div>
    </div>
    <div id="faceBack" class="flat-content" style="display:none;">
      <div class="wish-title" id="cBackName">Пожелание</div>
      <div class="wish-text" id="cWishText">Текст пожелания</div>
      <div class="card-hint">Нажмите, чтобы обновить пожелание</div>
    </div>
  `;
  memberWrapperEl.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    onCardClick();
  });

  memberCardObj = new CSS3DObject(memberWrapperEl);
  scene.add(memberCardObj);
  parkCard(memberCardObj);

  const authorEl = document.createElement('div');
  authorEl.className = 'author-card';
  authorEl.innerHTML = `
    <div class="author-photo-wrap" id="authorPhotoWrap" title="Нажми 3 раза...">
      <img src="herman.jpg" alt="Герман" onerror="this.style.display='none'" />
    </div>
    <div class="author-signature">Искренне ваш — Герман</div>
    <div class="secret-badge" id="secretBadge">★ TURBO LUCK 2027 UNLOCKED ★</div>
    <button class="restart-btn" id="restartBtn">Запустить с начала</button>
  `;
  let photoClicks = 0;
  let photoClickTimer = null;
  const photoWrap = authorEl.querySelector("#authorPhotoWrap");
  photoWrap.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    photoClicks++;
    clearTimeout(photoClickTimer);
    photoClickTimer = setTimeout(() => { photoClicks = 0; }, 1200);
    if (photoClicks >= 3) {
      photoClicks = 0;
      triggerTurboEasterEgg();
    }
  });
  const rBtn = authorEl.querySelector('#restartBtn');
  rBtn.addEventListener('pointerdown', onRestartClick);
  rBtn.addEventListener('click', onRestartClick);

  authorCardObj = new CSS3DObject(authorEl);
  scene.add(authorCardObj);
  parkCard(authorCardObj);

  renderer = new CSS3DRenderer();
  renderer.setSize(window.innerWidth, window.innerHeight);
  resizeSnow();
  document.getElementById('container').appendChild(renderer.domElement);

  controls = new TrackballControls(camera, renderer.domElement);
  controls.noPan = true;
  controls.minDistance = 600;
  controls.maxDistance = 4500;
  controls.addEventListener('change', render);

  controls.addEventListener('start', () => {
    if (springTimeout) { clearTimeout(springTimeout); springTimeout = null; }
    springTweens.forEach(t => t.stop());
    springTweens = [];
  });

  controls.addEventListener('end', () => {
    if (springTimeout) clearTimeout(springTimeout);
    springTimeout = setTimeout(() => {
      const tPos = new TWEEN.Tween(camera.position)
        .to({ x: 0, y: 0, z: homeCameraZ }, 4000)
        .easing(TWEEN.Easing.Sinusoidal.InOut)
        .start();
      const tUp = new TWEEN.Tween(camera.up)
        .to({ x: 0, y: 1, z: 0 }, 4000)
        .easing(TWEEN.Easing.Sinusoidal.InOut)
        .start();
      const tTarget = new TWEEN.Tween(controls.target)
        .to({ x: 0, y: 0, z: 0 }, 4000)
        .easing(TWEEN.Easing.Sinusoidal.InOut)
        .start();
      springTweens = [tPos, tUp, tTarget];
    }, 350);
  });

    initSnow();

  let lastTapTime = 0;
  window.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    const now = performance.now();
    if (now - lastTapTime < 320) {
      spawnFirework(e.clientX, e.clientY, camera);
      lastTapTime = 0;
    } else {
      lastTapTime = now;
    }
  });

  window.addEventListener('resize', onWindowResize);
}

export function morphLettersToLines(lines, duration = 1600, tileScale = 1) {
  const layout = [];
  const charStepX = 76 * tileScale;
  const lineStepY = 104 * tileScale;
  const startY = ((lines.length - 1) / 2) * lineStepY;

  lines.forEach((line, rowIdx) => {
    const chars = Array.from(line);
    const startX = -((chars.length - 1) / 2) * charStepX;
    chars.forEach((ch, colIdx) => {
      if (ch !== ' ') {
        const isAccent = line.includes('2027') || line.includes('Команда') || line.includes('СОРАТНИКИ') || line.includes('КОНВЕРСИИ') || line.includes('СЛУЧАЙНОМ') || line.includes('ПОРЯДКЕ') || line.includes('ПОЗДРАВЛЯЮ');
        layout.push({
          char: ch, x: startX + colIdx * charStepX, y: startY - rowIdx * lineStepY, z: 0, accent: isAccent
        });
      }
    });
  });

  letterObjects.forEach((obj, i) => {
    if (i < layout.length) {
      const item = layout[i];
      obj.visible = true;
      obj.element.textContent = item.char;
      const tileThemes = ['role-po', 'role-dev', 'role-ops', 'role-qa', 'role-analyst', 'role-creative', 'role-other'];
      const rndTheme = tileThemes[Math.floor(Math.random() * tileThemes.length)];
      obj.element.className = 'letter-tile ' + rndTheme + (item.accent ? ' accent' : '');
      new TWEEN.Tween(obj.position).to({ x: item.x, y: item.y, z: item.z }, Math.random() * 600 + duration * 0.65).easing(TWEEN.Easing.Exponential.InOut).start();
      new TWEEN.Tween(obj.rotation).to({ x: 0, y: 0, z: 0 }, duration).easing(TWEEN.Easing.Exponential.InOut).start();
      new TWEEN.Tween(obj.scale).to({ x: tileScale, y: tileScale, z: tileScale }, duration).easing(TWEEN.Easing.Exponential.InOut).start();
    } else {
      const uAng = Math.random() * Math.PI * 2; const uDist = 5800 + Math.random() * 2000; new TWEEN.Tween(obj.position).to({ x: Math.cos(uAng) * uDist, y: Math.sin(uAng) * uDist, z: -2500 }, duration).easing(TWEEN.Easing.Exponential.InOut).onComplete(() => { obj.visible = false; obj.element.style.opacity = '0'; }).start();
    }
  });

  const maxLineLen = Math.max(...lines.map(l => l.length));
  const totalWidth = maxLineLen * charStepX;
  const totalHeight = lines.length * lineStepY;
  const vFovRad = THREE.MathUtils.degToRad(camera.fov / 2);
  const tanHalfV = Math.tan(vFovRad);
  const tanHalfH = tanHalfV * camera.aspect;
  const zForWidth = (totalWidth / 2) / tanHalfH;
  const zForHeight = (totalHeight / 2) / tanHalfV;
  const neededZ = Math.max(1450, Math.max(zForWidth, zForHeight) * 1.18);
  setHomeCameraZ(neededZ);
  new TWEEN.Tween(camera.position).to({ x: 0, y: 0, z: neededZ }, duration).easing(TWEEN.Easing.Exponential.InOut).start();
}

export function scatterAllLetters(duration = 1200) {
  letterObjects.forEach((obj) => {
    if (!obj.visible) return;
    const angle = Math.random() * Math.PI * 2;
    const dist = 5800 + Math.random() * 2200;
    new TWEEN.Tween(obj.rotation)
      .to({ x: Math.random() * Math.PI * 2, y: Math.random() * Math.PI * 2, z: Math.random() * Math.PI }, duration)
      .easing(TWEEN.Easing.Exponential.In)
      .start();
    new TWEEN.Tween(obj.position)
      .to({ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, z: -2000 - Math.random() * 2000 }, Math.random() * 350 + duration)
      .easing(TWEEN.Easing.Exponential.In)
      .onComplete(() => {
        obj.visible = false;
        obj.element.style.opacity = '0';
      })
      .start();
  });
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  resizeSnow();
  updateSnow(camera, timeStamp);
  render();
}

export function animate(timeStamp) {
  requestAnimationFrame(animate);
  TWEEN.update();
  controls.update();
  updateSnow(camera, timeStamp);
  render();
}

export function render() {
  renderer.render(scene, camera);
}


export function buildPeriodicTable(members, getInitialsFn, getRoleClassFn, getWishFn) {
  // Очищаем старые мини-карточки, если перезапуск
  while (tableCardObjects.length > 0) {
    const oldObj = tableCardObjects.pop();
    scene.remove(oldObj);
  }

  // Генерируем координаты в духе периодической таблицы (8 колонок, с вырезом сверху)
  const slots = [];
  const cols = 8;
  // Ряд 0: только 1-я и 8-я колонки (как H и He)
  slots.push({ col: 0, row: 0 }, { col: 7, row: 0 });
  // Ряд 1: колонки 0, 1 и 6, 7 (как Li, Be ... B, C)
  slots.push({ col: 0, row: 1 }, { col: 1, row: 1 }, { col: 6, row: 1 }, { col: 7, row: 1 });
  // Остальные ряды: все 8 колонок подряд
  let r = 2;
  while (slots.length < members.length) {
    for (let c = 0; c < cols && slots.length < members.length; c++) {
      slots.push({ col: c, row: r });
    }
    r++;
  }

  const totalRows = r;
  const stepX = 158;
  const stepY = 194;
  const isPortrait = window.innerHeight > window.innerWidth;

  // Сдвиг всей таблицы чуть влево и вверх на десктопе (или вверх на телефоне)
  const offsetX = isPortrait ? 0 : -210;
  const offsetY = isPortrait ? 150 : 45;
  const baseZ = isPortrait ? -150 : -120;

  members.forEach((m, i) => {
    const el = document.createElement("div");
    el.className = "mini-table-card " + getRoleClassFn(m.role);
    el.innerHTML = `
      <div class="mini-num">${i + 1}</div>
      <div class="mini-ticker">${getInitialsFn(m.name)}</div>
      <div class="mini-name">${m.name}</div>
      <div class="mini-wish-box"></div>
      <div class="mini-role">${m.role}</div>
    `;

    const obj = new CSS3DObject(el);
    // Стартовая позиция далеко за пределами экрана
    const angle = Math.random() * Math.PI * 2;
    const dist = 3600 + Math.random() * 1400;
    obj.position.set(
      Math.cos(angle) * dist,
      Math.sin(angle) * dist,
      (Math.random() - 0.5) * 3000
    );
    obj.rotation.set(
      (Math.random() - 0.5) * 2,
      (Math.random() - 0.5) * 2,
      (Math.random() - 0.5) * 2
    );
    scene.add(obj);
    tableCardObjects.push(obj);

    const slot = slots[i];
    const targetX = (slot.col - (cols - 1) / 2) * stepX + offsetX;
    const targetY = ((totalRows - 1) / 2 - slot.row) * stepY + offsetY;

    const dur = 1100 + Math.random() * 800;
    new TWEEN.Tween(obj.position)
      .to({ x: targetX, y: targetY, z: baseZ }, dur)
      .easing(TWEEN.Easing.Exponential.Out)
      .start();

    new TWEEN.Tween(obj.rotation)
      .to({ x: 0, y: 0, z: 0 }, dur)
      .easing(TWEEN.Easing.Exponential.Out)
      .start();

    obj.userData = { homeX: targetX, homeY: targetY, homeZ: baseZ, zoomed: false };
    el.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      const isZoomed = obj.userData.zoomed;
      // Возвращаем все остальные карточки на место
      tableCardObjects.forEach(other => {
        if (other !== obj && other.userData && other.userData.zoomed) {
          other.userData.zoomed = false;
          other.element.classList.remove("zoomed");
          new TWEEN.Tween(other.position).to({ x: other.userData.homeX, y: other.userData.homeY, z: other.userData.homeZ }, 450).easing(TWEEN.Easing.Cubic.Out).start();
          new TWEEN.Tween(other.scale).to({ x: 1, y: 1, z: 1 }, 450).easing(TWEEN.Easing.Cubic.Out).start();
        }
      });

      if (!isZoomed) {
        obj.userData.zoomed = true;
        const wishBox = el.querySelector(".mini-wish-box");
        if (wishBox && getWishFn) wishBox.textContent = getWishFn();
        el.classList.add("zoomed");
        new TWEEN.Tween(obj.position).to({ x: 0, y: 40, z: 420 }, 500).easing(TWEEN.Easing.Exponential.Out).start();
        new TWEEN.Tween(obj.scale).to({ x: 2.15, y: 2.15, z: 2.15 }, 500).easing(TWEEN.Easing.Exponential.Out).start();
      } else {
        obj.userData.zoomed = false;
        el.classList.remove("zoomed");
        new TWEEN.Tween(obj.position).to({ x: obj.userData.homeX, y: obj.userData.homeY, z: obj.userData.homeZ }, 450).easing(TWEEN.Easing.Cubic.Out).start();
        new TWEEN.Tween(obj.scale).to({ x: 1, y: 1, z: 1 }, 450).easing(TWEEN.Easing.Cubic.Out).start();
      }
    });
  });
}

export function triggerTurboEasterEgg() {
  setSnowTurbo(true);
  const badge = document.getElementById("secretBadge");
  if (badge) badge.classList.add("active");

  tableCardObjects.forEach((obj, idx) => {
    setTimeout(() => {
      new TWEEN.Tween(obj.rotation)
        .to({ y: obj.rotation.y + Math.PI * 2 }, 4000)
        .easing(TWEEN.Easing.Sinusoidal.InOut)
        .start();
    }, idx * 35);
  });
}

export function clearPeriodicTable() {
  setSnowTurbo(false);
  const badge = document.getElementById("secretBadge");
  if (badge) badge.classList.remove("active");
  while (tableCardObjects.length > 0) {
    const obj = tableCardObjects.pop();
    scene.remove(obj);
  }
}

export { TWEEN };
