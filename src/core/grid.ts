import { GRID } from '../config/constants';
import type { AnimalEntity } from './types';

/** Grid occupancy + placement validation. Engine-agnostic. */
export class Grid {
  readonly rows = GRID.rows;
  readonly cols = GRID.cols;
  private cells: (AnimalEntity | null)[][];

  constructor() {
    this.cells = Array.from({ length: GRID.rows }, () =>
      Array<AnimalEntity | null>(GRID.cols).fill(null),
    );
  }

  inBounds(col: number, row: number): boolean {
    return col >= 0 && col < this.cols && row >= 0 && row < this.rows;
  }

  at(col: number, row: number): AnimalEntity | null {
    if (!this.inBounds(col, row)) return null;
    return this.cells[row][col];
  }

  isEmpty(col: number, row: number): boolean {
    return this.inBounds(col, row) && this.cells[row][col] === null;
  }

  place(animal: AnimalEntity): boolean {
    if (!this.isEmpty(animal.col, animal.row)) return false;
    this.cells[animal.row][animal.col] = animal;
    return true;
  }

  remove(col: number, row: number): AnimalEntity | null {
    const a = this.at(col, row);
    if (a) this.cells[row][col] = null;
    return a;
  }
}