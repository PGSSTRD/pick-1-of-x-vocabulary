export type RandomSource = () => number;

export const browserRandom: RandomSource = () => {
  if (globalThis.crypto?.getRandomValues) {
    const values = new Uint32Array(1);
    globalThis.crypto.getRandomValues(values);
    return values[0] / 2 ** 32;
  }
  return Math.random();
};

export function shuffle<T>(items: readonly T[], random: RandomSource = browserRandom): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const sample = random();
    if (sample < 0 || sample >= 1 || !Number.isFinite(sample)) {
      throw new Error("Random source must return a finite value from 0 (inclusive) to 1 (exclusive).");
    }
    const swapIndex = Math.floor(sample * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function seededRandom(seed: number): RandomSource {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}
