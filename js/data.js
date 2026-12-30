export let rawTeamMembers = [];
export let wishesPool = ["С Новым 2027 Годом!"];

export const mainGreetingLines = [
  "С НОВЫМ 2027 ГОДОМ,",
  "НАША КОМАНДА И СОРАТНИКИ!",
  "ПУСТЬ КОД КОМПИЛИРУЕТСЯ С ПЕРВОГО РАЗА,",
  "РЕЛИЗЫ ПРОХОДЯТ БЕЗ ОТКАТОВ,",
  "А КУРС СЧАСТЬЯ РАСТЕТ ВВЕРХ!",
  "КОГО НЕ УСПЕЛ ДОБАВИТЬ —",
  "НЕ ОБИЖАЙТЕСЬ, ПОЗДРАВЛЯЮ ВСЕХ!"
];

export const mainGreetingLinesMobile = [
  "С НОВЫМ 2027 ГОДОМ,",
  "НАША КОМАНДА",
  "И СОРАТНИКИ!",
  "ПУСТЬ КОД КОМПИЛИРУЕТСЯ",
  "С ПЕРВОГО РАЗА,",
  "РЕЛИЗЫ ПРОХОДЯТ",
  "БЕЗ ОТКАТОВ,",
  "А КУРС СЧАСТЬЯ",
  "РАСТЕТ ВВЕРХ!",
  "КОГО НЕ УСПЕЛ ДОБАВИТЬ —",
  "НЕ ОБИЖАЙТЕСЬ,",
  "ПОЗДРАВЛЯЮ ВСЕХ!"
];

export const randomOrderLines = [
  "В СЛУЧАЙНОМ ПОРЯДКЕ:"
];

export const randomOrderLinesMobile = [
  "В СЛУЧАЙНОМ",
  "ПОРЯДКЕ:"
];

export async function loadVersion() {
  try {
    const r = await fetch('VERSION?v=' + Date.now());
    if (r.ok) {
      const v = (await r.text()).replace(/\\n/g, "").trim();
      const el = document.getElementById('plVersion');
      if (el && v) el.textContent = 'v' + v;
      return v;
    }
  } catch (e) { console.warn('VERSION load failed', e); }
  return null;
}

export async function loadExternalData() {
  try {
    const r = await fetch("team.txt?v=" + Date.now());
    if (r.ok) {
      const t = await r.text();
      rawTeamMembers = t.split(String.fromCharCode(10))
        .map(l => l.replace(String.fromCharCode(13), "").trim())
        .filter(l => l && !l.startsWith("#"))
        .map(l => {
          const x = l.split("|").map(v => v.trim());
          return { name: x[0] || "Коллега", role: x[1] || "Specialist" };
        });
      console.log("TEAM LOADED:", rawTeamMembers.length);
    }
  } catch (e) { console.error("team.txt error", e); }

  try {
    const w = await fetch("wishes.txt?v=" + Date.now());
    if (w.ok) {
      const t = await w.text();
      const arr = t.split(String.fromCharCode(10))
        .map(l => l.replace(String.fromCharCode(13), "").trim())
        .filter(l => l && !l.startsWith("#"));
      if (arr.length) wishesPool = arr;
      console.log("WISHES LOADED:", wishesPool.length);
    }
  } catch (e) { console.error("wishes.txt error", e); }
}

export function preloadAudio(src) {
  return new Promise((resolve) => {
    const a = new Audio();
    a.preload = 'auto';
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      a.removeEventListener('canplaythrough', finish);
      a.removeEventListener('loadeddata', finish);
      a.removeEventListener('error', finish);
      resolve();
    };
    a.addEventListener('canplaythrough', finish);
    a.addEventListener('loadeddata', finish);
    a.addEventListener('error', finish);
    a.src = src;
    a.load();
    setTimeout(finish, 10000);
  });
}

export function preloadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = img.onerror = () => resolve();
    img.src = src;
    setTimeout(resolve, 8000);
  });
}

let lastWishIdx = -1;
export function getRandomWish() {
  let i;
  do { i = Math.floor(Math.random() * wishesPool.length); }
  while (i === lastWishIdx && wishesPool.length > 1);
  lastWishIdx = i;
  return wishesPool[i];
}

export function shuffleArray(a) {
  const c = [...a];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

export function getInitials(n) {
  const p = n.replace(/\./g, "").trim().split(" ").filter(Boolean);
  return p.length >= 2 ? (p[0][0] + p[1][0]).toUpperCase() : n.slice(0, 2).toUpperCase();
}
