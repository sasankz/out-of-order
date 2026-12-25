import type { FaultId } from '../machine/faults.ts';
import data from './evidence.json';

/** Everything here is written by scripts/evidence.ts from real test runs. */
export interface TestRecord {
  id: string;
  layer: string;
  title: string;
  rule: number | null;
  file: string;
  code: string;
}

export interface Outcome {
  ok: boolean;
  ms: number;
  expected?: string;
  got?: string;
}

export interface Frame {
  src: string;
  label: string;
  /** What was touched, as fractions of the picture: left, top, width, height. */
  target: [number, number, number, number] | null;
  ok: boolean;
}

export interface Evidence {
  ranAt: string;
  tests: TestRecord[];
  outcomes: Record<string, Record<string, Outcome>>;
  replays: Record<string, { width: number; height: number; frames: Frame[] }>;
}

export const evidence = data as unknown as Evidence;

export const caught = (fault: FaultId, testId: string) => evidence.outcomes[fault]?.[testId]?.ok === false;
export const seconds = (value: number) => `${value.toFixed(1)} s`;
