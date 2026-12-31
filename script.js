'use strict';

// Personaliza aquí el nombre y el texto antes de compartir la web.
const CONFIG = {
  playerName: 'jugadora especial',
  year: '2027',
  musicVolume: 0.09,        // Música de fondo: 9 %
  fireworksVolume: 0.12,    // Efectos del video: volumen suave, 12 %
  musicDuckVolume: 0.055    // Baja un poco la música para que se oigan los estallidos
};

const scenes = [
  document.getElementById('sceneWelcome'),
  document.getElementById('sceneWorld'),
  document.getElementById('sceneFinal')
];
let activeScene = 0;
let toastTimer;
let audioContext;

// Coloca el archivo legalmente obtenido de la canción en esta ruta.
// Si aún no está, se usa la melodía ambiental de respaldo incluida en assets.
const backgroundMusic = new Audio('assets/rises-the-moon.mp3');
const fallbackMusic = new Audio('assets/dreamy-background.mp3');
[backgroundMusic, fallbackMusic].forEach((audio) => {
  audio.loop = true;
  audio.preload = 'auto';
});
let activeMusic = null;
let musicStarted = false;

// Audio extraído del video de fuegos artificiales que compartiste.
const fireworksAudio = new Audio('assets/fireworks-effects.mp3');
fireworksAudio.preload = 'auto';
fireworksAudio.volume = CONFIG.fireworksVolume;

function fadeAudio(audio, target, duration = 850) {
  if (!audio) return;
  const startVolume = audio.volume;
  const startTime = performance.now();
  const step = (now) => {
    const progress = Math.min(1, (now - startTime) / duration);
    audio.volume = Math.max(0, Math.min(1, startVolume + (target - startVolume) * progress));
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

async function startBackgroundMusic() {
  if (musicStarted) return;
  const candidates = [backgroundMusic, fallbackMusic];
  for (const track of candidates) {
    try {
      track.volume = 0;
      await track.play();
      activeMusic = track;
      musicStarted = true;
      fadeAudio(track, CONFIG.musicVolume, 1500);
      return;
    } catch (_) {
      // Si el MP3 aún no está en assets, prueba con la melodía incluida.
    }
  }
  showToast('Añade rises-the-moon.mp3 a la carpeta assets para usar esa canción.');
}

fireworksAudio.addEventListener('ended', () => {
  if (activeMusic && !activeMusic.paused) fadeAudio(activeMusic, CONFIG.musicVolume, 1200);
});

function playFireworksAudio() {
  if (activeMusic && !activeMusic.paused) fadeAudio(activeMusic, CONFIG.musicDuckVolume, 450);
  fireworksAudio.currentTime = 0;
  fireworksAudio.volume = CONFIG.fireworksVolume;
  fireworksAudio.play().catch(() => {
    // El espectáculo visual continúa aunque el navegador bloquee el audio.
    if (activeMusic && !activeMusic.paused) fadeAudio(activeMusic, CONFIG.musicVolume, 700);
  });
}

// Desbloquea el segundo audio durante el primer toque en móviles.
function primeFireworksAudio() {
  const originalVolume = CONFIG.fireworksVolume;
  fireworksAudio.volume = 0;
  const priming = fireworksAudio.play();
  if (priming && typeof priming.then === 'function') {
    priming.then(() => {
      fireworksAudio.pause();
      fireworksAudio.currentTime = 0;
      fireworksAudio.volume = originalVolume;
    }).catch(() => {
      fireworksAudio.volume = originalVolume;
    });
  }
}

function playTone(frequency = 660, duration = 0.09, type = 'sine', volume = 0.035) {
  try {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === 'suspended') audioContext.resume();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch (_) {
    // El sonido es opcional; la experiencia sigue funcionando sin audio.
  }
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('toast-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('toast-show'), 2600);
}

function goToScene(nextIndex) {
  if (nextIndex < 0 || nextIndex >= scenes.length || nextIndex === activeScene) return;
  const current = scenes[activeScene];
  const next = scenes[nextIndex];
  current.classList.remove('scene-active');
  current.classList.add('scene-leaving');
  current.setAttribute('aria-hidden', 'true');

  window.setTimeout(() => {
    current.classList.remove('scene-leaving');
    current.style.display = 'none';
    next.style.display = 'flex';
    next.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => next.classList.add('scene-active'));
    activeScene = nextIndex;
    playTone(nextIndex === 2 ? 740 : 590, 0.13, 'sine', 0.045);
    if (nextIndex === 2) startFinalSequence();
  }, 430);
}

function openModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.classList.add('modal-open');
  modal.setAttribute('aria-hidden', 'false');
  playTone(780, 0.12, 'triangle', 0.04);
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.classList.remove('modal-open');
  modal.setAttribute('aria-hidden', 'true');
}

/* Fuegos artificiales en canvas: cohetes ascendentes, estelas y explosiones. */
const fireworksCanvas = document.getElementById('fireworks');
const fireworkCtx = fireworksCanvas ? fireworksCanvas.getContext('2d') : null;
let canvasWidth = 0;
let canvasHeight = 0;
let canvasDpr = 1;
let rockets = [];
let particles = [];
let fireworksFrame = 0;
let fireworksCueTimers = [];
let ambientFireworksShowTimer = null;
let fireworksActive = false;
let lastFireworkTime = 0;
const fireworkPalette = [
  { main: '#ffe1a0', glow: '#ffad4a' },
  { main: '#f8f4ff', glow: '#9fcaff' },
  { main: '#b8d9ff', glow: '#588eff' },
  { main: '#ffd5ef', glow: '#ec83c5' },
  { main: '#e4d6ff', glow: '#a98aff' }
];

function resizeFireworksCanvas() {
  if (!fireworksCanvas || !fireworkCtx) return;
  const bounds = fireworksCanvas.getBoundingClientRect();
  canvasDpr = Math.min(window.devicePixelRatio || 1, 2);
  canvasWidth = Math.max(1, bounds.width);
  canvasHeight = Math.max(1, bounds.height);
  fireworksCanvas.width = Math.round(canvasWidth * canvasDpr);
  fireworksCanvas.height = Math.round(canvasHeight * canvasDpr);
  fireworkCtx.setTransform(canvasDpr, 0, 0, canvasDpr, 0, 0);
}

function launchRocket() {
  if (!canvasWidth || !canvasHeight) resizeFireworksCanvas();
  const palette = fireworkPalette[Math.floor(Math.random() * fireworkPalette.length)];
  const startX = canvasWidth * (0.10 + Math.random() * 0.80);
  const targetY = canvasHeight * (0.16 + Math.random() * 0.37);
  const distance = Math.max(150, canvasHeight - targetY);
  const speed = 4.8 + Math.random() * 1.8;
  rockets.push({
    x: startX,
    y: canvasHeight + 8,
    oldX: startX,
    oldY: canvasHeight + 8,
    vx: (Math.random() - 0.5) * 0.7,
    vy: -Math.min(speed, distance / 37),
    targetY,
    palette,
    trail: []
  });
  if (!fireworksActive) startFireworksAnimation();
}

function explodeRocket(rocket) {
  const ambientMode = activeScene !== 2;
  const count = (ambientMode ? 34 : 76) + Math.floor(Math.random() * (ambientMode ? 18 : 52));
  const rotation = Math.random() * Math.PI * 2;
  const isWillow = Math.random() > 0.72;
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + rotation + (Math.random() - 0.5) * 0.07;
    const speed = (isWillow ? 1.15 : 1.6) + Math.random() * (isWillow ? 2.0 : 3.5);
    particles.push({
      x: rocket.x, y: rocket.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 74 + Math.random() * 36,
      maxLife: 110,
      size: 0.8 + Math.random() * 1.55,
      gravity: isWillow ? 0.045 : 0.025,
      drag: isWillow ? 0.989 : 0.982,
      palette: rocket.palette,
      twinkle: Math.random() > 0.57
    });
  }
  // Pequeño núcleo blanco y humo tenue para dar profundidad a la explosión.
  for (let i = 0; i < 13; i += 1) {
    particles.push({
      x: rocket.x, y: rocket.y,
      vx: (Math.random() - 0.5) * 1.5,
      vy: (Math.random() - 0.5) * 1.5,
      life: 20 + Math.random() * 16,
      maxLife: 36,
      size: 1.2 + Math.random() * 1.5,
      gravity: 0.008,
      drag: 0.96,
      palette: { main: '#ffffff', glow: '#fff4e6' },
      twinkle: false
    });
  }
}

function startFireworksAnimation() {
  if (fireworksActive || !fireworkCtx) return;
  fireworksActive = true;
  resizeFireworksCanvas();
  fireworkCtx.clearRect(0, 0, canvasWidth, canvasHeight);
  lastFireworkTime = performance.now();
  fireworksFrame = requestAnimationFrame(animateFireworks);
}

function animateFireworks(now) {
  if (!fireworksActive || !fireworkCtx) return;
  const ctx = fireworkCtx;
  const delta = Math.min(2, (now - lastFireworkTime) / 16.67 || 1);
  lastFireworkTime = now;

  // Desvanecer lentamente el fotograma anterior: crea estelas luminosas.
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(24, 18, 42, 0.16)';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  ctx.globalCompositeOperation = 'lighter';

  for (let i = rockets.length - 1; i >= 0; i -= 1) {
    const rocket = rockets[i];
    rocket.oldX = rocket.x;
    rocket.oldY = rocket.y;
    rocket.x += rocket.vx * delta;
    rocket.y += rocket.vy * delta;
    rocket.vy += 0.035 * delta;
    rocket.trail.push({ x: rocket.x, y: rocket.y });
    if (rocket.trail.length > 9) rocket.trail.shift();

    for (let t = 0; t < rocket.trail.length - 1; t += 1) {
      const a = t / rocket.trail.length;
      const point = rocket.trail[t];
      const next = rocket.trail[t + 1];
      ctx.strokeStyle = `rgba(255, 238, 210, ${a * 0.72})`;
      ctx.lineWidth = 1.1 + a * 1.1;
      ctx.beginPath();
      ctx.moveTo(point.x, point.y);
      ctx.lineTo(next.x, next.y);
      ctx.stroke();
    }
    const glow = ctx.createRadialGradient(rocket.x, rocket.y, 0, rocket.x, rocket.y, 13);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.2, rocket.palette.main);
    glow.addColorStop(1, 'rgba(255,180,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(rocket.x, rocket.y, 13, 0, Math.PI * 2); ctx.fill();

    if (rocket.y <= rocket.targetY || rocket.vy >= -0.3) {
      explodeRocket(rocket);
      rockets.splice(i, 1);
    }
  }

  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const particle = particles[i];
    particle.x += particle.vx * delta;
    particle.y += particle.vy * delta;
    particle.vx *= Math.pow(particle.drag, delta);
    particle.vy = particle.vy * Math.pow(particle.drag, delta) + particle.gravity * delta;
    particle.life -= delta;
    if (particle.life <= 0) { particles.splice(i, 1); continue; }

    const alpha = Math.max(0, particle.life / particle.maxLife);
    const flicker = particle.twinkle ? (0.65 + Math.random() * 0.35) : 1;
    ctx.globalAlpha = alpha * flicker;
    ctx.strokeStyle = particle.palette.main;
    ctx.lineWidth = particle.size;
    ctx.beginPath();
    ctx.moveTo(particle.x, particle.y);
    ctx.lineTo(particle.x - particle.vx * 2.1, particle.y - particle.vy * 2.1);
    ctx.stroke();
    ctx.fillStyle = particle.palette.glow;
    ctx.beginPath(); ctx.arc(particle.x, particle.y, particle.size * 0.65, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  if (rockets.length || particles.length || ambientFireworksShowTimer) {
    fireworksFrame = requestAnimationFrame(animateFireworks);
  } else {
    fireworksActive = false;
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  }
}

function startAmbientFireworksShow() {
  if (ambientFireworksShowTimer || activeScene === 2) return;
  if (fireworksCanvas) fireworksCanvas.style.opacity = '0.62';
  launchRocket();
  ambientFireworksShowTimer = window.setInterval(() => {
    if (activeScene === 2) {
      window.clearInterval(ambientFireworksShowTimer);
      ambientFireworksShowTimer = null;
      return;
    }
    launchRocket();
  }, 2400);
}

// Golpes detectados en el audio extraído del video (segundos desde el inicio).
// Cada estallido visual se dispara en el mismo momento que el "pum" del sonido.
const fireworkImpactCues = [0.22, 0.70, 2.10, 3.74, 4.43, 5.52, 6.01, 6.33, 7.14, 7.61];
const fireworkImpactPositions = [
  { x: 0.19, y: 0.28 },
  { x: 0.76, y: 0.23 },
  { x: 0.49, y: 0.19 },
  { x: 0.25, y: 0.35 },
  { x: 0.72, y: 0.34 },
  { x: 0.42, y: 0.25 },
  { x: 0.84, y: 0.30 },
  { x: 0.16, y: 0.22 },
  { x: 0.60, y: 0.18 },
  { x: 0.36, y: 0.32 }
];

function clearFireworkImpactCues() {
  fireworksCueTimers.forEach((timer) => window.clearTimeout(timer));
  fireworksCueTimers = [];
}

function startFireworksShow() {
  if (ambientFireworksShowTimer) {
    window.clearInterval(ambientFireworksShowTimer);
    ambientFireworksShowTimer = null;
  }
  clearFireworkImpactCues();
  if (fireworksCanvas) fireworksCanvas.style.opacity = '1';
  if (!canvasWidth || !canvasHeight) resizeFireworksCanvas();

  fireworkImpactCues.forEach((time, index) => {
    const timer = window.setTimeout(() => {
      if (activeScene !== 2) return;
      const position = fireworkImpactPositions[index];
      const burst = {
        x: canvasWidth * position.x,
        y: canvasHeight * position.y,
        palette: fireworkPalette[index % fireworkPalette.length]
      };
      explodeRocket(burst);
      if (!fireworksActive) startFireworksAnimation();
    }, time * 1000);
    fireworksCueTimers.push(timer);
  });
}

window.addEventListener('resize', resizeFireworksCanvas, { passive: true });

function startFinalSequence() {
  if (ambientFireworksShowTimer) {
    window.clearInterval(ambientFireworksShowTimer);
    ambientFireworksShowTimer = null;
  }
  const counter = document.getElementById('countdownWrap');
  const number = document.getElementById('countdownNumber');
  const caption = document.getElementById('eventCaption');
  let count = 3;
  counter.classList.remove('countdown-hidden');
  number.textContent = count;
  caption.textContent = 'PREPARANDO CONFETI…';

  const tick = () => {
    if (count > 1) {
      count -= 1;
      number.textContent = count;
      playTone(500 + count * 100, 0.1, 'sine', 0.04);
      window.setTimeout(tick, 850);
    } else {
      number.textContent = '✦';
      caption.textContent = '¡EVENTO INICIADO!';
      playTone(880, 0.22, 'triangle', 0.05);
      window.setTimeout(() => counter.classList.add('countdown-hidden'), 650);
      playFireworksAudio();
      startFireworksShow();
    }
  };
  window.setTimeout(tick, 850);
}

function createSparkles() {
  const field = document.getElementById('sparkleField');
  const symbols = ['✧', '·', '✦', '✧'];
  for (let i = 0; i < 34; i += 1) {
    const item = document.createElement('span');
    item.className = 'sparkle';
    item.textContent = symbols[i % symbols.length];
    item.style.left = `${Math.random() * 100}%`;
    item.style.top = `${Math.random() * 100}%`;
    item.style.fontSize = `${7 + Math.random() * 13}px`;
    item.style.animationDelay = `${Math.random() * -5}s`;
    item.style.animationDuration = `${2.5 + Math.random() * 4}s`;
    field.appendChild(item);
  }
}

// Personalización ligera del nombre mostrado en textos de la experiencia.
document.querySelectorAll('[data-player-name]').forEach((node) => {
  node.textContent = CONFIG.playerName;
});
document.querySelectorAll('[data-year]').forEach((node) => {
  node.textContent = CONFIG.year;
});

resizeFireworksCanvas();
startAmbientFireworksShow();

document.getElementById('playButton').addEventListener('click', () => {
  startBackgroundMusic();
  primeFireworksAudio();
  playTone(560, 0.08, 'triangle', 0.05);
  showToast('Cargando mundo… ¡no cierres el servidor!');
  window.setTimeout(() => goToScene(1), 650);
});

document.getElementById('surpriseButton').addEventListener('click', () => openModal('surpriseModal'));
document.getElementById('eventButton').addEventListener('click', () => goToScene(2));
document.getElementById('giftButton').addEventListener('click', () => {
  document.getElementById('giftButton').classList.add('gift-opening');
  playTone(420, 0.16, 'triangle', 0.04);
  playFireworksAudio();
  startFireworksShow();
  window.setTimeout(() => openModal('giftModal'), 420);
});
document.getElementById('openGiftButton').addEventListener('click', () => {
  document.getElementById('giftButton').classList.add('gift-opening');
  playFireworksAudio();
  startFireworksShow();
  window.setTimeout(() => openModal('giftModal'), 350);
});
document.getElementById('finishButton').addEventListener('click', () => {
  closeModal('giftModal');
  showToast('Misión completada. ¡Feliz Año Nuevo! ✦');
  window.setTimeout(() => {
    scenes.forEach((scene, index) => {
      scene.classList.remove('scene-active', 'scene-leaving');
      scene.style.display = index === 0 ? 'flex' : 'none';
      scene.setAttribute('aria-hidden', index === 0 ? 'false' : 'true');
    });
    scenes[0].classList.add('scene-active');
    activeScene = 0;
    clearFireworkImpactCues();
    if (fireworksCanvas) fireworksCanvas.style.opacity = '0.62';
    startAmbientFireworksShow();
  }, 250);
});

document.querySelectorAll('[data-close]').forEach((button) => {
  button.addEventListener('click', () => closeModal(button.dataset.close));
});
document.querySelectorAll('.modal-backdrop').forEach((modal) => {
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeModal(modal.id);
  });
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') document.querySelectorAll('.modal-open').forEach((modal) => closeModal(modal.id));
});

createSparkles();
    window.clearInterval(ambientFireworksShowTimer);
    ambientFireworksShowTimer = null;
  }
  const counter = document.getElementById('countdownWrap');
  const number = document.getElementById('countdownNumber');
  const caption = document.getElementById('eventCaption');
  let count = 3;
  counter.classList.remove('countdown-hidden');
  number.textContent = count;
  caption.textContent = 'PREPARANDO CONFETI…';

  const tick = () => {
    if (count > 1) {
      count -= 1;
      number.textContent = count;
      playTone(500 + count * 100, 0.1, 'sine', 0.04);
      window.setTimeout(tick, 850);
    } else {
      number.textContent = '✦';
      caption.textContent = '¡EVENTO INICIADO!';
      playTone(880, 0.22, 'triangle', 0.05);
      window.setTimeout(() => counter.classList.add('countdown-hidden'), 650);
      playFireworksAudio();
      startFireworksShow();
    }
  };
  window.setTimeout(tick, 850);
}

function createSparkles() {
  const field = document.getElementById('sparkleField');
  const symbols = ['✧', '·', '✦', '✧'];
  for (let i = 0; i < 34; i += 1) {
    const item = document.createElement('span');
    item.className = 'sparkle';
    item.textContent = symbols[i % symbols.length];
    item.style.left = `${Math.random() * 100}%`;
    item.style.top = `${Math.random() * 100}%`;
    item.style.fontSize = `${7 + Math.random() * 13}px`;
    item.style.animationDelay = `${Math.random() * -5}s`;
    item.style.animationDuration = `${2.5 + Math.random() * 4}s`;
    field.appendChild(item);
  }
}

// Personalización ligera del nombre mostrado en textos de la experiencia.
document.querySelectorAll('[data-player-name]').forEach((node) => {
  node.textContent = CONFIG.playerName;
});
document.querySelectorAll('[data-year]').forEach((node) => {
  node.textContent = CONFIG.year;
});

resizeFireworksCanvas();
startAmbientFireworksShow();

document.getElementById('playButton').addEventListener('click', () => {
  startBackgroundMusic();
  primeFireworksAudio();
  playTone(560, 0.08, 'triangle', 0.05);
  showToast('Cargando mundo… ¡no cierres el servidor!');
  window.setTimeout(() => goToScene(1), 650);
});

document.getElementById('surpriseButton').addEventListener('click', () => openModal('surpriseModal'));
document.getElementById('eventButton').addEventListener('click', () => goToScene(2));
document.getElementById('giftButton').addEventListener('click', () => {
  document.getElementById('giftButton').classList.add('gift-opening');
  playTone(420, 0.16, 'triangle', 0.04);
  playFireworksAudio();
  startFireworksShow();
  window.setTimeout(() => openModal('giftModal'), 420);
});
document.getElementById('openGiftButton').addEventListener('click', () => {
  document.getElementById('giftButton').classList.add('gift-opening');
  playFireworksAudio();
  startFireworksShow();
  window.setTimeout(() => openModal('giftModal'), 350);
});
document.getElementById('finishButton').addEventListener('click', () => {
  closeModal('giftModal');
  showToast('Misión completada. ¡Feliz Año Nuevo! ✦');
  window.setTimeout(() => {
    scenes.forEach((scene, index) => {
      scene.classList.remove('scene-active', 'scene-leaving');
      scene.style.display = index === 0 ? 'flex' : 'none';
      scene.setAttribute('aria-hidden', index === 0 ? 'false' : 'true');
    });
    scenes[0].classList.add('scene-active');
    activeScene = 0;
    clearFireworkImpactCues();
    if (fireworksCanvas) fireworksCanvas.style.opacity = '0.62';
    startAmbientFireworksShow();
  }, 250);
});

document.querySelectorAll('[data-close]').forEach((button) => {
  button.addEventListener('click', () => closeModal(button.dataset.close));
});
document.querySelectorAll('.modal-backdrop').forEach((modal) => {
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeModal(modal.id);
  });
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') document.querySelectorAll('.modal-open').forEach((modal) => closeModal(modal.id));
});

createSparkles();
