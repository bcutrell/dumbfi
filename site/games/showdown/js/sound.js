// Tiny square-wave bleeps, made on the spot. No audio files.

let audio;
let muted = false;
try {
  muted = localStorage.getItem('showdown-muted') === '1';
} catch { /* private browsing: just play sound */ }

export const isMuted = () => muted;
export function setMuted(value) {
  muted = value;
  try {
    localStorage.setItem('showdown-muted', value ? '1' : '0');
  } catch { /* nothing to remember it with */ }
}

function note(frequency, start = 0, length = 0.08, type = 'square', volume = 0.04) {
  if (muted) return;
  try {
    audio ??= new (window.AudioContext ?? window.webkitAudioContext)();
  } catch {
    return; // no Web Audio in this browser, so play on in silence
  }
  if (audio.state === 'suspended') audio.resume();
  const from = audio.currentTime + start;
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  tone.type = type;
  tone.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, from);
  gain.gain.exponentialRampToValueAtTime(0.0001, from + length);
  tone.connect(gain).connect(audio.destination);
  tone.start(from);
  tone.stop(from + length);
}

const run = (notes, gap, ...rest) => notes.forEach((f, i) => note(f, i * gap, ...rest));

export const sound = {
  click: () => note(330, 0, 0.05),
  deal: (i) => note(180 + i * 40, i * 0.06, 0.05, 'triangle', 0.08),
  play: () => run([220, 330, 440], 0.05),
  score: (up, i) => note(up ? 440 * 1.12 ** i : 260 * 0.92 ** i, 0, 0.09),
  win: () => run([392, 523, 659, 784, 659, 784, 1047], 0.11, 0.18),
  lose: () => run([392, 370, 349, 330, 220], 0.17, 0.25, 'triangle', 0.09),
};
