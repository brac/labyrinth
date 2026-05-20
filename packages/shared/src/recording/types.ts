export interface RawTick {
  readonly x: number;
  readonly y: number;
  readonly facing: number;
  readonly action: number;
}

export interface Recording {
  readonly seasonId: string;
  readonly hz: number;
  readonly startTime: number;
  readonly ticks: ReadonlyArray<RawTick>;
}

export const FACING_DOWN = 0;
export const FACING_UP = 1;
export const FACING_LEFT = 2;
export const FACING_RIGHT = 3;
