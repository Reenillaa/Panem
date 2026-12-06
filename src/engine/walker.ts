// Movimiento por casillas en cuatro direcciones + animación del sprite exportado.
// Las etiquetas de la hoja siguen <direccion>_<accion>: frente/izquierda/derecha/espalda × reposo/andar.
import { Animator, Sheet } from './sprites';
import type { DirKey } from './input';

export const DIR_TAG: Record<DirKey, string> = { down: 'frente', left: 'izquierda', right: 'derecha', up: 'espalda' };
const DELTA: Record<DirKey, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export class Walker {
  tx: number; ty: number;
  dir: DirKey = 'down';
  moving = false;
  private t = 0;
  private from = { x: 0, y: 0 };
  to = { x: 0, y: 0 };
  readonly anim: Animator;
  /** segundos por casilla */
  stepTime = 0.2;
  onArrive?: (tx: number, ty: number) => void;

  constructor(sheet: Sheet, tx: number, ty: number, private tile: number, private blocked: (x: number, y: number) => boolean) {
    this.tx = tx; this.ty = ty;
    this.anim = new Animator(sheet, 'frente_reposo');
  }

  /** Posición del ancla (centro de los pies) en píxeles del mundo. */
  feet() {
    const k = this.moving ? this.t : 0;
    const x = this.moving ? this.from.x + (this.to.x - this.from.x) * k : this.tx;
    const y = this.moving ? this.from.y + (this.to.y - this.from.y) * k : this.ty;
    return { x: x * this.tile + this.tile / 2, y: (y + 1) * this.tile - 3 };
  }

  update(dt: number, want: DirKey | null) {
    if (!this.moving && want) {
      this.dir = want;
      const [dx, dy] = DELTA[want];
      const nx = this.tx + dx, ny = this.ty + dy;
      if (!this.blocked(nx, ny)) {
        this.moving = true; this.t = 0;
        this.from = { x: this.tx, y: this.ty }; this.to = { x: nx, y: ny };
      }
    }
    if (this.moving) {
      this.t += dt / this.stepTime;
      if (this.t >= 1) {
        this.tx = this.to.x; this.ty = this.to.y; this.moving = false;
        this.onArrive?.(this.tx, this.ty);
        // si se mantiene la tecla, encadena el siguiente paso sin cortar la animación
        if (want) { this.update(0, want); if (this.moving) this.t = 0; }
      }
    }
    this.anim.play(`${DIR_TAG[this.dir]}_${this.moving ? 'andar' : 'reposo'}`);
    this.anim.update(dt);
  }

  draw(ctx: CanvasRenderingContext2D) {
    const f = this.feet();
    this.anim.draw(ctx, f.x, f.y);
  }
}
