import {
  FACING_DOWN,
  FACING_LEFT,
  FACING_RIGHT,
  FACING_UP,
  type RawTick,
  type Recording,
} from "@labyrinth/shared";
import { MAX_RECORDING_SEC, RECORDING_HZ, SEASON_ID } from "../config.js";
import type { Facing } from "../entities/Player.js";

const facingToCode = (f: Facing): number =>
  f === "up" ? FACING_UP : f === "down" ? FACING_DOWN : f === "left" ? FACING_LEFT : FACING_RIGHT;

const TICK_INTERVAL_MS = 1000 / RECORDING_HZ;
const MAX_TICKS = RECORDING_HZ * MAX_RECORDING_SEC;

export class Recorder {
  private ticks: RawTick[] = [];
  private lastTickMs = 0;
  private startMs = 0;

  start(nowMs: number): void {
    this.ticks = [];
    this.lastTickMs = nowMs - TICK_INTERVAL_MS;
    this.startMs = nowMs;
  }

  sample(nowMs: number, x: number, y: number, facing: Facing, action: number = 0): void {
    if (this.ticks.length >= MAX_TICKS) return;
    if (nowMs - this.lastTickMs < TICK_INTERVAL_MS) return;
    this.ticks.push({ x, y, facing: facingToCode(facing), action });
    this.lastTickMs = nowMs;
  }

  build(): Recording {
    return {
      seasonId: SEASON_ID,
      hz: RECORDING_HZ,
      startTime: this.startMs,
      ticks: this.ticks,
    };
  }

  get tickCount(): number {
    return this.ticks.length;
  }
}
