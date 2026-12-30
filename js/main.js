import {
  rawTeamMembers, mainGreetingLines, mainGreetingLinesMobile, randomOrderLines, randomOrderLinesMobile,
  loadVersion, loadExternalData, preloadAudio, preloadImage,
  getRandomWish, shuffleArray, getInitials
} from './data.js?v=1.0.51';
import { startPlaylist } from './audio.js?v=1.0.51';
import {
  camera, setHomeCameraZ, letterObjects, memberCardObj, memberWrapperEl, authorCardObj,
  TWEEN, initScene, animate, parkCard, showCard, morphLettersToLines, scatterAllLetters, buildPeriodicTable, clearPeriodicTable
} from './scene.js?v=1.0.51';

let stage = 'intro';
let shuffledMembers = [];
let currentMemberIdx = 0;
let isCardFlipped = false;

let timerAnimationId = null;
const nextContainer = document.getElementById('next-container');
const nextProgress = document.getElementById('next-progress');
const nextBtn = document.getElementById('nextBtn');

const CIRC = 2 * Math.PI * 40;

function setProgress(pct, status) {
  pct = Math.max(0, Math.min(100, pct));
  const circle = document.getElementById('plCircle');
  const bar = document.getElementById('plBar');
  const label = document.getElementById('plPct');
  const st = document.getElementById('plStatus');
  if (circle) circle.style.strokeDashoffset = String(CIRC * (1 - pct / 100));
  if (bar) bar.style.width = pct + '%';
  if (label) label.textContent = Math.round(pct) + '%';
  if (st && status) st.textContent = status;
}

function clearAllTimers() {
  if (timerAnimationId) {
    cancelAnimationFrame(timerAnimationId);
    timerAnimationId = null;
  }
  nextProgress.style.width = '0%';
}

function startNextBarTimer(seconds, onComplete) {
  if (timerAnimationId) cancelAnimationFrame(timerAnimationId);
  const startTime = performance.now();
  const durationMs = seconds * 1000;

  function tick(now) {
    const elapsed = now - startTime;
    nextProgress.style.width = Math.min(100, (elapsed / durationMs) * 100) + '%';
    if (elapsed < durationMs) {
      timerAnimationId = requestAnimationFrame(tick);
    } else {
      timerAnimationId = null;
      onComplete();
    }
  }
  timerAnimationId = requestAnimationFrame(tick);
}

function goToGreetingStage() {
  stage = 'greeting';
  clearAllTimers();
  TWEEN.removeAll();
  parkCard(memberCardObj);
  parkCard(authorCardObj);

  letterObjects.forEach(obj => {
    obj.visible = true;
    obj.element.style.opacity = '1';
    const angle = Math.random() * Math.PI * 2;
    const radius = 4400 + Math.random() * 2000;
    obj.position.set(
      Math.cos(angle) * radius,
      Math.sin(angle) * radius,
      -2500 + (Math.random() - 0.5) * 2000
    );
    obj.rotation.set(Math.random() * Math.PI * 2, Math.random() * Math.PI * 2, Math.random() * Math.PI);
  });

  const isPortrait = window.innerHeight > window.innerWidth;
  morphLettersToLines(isPortrait ? mainGreetingLinesMobile : mainGreetingLines, 1700, isPortrait ? 0.92 : 0.85);
  nextContainer.style.display = 'flex';
  startNextBarTimer(10, () => goToRandomIntroStage());
}

function goToRandomIntroStage() {
  stage = 'random_intro';
  clearAllTimers();
  const isPortrait = window.innerHeight > window.innerWidth;
  morphLettersToLines(isPortrait ? randomOrderLinesMobile : randomOrderLines, 1400, 1.15);

  startNextBarTimer(5, async () => {
    if (rawTeamMembers.length === 0) await loadExternalData();
    if (rawTeamMembers.length === 0) {
      goToAuthorStage();
      return;
    }
    assignRandomRoleThemes();
    shuffledMembers = shuffleArray(rawTeamMembers);
    currentMemberIdx = 0;
    goToMemberStage(0);
  });
}

const themePool = ["role-po", "role-dev", "role-ops", "role-qa", "role-analyst", "role-creative", "role-other"];
let roleThemeMap = {};

function assignRandomRoleThemes() {
  const shuffledThemes = shuffleArray(themePool);
  const uniqueRoles = [...new Set(rawTeamMembers.map(m => (m.role || "other").toLowerCase().trim()))];
  roleThemeMap = {};
  uniqueRoles.forEach((role, idx) => {
    roleThemeMap[role] = shuffledThemes[idx % shuffledThemes.length];
  });
}

function getRoleThemeClass(role) {
  const key = (role || "other").toLowerCase().trim();
  return roleThemeMap[key] || "role-dev";
}

function goToMemberStage(index) {
  if (!shuffledMembers || shuffledMembers.length === 0 || index < 0 || index >= shuffledMembers.length) {
    goToAuthorStage();
    return;
  }

  stage = 'member';
  clearAllTimers();
  TWEEN.removeAll();

  if (index === 0) scatterAllLetters(1100);

  const member = shuffledMembers[index];
  isCardFlipped = false;
  memberWrapperEl.className = 'member-card-flat ' + getRoleThemeClass(member.role);
  document.getElementById('faceFront').style.display = 'flex'; document.getElementById('faceBack').style.display = 'none';

  document.getElementById('cIndex').textContent = '#' + String(index + 1).padStart(2, '0') + ' / ' + shuffledMembers.length;
  document.getElementById('cTicker').textContent = getInitials(member.name);
  document.getElementById('cName').textContent = member.name;
  document.getElementById('cRole').textContent = member.role;
  document.getElementById('cBackName').textContent = member.name;
  document.getElementById('cWishText').textContent = getRandomWish();

  parkCard(authorCardObj);
  showCard(memberCardObj);

  memberCardObj.position.set(0, 20, 0);
  memberCardObj.rotation.set(0, (Math.random() > 0.5 ? 0.7 : -0.7), 0);
  memberCardObj.scale.set(1, 1, 1);
  const cardW = window.innerWidth <= 600 ? 380 : 440;
  const tanH = Math.tan(22.5 * Math.PI / 180) * camera.aspect;
  const cardZ = Math.max(1250, Math.round((cardW / 2) / tanH * 1.18));
  setHomeCameraZ(cardZ);
  camera.up.set(0, 1, 0);
  camera.position.set(0, 0, cardZ);

  new TWEEN.Tween(memberCardObj.rotation).to({ x: 0, y: 0, z: 0 }, 850).easing(TWEEN.Easing.Exponential.Out).start();

  startNextBarTimer(5, () => flipCardToWish());
}

function flipCardToWish() {
  if (stage !== 'member') return;
  isCardFlipped = true;
  clearAllTimers();
  new TWEEN.Tween(memberCardObj.rotation)
    .to({ y: Math.PI / 2 }, 300)
    .easing(TWEEN.Easing.Quadratic.In)
    .onComplete(() => {
      document.getElementById('faceFront').style.display = 'none';
      document.getElementById('faceBack').style.display = 'flex';
      document.getElementById('cWishText').textContent = getRandomWish();
      memberCardObj.rotation.y = -Math.PI / 2;
      new TWEEN.Tween(memberCardObj.rotation)
        .to({ y: 0 }, 350)
        .easing(TWEEN.Easing.Quadratic.Out)
        .start();
    })
    .start();
  startNextBarTimer(8, () => advanceMemberOrFinish());
}

function onMemberCardClick() {
  if (stage !== 'member') return;
  if (!isCardFlipped) {
    flipCardToWish();
  } else {
    document.getElementById('cWishText').textContent = getRandomWish();
    clearAllTimers();
    startNextBarTimer(10, () => advanceMemberOrFinish());
  }
}

function advanceMemberOrFinish() {
  if (stage !== 'member') return;
  clearAllTimers();
  const leavingIdx = currentMemberIdx;
  let advanced = false;

  const doAdvance = () => {
    if (advanced || currentMemberIdx !== leavingIdx) return;
    advanced = true;
    currentMemberIdx++;
    if (currentMemberIdx < shuffledMembers.length) {
      goToMemberStage(currentMemberIdx);
    } else {
      goToAuthorStage();
    }
  };

  const exitAngle = Math.random() * Math.PI * 2;
  const exitDist = 3600 + Math.random() * 1200;
  const exitX = Math.cos(exitAngle) * exitDist;
  const exitY = Math.sin(exitAngle) * exitDist;
  const exitZ = -1800 - Math.random() * 1400;

  new TWEEN.Tween(memberCardObj.rotation)
    .to({
      x: (Math.random() - 0.5) * 1.4,
      y: (Math.random() - 0.5) * 1.4,
      z: (Math.random() - 0.5) * 0.8
    }, 650)
    .easing(TWEEN.Easing.Exponential.In)
    .start();

  new TWEEN.Tween(memberCardObj.position)
    .to({ x: exitX, y: exitY, z: exitZ }, 650)
    .easing(TWEEN.Easing.Exponential.In)
    .onComplete(doAdvance)
    .start();

  setTimeout(doAdvance, 900);
}

function goToAuthorStage() {
  stage = "author";
  clearAllTimers();
  nextContainer.style.display = "none";
  parkCard(memberCardObj);

  const listForTable = (shuffledMembers && shuffledMembers.length > 0) ? shuffledMembers : rawTeamMembers;
  if (Object.keys(roleThemeMap).length === 0) assignRandomRoleThemes();
  buildPeriodicTable(listForTable, getInitials, getRoleThemeClass, getRandomWish);

  showCard(authorCardObj);
  const isPortrait = window.innerHeight > window.innerWidth;

  // Карточка Германа вылетает правее и ниже (слегка перекрывая правый нижний край таблицы по глубине Z)
  const targetX = isPortrait ? 0 : 560;
  const targetY = isPortrait ? -500 : -285;
  const targetZ = isPortrait ? 180 : 220;

  authorCardObj.position.set(isPortrait ? 0 : 1800, -1600, -2000);
  authorCardObj.rotation.set(0.3, -0.4, 0);
  authorCardObj.scale.set(isPortrait ? 0.85 : 0.88, isPortrait ? 0.85 : 0.88, 1);

  new TWEEN.Tween(authorCardObj.position).to({ x: targetX, y: targetY, z: targetZ }, 1400).easing(TWEEN.Easing.Exponential.Out).start();
  new TWEEN.Tween(authorCardObj.rotation).to({ x: 0, y: 0, z: 0 }, 1400).easing(TWEEN.Easing.Exponential.Out).start();

  const neededZ = isPortrait ? 3400 : 1650;
  setHomeCameraZ(neededZ);
  camera.up.set(0, 1, 0);
  new TWEEN.Tween(camera.position).to({ x: 0, y: 0, z: neededZ }, 1400).easing(TWEEN.Easing.Exponential.Out).start();
}

function restartExperience(e) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  clearAllTimers();
  TWEEN.removeAll();
  clearPeriodicTable();
  parkCard(authorCardObj);
  parkCard(memberCardObj);
  currentMemberIdx = 0;
  isCardFlipped = false;
  goToGreetingStage();
}

const toTableBtn = document.getElementById('toTableBtn');
if (toTableBtn) {
  toTableBtn.addEventListener('click', async () => {
    clearAllTimers();
    TWEEN.removeAll();
    scatterAllLetters(800);
    if (rawTeamMembers.length === 0) await loadExternalData();
    if (!shuffledMembers || shuffledMembers.length === 0) {
      assignRandomRoleThemes();
      shuffledMembers = shuffleArray(rawTeamMembers);
    }
    goToAuthorStage();
  });
}

nextBtn.addEventListener('click', async () => {
  if (stage === 'greeting') {
    goToRandomIntroStage();
  } else if (stage === 'random_intro') {
    if (rawTeamMembers.length === 0) await loadExternalData();
    assignRandomRoleThemes();
    shuffledMembers = shuffleArray(rawTeamMembers);
    currentMemberIdx = 0;
    goToMemberStage(0);
  } else if (stage === 'member') {
    advanceMemberOrFinish();
  }
});

document.getElementById('startBtn').addEventListener('click', () => {
  document.getElementById('intro-overlay').classList.add('hidden');
  startPlaylist();
  goToGreetingStage();
});

document.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space' || e.code === 'ArrowRight') {
    e.preventDefault();
    if (stage === 'intro') {
      const startBtn = document.getElementById('startBtn');
      if (startBtn && document.getElementById('intro-overlay').style.visibility === 'visible') {
        startBtn.click();
      }
    } else if (stage === 'greeting' || stage === 'random_intro' || stage === 'member') {
      nextBtn.click();
    }
  } else if (e.code === 'ArrowLeft') {
    e.preventDefault();
    if (stage === 'random_intro') {
      goToGreetingStage();
    } else if (stage === 'member') {
      if (currentMemberIdx > 0) {
        currentMemberIdx--;
        goToMemberStage(currentMemberIdx);
      } else {
        parkCard(memberCardObj);
        goToRandomIntroStage();
      }
    } else if (stage === 'author' && shuffledMembers && shuffledMembers.length > 0) {
      clearPeriodicTable();
      parkCard(authorCardObj);
      nextContainer.style.display = 'flex';
      currentMemberIdx = shuffledMembers.length - 1;
      goToMemberStage(currentMemberIdx);
    }
  }
});

async function boot() {
  setProgress(2, 'Версия…');
  await loadVersion();
  setProgress(5, 'Загрузка команды…');
  await loadExternalData();
  setProgress(35, 'Загрузка пожеланий…');
  setProgress(38, 'Загрузка музыки (1/4)…');
  await preloadAudio('music.mp3');
  setProgress(50, 'Загрузка музыки (2/4)…');
  await preloadAudio('avaria.mp3');
  setProgress(62, 'Загрузка музыки (3/4)…');
  await preloadAudio('last.mp3');
  setProgress(74, 'Загрузка музыки (4/4)…');
  await preloadAudio('jbr.mp3');
  setProgress(84, 'Загрузка фото…');
  await preloadImage('herman.jpg');
  setProgress(90, 'Сборка сцены…');

  initScene(onMemberCardClick, restartExperience);
  animate();

  setProgress(100, 'Готово');
  await new Promise(r => setTimeout(r, 350));

  const pl = document.getElementById('preloader');
  const intro = document.getElementById('intro-overlay');
  if (pl) pl.classList.add('done');
  if (intro) {
    intro.style.visibility = 'visible';
    intro.style.opacity = '0';
    requestAnimationFrame(() => {
      requestAnimationFrame(() => { intro.style.opacity = '1'; });
    });
  }
}

boot().catch((e) => {
  console.error(e);
  setProgress(100, 'Готово (с ошибками)');
  document.getElementById('preloader')?.classList.add('done');
  const intro = document.getElementById('intro-overlay');
  if (intro) {
    intro.style.visibility = 'visible';
    intro.style.opacity = '1';
  }
  try {
    initScene(onMemberCardClick, restartExperience);
    animate();
  } catch (_) {}
});
