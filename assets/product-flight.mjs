import { makeShot } from './flight-camera.mjs';

const destination = 'https://neuron-lessons-premium.vercel.app/';
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let preparation;
let started = false;

function prepare() {
  if (motion.matches) return Promise.resolve(null);
  preparation ??= Promise.all([
    ['person', 'ME.png'],
    ['globe', 'globe.jpg']
  ].map(async ([name, file]) => {
    const image = new Image();
    image.src = new URL(file, import.meta.url);
    await image.decode();
    return [name, image];
  })).then(assets => makeShot(Object.fromEntries(assets))).catch(() => null);
  return preparation;
}

window.addEventListener('bravovic:prepare-flight', prepare);
window.addEventListener('bravovic:product-received', async () => {
  if (started) return;
  started = true;
  const go = () => location.assign(destination);
  const paint = await Promise.race([prepare(), new Promise(resolve => setTimeout(() => resolve(null), 2200))]);
  if (!paint || motion.matches) return go();

  const overlay = document.createElement('div');
  const canvas = document.createElement('canvas');
  const page = document.querySelector('main.page');
  const skip = document.createElement('a');
  overlay.className = 'product-flight';
  canvas.setAttribute('aria-hidden', 'true');
  skip.className = 'product-flight-skip';
  skip.href = destination;
  skip.textContent = 'Skip to Choose any neuron';
  overlay.append(canvas, skip);
  document.body.append(overlay);
  skip.focus({ preventScroll: true });
  page.inert = true;

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 1.75, 1800 / Math.max(innerWidth, innerHeight));
    canvas.width = Math.round(innerWidth * ratio);
    canvas.height = Math.round(innerHeight * ratio);
  }
  resize();
  addEventListener('resize', resize);
  const start = performance.now();
  function frame(now) {
    const time = Math.max(0, (now - start) / 1000);
    if (time >= 7.55) return go();
    try {
      paint(canvas, time);
      overlay.style.opacity = Math.min(1, time / 1.08);
    } catch {
      return go();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}, { once: true });
