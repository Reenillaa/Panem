// Teclado: flechas o WASD para caminar, E/Espacio/Intro para interactuar.
export type DirKey = 'up' | 'down' | 'left' | 'right';
const MAP: Record<string, DirKey> = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
};
export class Input {
  private held: DirKey[] = [];
  private pressed = new Set<string>();
  constructor() {
    addEventListener('keydown', (e) => {
      const d = MAP[e.code];
      if (d) { e.preventDefault(); if (!this.held.includes(d)) this.held.push(d); }
      if (!e.repeat) this.pressed.add(e.code);
    });
    addEventListener('keyup', (e) => { const d = MAP[e.code]; if (d) this.held = this.held.filter((x) => x !== d); });
    addEventListener('blur', () => { this.held = []; });
  }
  /** Última dirección pulsada que sigue mantenida (sin diagonales). */
  dir(): DirKey | null { return this.held.length ? this.held[this.held.length - 1] : null; }
  take(...codes: string[]) { for (const c of codes) if (this.pressed.has(c)) { this.pressed.clear(); return true; } return false; }
  endFrame() { this.pressed.clear(); }
}
