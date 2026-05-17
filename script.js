const envelopeWrap = document.getElementById("envelopeWrap");
const envelopeButton = document.getElementById("envelopeButton");
const progressText = document.getElementById("progressText");
const progressDots = [...document.querySelectorAll("#progressDots span")];
const ambientLayer = document.getElementById("ambientLayer");
const floatingTextLayer = document.getElementById("floatingTextLayer");
const cursorLayer = document.getElementById("cursorLayer");
const typeNote = document.getElementById("typeNote");
const musicToggle = document.getElementById("musicToggle");
const galleryScene = document.getElementById("galleryScene");
const polaroids = [...document.querySelectorAll(".polaroid")];
const photoDots = [...document.querySelectorAll("#photoDots button")];
const prevPhoto = document.getElementById("prevPhoto");
const nextPhoto = document.getElementById("nextPhoto");

const progressMessages = [
  "A tiny crack appears.",
  "The little cracks start spreading.",
  "A soft paper tear shows through.",
  "The wax seal is giving up.",
  "One corner curls open just a little.",
  "A deeper rip runs through the paper.",
  "The whole envelope is trembling now.",
  "A major crack crosses the center.",
  "Almost open. One more, love.",
  "It opened for you."
];

const loveNotes = [
  "You make life prettier 💕",
  "My safe place",
  "I’d choose you every time",
  "Forever favorite girl",
  "You are my softest thought",
  "Come closer, memory"
];

let clickCount = 0;
let isOpened = false;
let photoIndex = 0;
let galleryTimer = 0;
let typeNoteIndex = 0;
let typeCharIndex = 0;
let deleting = false;
let lastCursorHeart = 0;

let audioContext;
let musicTimer = 0;
let musicOn = false;
let emotionalMusic = false;
let musicStep = 0;

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

// Ambient background: floating hearts, particles, stars, and occasional love notes.
function createAmbient() {
  const symbols = ["♥", "♡", "✦", "✧", "·"];

  for (let index = 0; index < 74; index += 1) {
    const item = document.createElement("span");
    const type = index % 9 === 0 ? "particle" : index % 4 === 0 ? "star" : index % 3 === 0 ? "sparkle" : "heart";
    item.className = `ambient-item ${type}`;
    item.textContent = type === "particle" ? "" : symbols[Math.floor(Math.random() * symbols.length)];
    item.style.setProperty("--x", `${randomBetween(-5, 102)}vw`);
    item.style.setProperty("--size", `${randomBetween(type === "heart" ? 12 : 4, type === "heart" ? 34 : 16)}px`);
    item.style.setProperty("--duration", `${randomBetween(12, 26)}s`);
    item.style.setProperty("--delay", `${randomBetween(-26, 0)}s`);
    item.style.setProperty("--drift", `${randomBetween(-26, 26)}vw`);
    item.style.setProperty("--spin", `${randomBetween(-120, 120)}deg`);
    item.style.setProperty("--alpha", `${randomBetween(0.35, 0.86)}`);
    ambientLayer.appendChild(item);
  }
}

// Web Audio keeps the experience self-contained: no sound files are required.
function ensureAudio() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }

  if (audioContext.state === "suspended") {
    audioContext.resume();
  }
}

function playTearSound() {
  ensureAudio();

  const duration = 0.18;
  const buffer = audioContext.createBuffer(1, audioContext.sampleRate * duration, audioContext.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < data.length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  }

  const source = audioContext.createBufferSource();
  const filter = audioContext.createBiquadFilter();
  const gain = audioContext.createGain();

  source.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.value = 1450 + clickCount * 85;
  filter.Q.value = 0.9;
  gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.16, audioContext.currentTime + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(audioContext.destination);
  source.start();
}

function playBurstSound() {
  ensureAudio();

  const now = audioContext.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5];

  notes.forEach((frequency, index) => {
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = "sine";
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, now + index * 0.05);
    gain.gain.exponentialRampToValueAtTime(0.11, now + index * 0.05 + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.4 + index * 0.08);
    osc.connect(gain);
    gain.connect(audioContext.destination);
    osc.start(now + index * 0.05);
    osc.stop(now + 1.55 + index * 0.08);
  });
}

function playMusicChord() {
  if (!musicOn || !audioContext) return;

  const now = audioContext.currentTime;
  const softProgression = [
    [261.63, 329.63, 392.0],
    [220.0, 329.63, 392.0],
    [246.94, 293.66, 392.0],
    [196.0, 293.66, 369.99]
  ];
  const emotionalProgression = [
    [261.63, 329.63, 392.0, 523.25],
    [220.0, 329.63, 440.0, 659.25],
    [174.61, 261.63, 349.23, 523.25],
    [196.0, 293.66, 392.0, 587.33]
  ];
  const progression = emotionalMusic ? emotionalProgression : softProgression;
  const chord = progression[musicStep % progression.length];
  const master = audioContext.createGain();

  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(emotionalMusic ? 0.09 : 0.055, now + 0.16);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 2.75);
  master.connect(audioContext.destination);

  chord.forEach((frequency, noteIndex) => {
    const osc = audioContext.createOscillator();
    const noteGain = audioContext.createGain();
    osc.type = noteIndex === chord.length - 1 ? "triangle" : "sine";
    osc.frequency.setValueAtTime(frequency, now);
    osc.frequency.linearRampToValueAtTime(frequency + randomBetween(-0.7, 0.7), now + 2.2);
    noteGain.gain.value = noteIndex === chord.length - 1 ? 0.42 : 0.72;
    osc.connect(noteGain);
    noteGain.connect(master);
    osc.start(now + noteIndex * 0.045);
    osc.stop(now + 2.9);
  });

  musicStep += 1;
}

function startMusic() {
  ensureAudio();
  musicOn = true;
  musicToggle.setAttribute("aria-pressed", "true");
  musicToggle.querySelector(".music-label").textContent = "Playing";
  playMusicChord();
  musicTimer = window.setInterval(playMusicChord, emotionalMusic ? 2600 : 3100);
}

function stopMusic() {
  musicOn = false;
  musicToggle.setAttribute("aria-pressed", "false");
  musicToggle.querySelector(".music-label").textContent = "Music";
  window.clearInterval(musicTimer);
}

function intensifyMusic() {
  emotionalMusic = true;
  if (musicOn) {
    window.clearInterval(musicTimer);
    playMusicChord();
    musicTimer = window.setInterval(playMusicChord, 2600);
  }
}

// Envelope mechanic: each click adds visible damage, particles, shake, and sound.
function updateProgress() {
  envelopeWrap.dataset.progress = String(clickCount);
  progressText.textContent = progressMessages[clickCount - 1] || "Click the envelope 10 times, softly but bravely.";

  progressDots.forEach((dot, index) => {
    dot.classList.toggle("active", index < clickCount);
  });
}

function hitEnvelope() {
  envelopeWrap.classList.remove("is-hit");
  void envelopeWrap.offsetWidth;
  envelopeWrap.classList.add("is-hit");
  window.setTimeout(() => envelopeWrap.classList.remove("is-hit"), 430);
}

function createParticles(x, y, amount = 18) {
  const symbols = ["♥", "♡", "✦", "✧"];

  for (let index = 0; index < amount; index += 1) {
    const particle = document.createElement("span");
    const angle = randomBetween(0, Math.PI * 2);
    const distance = randomBetween(42, amount > 26 ? 210 : 116);
    particle.className = "click-particle";
    particle.textContent = symbols[Math.floor(Math.random() * symbols.length)];
    particle.style.setProperty("--x", `${x}px`);
    particle.style.setProperty("--y", `${y}px`);
    particle.style.setProperty("--tx", `${Math.cos(angle) * distance}px`);
    particle.style.setProperty("--ty", `${Math.sin(angle) * distance - randomBetween(14, 80)}px`);
    particle.style.setProperty("--rot", `${randomBetween(-220, 220)}deg`);
    particle.style.setProperty("--s", `${randomBetween(0.72, amount > 26 ? 1.75 : 1.2)}rem`);
    particle.style.setProperty("--c", Math.random() > 0.45 ? "#ff6fa8" : "#ffffff");
    document.body.appendChild(particle);
    particle.addEventListener("animationend", () => particle.remove(), { once: true });
  }
}

function createTearFibers(x, y) {
  for (let index = 0; index < 8; index += 1) {
    const fiber = document.createElement("span");
    fiber.className = "tear-fiber";
    fiber.style.setProperty("--x", `${x + randomBetween(-36, 36)}px`);
    fiber.style.setProperty("--y", `${y + randomBetween(-18, 18)}px`);
    fiber.style.setProperty("--w", `${randomBetween(12, 34)}px`);
    fiber.style.setProperty("--tx", `${randomBetween(-70, 70)}px`);
    fiber.style.setProperty("--ty", `${randomBetween(-64, 46)}px`);
    fiber.style.setProperty("--rot", `${randomBetween(-80, 80)}deg`);
    document.body.appendChild(fiber);
    fiber.addEventListener("animationend", () => fiber.remove(), { once: true });
  }
}

function addImpactCrack(xPercent, yPercent) {
  const crack = document.createElement("span");
  crack.className = "crack impact-crack";
  crack.style.left = `${xPercent}%`;
  crack.style.top = `${yPercent}%`;
  crack.style.width = `${randomBetween(10, 24)}%`;
  crack.style.height = `${randomBetween(2, 4)}px`;
  crack.style.opacity = "1";
  crack.style.transform = `rotate(${randomBetween(-58, 58)}deg) scaleX(1)`;
  document.getElementById("crackLayer").appendChild(crack);
}

function handleEnvelopeClick(event) {
  if (isOpened) return;

  ensureAudio();
  clickCount = Math.min(clickCount + 1, 10);
  updateProgress();
  hitEnvelope();
  playTearSound();

  const rect = envelopeButton.getBoundingClientRect();
  const x = event.clientX || rect.left + rect.width / 2;
  const y = event.clientY || rect.top + rect.height / 2;
  const xPercent = ((x - rect.left) / rect.width) * 100;
  const yPercent = ((y - rect.top) / rect.height) * 100;

  createParticles(x, y, 16 + clickCount);
  createTearFibers(x, y);
  addImpactCrack(xPercent, yPercent);

  if (clickCount === 10) {
    openEnvelope(x, y);
  }
}

function openEnvelope(x, y) {
  isOpened = true;
  envelopeWrap.classList.add("opened");
  progressText.textContent = "A little memory box opened.";
  intensifyMusic();
  playBurstSound();
  createParticles(x, y, 72);

  window.setTimeout(() => {
    document.body.classList.add("gallery-open");
    galleryScene.setAttribute("aria-hidden", "false");
    startGalleryReveal();
  }, prefersReducedMotion ? 200 : 1550);
}

// Gallery reveal: photos enter one by one, then the controls become manual.
function showPhoto(index, fromAuto = false) {
  photoIndex = (index + polaroids.length) % polaroids.length;

  polaroids.forEach((card, cardIndex) => {
    const isActive = cardIndex === photoIndex;
    card.classList.toggle("active", isActive);
    card.classList.toggle("seen", cardIndex < photoIndex);
    card.style.setProperty("--history-x", cardIndex % 2 === 0 ? "-10%" : "10%");
  });

  photoDots.forEach((dot, dotIndex) => {
    dot.classList.toggle("active", dotIndex === photoIndex);
  });

  if (!fromAuto) {
    window.clearInterval(galleryTimer);
  }
}

function startGalleryReveal() {
  showPhoto(0, true);
  let next = 1;

  window.clearInterval(galleryTimer);
  galleryTimer = window.setInterval(() => {
    if (next >= polaroids.length) {
      window.clearInterval(galleryTimer);
      return;
    }

    showPhoto(next, true);
    createParticles(window.innerWidth / 2, window.innerHeight * 0.52, 24);
    next += 1;
  }, prefersReducedMotion ? 650 : 2700);
}

// Small personal notes make the page feel alive between interactions.
function typeLoveNote() {
  const note = loveNotes[typeNoteIndex % loveNotes.length];
  const visibleText = note.slice(0, typeCharIndex);
  typeNote.textContent = visibleText;

  if (!deleting && typeCharIndex < note.length) {
    typeCharIndex += 1;
    window.setTimeout(typeLoveNote, 72);
    return;
  }

  if (!deleting && typeCharIndex === note.length) {
    deleting = true;
    window.setTimeout(typeLoveNote, 1450);
    return;
  }

  if (deleting && typeCharIndex > 0) {
    typeCharIndex -= 1;
    window.setTimeout(typeLoveNote, 36);
    return;
  }

  deleting = false;
  typeNoteIndex += 1;
  window.setTimeout(typeLoveNote, 420);
}

function spawnFloatingNote() {
  if (prefersReducedMotion) return;

  const note = document.createElement("span");
  note.className = "floating-note";
  note.textContent = loveNotes[Math.floor(Math.random() * loveNotes.length)];
  note.style.setProperty("--right", `${randomBetween(5, 76)}vw`);
  note.style.setProperty("--float-x", `${randomBetween(-16, 16)}vw`);
  note.style.setProperty("--duration", `${randomBetween(8, 13)}s`);
  floatingTextLayer.appendChild(note);
  note.addEventListener("animationend", () => note.remove(), { once: true });
}

function createCursorHeart(event) {
  if (prefersReducedMotion || Date.now() - lastCursorHeart < 58) return;
  lastCursorHeart = Date.now();

  const heart = document.createElement("span");
  heart.className = "cursor-heart";
  heart.textContent = Math.random() > 0.38 ? "♥" : "✦";
  heart.style.setProperty("--x", `${event.clientX}px`);
  heart.style.setProperty("--y", `${event.clientY}px`);
  cursorLayer.appendChild(heart);
  heart.addEventListener("animationend", () => heart.remove(), { once: true });
}

function activateImageFallbacks() {
  document.querySelectorAll(".photo-frame img").forEach((image) => {
    if (image.complete && image.naturalWidth === 0) {
      image.closest(".photo-frame").classList.add("is-missing");
    }

    image.addEventListener("error", () => {
      image.closest(".photo-frame").classList.add("is-missing");
    });
  });
}

function bindEvents() {
  envelopeButton.addEventListener("click", handleEnvelopeClick);

  musicToggle.addEventListener("click", () => {
    if (musicOn) {
      stopMusic();
    } else {
      startMusic();
    }
  });

  prevPhoto.addEventListener("click", () => showPhoto(photoIndex - 1));
  nextPhoto.addEventListener("click", () => showPhoto(photoIndex + 1));

  photoDots.forEach((dot, index) => {
    dot.addEventListener("click", () => showPhoto(index));
  });

  window.addEventListener("pointermove", createCursorHeart, { passive: true });
}

function init() {
  createAmbient();
  activateImageFallbacks();
  bindEvents();
  typeLoveNote();
  window.setInterval(spawnFloatingNote, 3600);
  window.setTimeout(spawnFloatingNote, 1100);
}

init();
