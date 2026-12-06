// Sonido sintetizado con WebAudio (sin archivos): pitidos de interfaz, monedas, golpes y cañonazos.
// Provisional: se sustituirá por efectos grabados (ver docs/RECURSOS.md).
type Efecto = 'mover' | 'ok' | 'no' | 'letra' | 'moneda' | 'golpe' | 'canon' | 'puerta' | 'paso' | 'exito' | 'fallo' | 'campana';

let ac: AudioContext | null = null;
let silencio = localStorage.getItem('panem:silencio') === '1';
export const alternarSonido = () => { silencio = !silencio; localStorage.setItem('panem:silencio', silencio ? '1' : '0'); return !silencio; };
export const sonidoActivo = () => !silencio;

function ctx() {
  if (!ac) { try { ac = new AudioContext(); } catch { return null; } }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

function tono(f0: number, f1: number, dur: number, tipo: OscillatorType, vol: number, t0 = 0) {
  const a = ctx(); if (!a) return;
  const t = a.currentTime + t0;
  const o = a.createOscillator(), g = a.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
function ruido(dur: number, vol: number, corte: number) {
  const a = ctx(); if (!a) return;
  const n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = b; f.type = 'lowpass'; f.frequency.value = corte; g.gain.value = vol;
  s.connect(f).connect(g).connect(a.destination); s.start();
}

export function sonido(e: Efecto) {
  if (silencio) return;
  switch (e) {
    case 'mover': tono(660, 660, 0.04, 'square', 0.03); break;
    case 'ok': tono(880, 1320, 0.07, 'square', 0.04); break;
    case 'no': tono(200, 140, 0.12, 'square', 0.05); break;
    case 'letra': tono(520 + Math.random() * 80, 500, 0.025, 'square', 0.015); break;
    case 'moneda': tono(988, 988, 0.06, 'square', 0.04); tono(1319, 1319, 0.12, 'square', 0.04, 0.06); break;
    case 'golpe': ruido(0.12, 0.25, 900); tono(160, 60, 0.1, 'triangle', 0.15); break;
    case 'canon': ruido(0.9, 0.6, 300); tono(70, 30, 0.8, 'sine', 0.4); break;
    case 'puerta': tono(300, 200, 0.08, 'triangle', 0.06); tono(220, 160, 0.08, 'triangle', 0.05, 0.07); break;
    case 'paso': ruido(0.03, 0.04, 1200); break;
    case 'exito': [523, 659, 784, 1046].forEach((f, i) => tono(f, f, 0.12, 'square', 0.04, i * 0.09)); break;
    case 'fallo': [392, 330, 262].forEach((f, i) => tono(f, f * 0.98, 0.16, 'square', 0.04, i * 0.12)); break;
    case 'campana': [784, 784 * 1.5].forEach((f, i) => tono(f, f, 1.4, 'sine', 0.08, i * 0.02)); break;
  }
}
