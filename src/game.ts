import { useEffect, useReducer } from 'react';
import { CHECK_ORDER, faultFor, FAULTS, isFault, PARTS, type FaultId, type PartId } from './machine/faults.ts';

export const ROUND_SECONDS = 60;
export const WRONG_COSTS = 5;

export interface Result {
  fault: FaultId;
  found: boolean;
  seconds: number;
}

export interface Game {
  stage: 'intro' | 'playing' | 'taped' | 'reveal' | 'done';
  deck: FaultId[];
  round: number;
  results: Result[];
  clock: boolean;
  /** The clock waits for the player's first press, so reading costs no time. */
  started: boolean;
  elapsed: number;
  choosing: boolean;
  taped: PartId | null;
  feedback: string;
}

export type GameAction =
  | { type: 'start'; first?: FaultId | null }
  | { type: 'clock'; on: boolean }
  | { type: 'touch' }
  | { type: 'tick'; seconds: number }
  | { type: 'choose'; on: boolean }
  | { type: 'report'; part: PartId }
  | { type: 'reveal' }
  | { type: 'next' }
  | { type: 'finish' };

const shuffle = <T,>(cards: readonly T[]) => {
  const deck = [...cards];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
};

/** All eight faults in a random order, opening with one that the first three checks find. */
const deal = (first?: FaultId | null) => {
  const opener = first ?? shuffle(CHECK_ORDER.slice(0, 3))[0];
  return [opener, ...shuffle(FAULTS.map((fault) => fault.id).filter((id) => id !== opener))];
};

const fresh = { started: false, elapsed: 0, choosing: false, taped: null, feedback: '' };
const intro: Game = { stage: 'intro', deck: [], round: 0, results: [], clock: true, ...fresh };

export function play(game: Game, action: GameAction): Game {
  switch (action.type) {
    case 'start':
      return { ...game, ...fresh, stage: 'playing', deck: deal(action.first), round: 0, results: [] };
    case 'clock':
      return { ...game, clock: action.on };
    case 'touch':
      return game.stage === 'playing' && !game.started ? { ...game, started: true } : game;
    case 'choose':
      return game.stage === 'playing' ? { ...game, started: true, choosing: action.on } : game;
    case 'tick': {
      if (game.stage !== 'playing') return game;
      const elapsed = game.elapsed + action.seconds;
      return game.clock && elapsed >= ROUND_SECONDS ? endRound({ ...game, elapsed: ROUND_SECONDS }, false, 'reveal') : { ...game, elapsed };
    }
    case 'report': {
      if (game.stage !== 'playing') return game;
      if (faultFor(game.deck[game.round]).parts.includes(action.part))
        return { ...endRound(game, true, 'taped'), taped: action.part };
      const elapsed = game.clock ? Math.min(ROUND_SECONDS, game.elapsed + WRONG_COSTS) : game.elapsed;
      const cost = game.clock ? `${WRONG_COSTS} seconds lost.` : 'Keep looking.';
      return { ...game, elapsed, choosing: false, feedback: `Not the ${PARTS[action.part].toLowerCase()}. ${cost}` };
    }
    case 'reveal':
      return game.stage === 'taped' ? { ...game, stage: 'reveal' } : game;
    case 'next':
      return game.round + 1 < game.deck.length ? { ...game, ...fresh, stage: 'playing', round: game.round + 1 } : { ...game, stage: 'done' };
    case 'finish':
      return { ...game, stage: 'done' };
  }
}

const endRound = (game: Game, found: boolean, stage: 'taped' | 'reveal'): Game => ({
  ...game,
  stage,
  choosing: false,
  feedback: '',
  results: [...game.results, { fault: game.deck[game.round], found, seconds: game.elapsed }],
});

export function useGame(paused: boolean) {
  const [game, dispatch] = useReducer(play, intro);
  const running = game.stage === 'playing' && game.started && !paused;

  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      // The clock stops while the tab is in the background.
      if (!document.hidden) dispatch({ type: 'tick', seconds: (now - last) / 1000 });
      last = now;
    }, 100);
    return () => clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (game.stage !== 'taped') return;
    const timer = setTimeout(() => dispatch({ type: 'reveal' }), 1100);
    return () => clearTimeout(timer);
  }, [game.stage]);

  return [game, dispatch] as const;
}

/** ?play=short-change opens the game with that fault. */
export const firstFault = () => {
  const id = new URLSearchParams(location.search).get('play');
  return isFault(id) ? id : null;
};
