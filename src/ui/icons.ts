// Line icons in the style of the brief's control study.
const P: Record<string, string> = {
  hammer: 'M9 39 27 21M23 11l14 14-6 6-14-14zM27 7l14 14', shield: 'M24 8l13 4v10c0 9-6 15-13 18-7-3-13-9-13-18V12z', burst: 'M24 6v10M24 32v10M6 24h10M32 24h10M11 11l7 7M30 30l7 7M37 11l-7 7M18 30l-7 7M24 21v6M21 24h6',
  bow: 'M12 8c18 2 26 10 28 28M12 8l28 28M10 38 34 14M34 14h-9M34 14v9M10 38l1-7M10 38l7-1', snare: 'M24 7l8 17-8 17-8-17zM12 12l24 24M36 12 12 36', volley: 'M8 40 34 14M34 14h-9M34 14v9M6 28 22 12M22 12h-7M22 12v7M20 42 36 26M36 26h-7M36 26v7',
  spark: 'M27 5 13 27h10l-3 16 15-23H25z', pool: 'M24 30c10 0 17-3 17-7s-7-7-17-7-17 3-17 7 7 7 17 7zM24 26c5 0 8-1 8-3s-3-3-8-3-8 1-8 3 3 3 8 3zM14 36c3 1.500 6 2 10 2s7-.5 10-2', flare: 'M24 6c2 8 10 11 10 20a10 10 0 0 1-20 0c0-5 3-7 5-11 1 3 2 4 4 5 1-5 1-9 1-14z',
  sickles: 'M10 39l8-8M18 31C10 20 18 9 31 9c-8 3-11 11-8 17M38 39l-8-8M30 31c5-6 6-13 2-20', slip: 'M8 16h18M4 24h20M8 32h18M28 12l12 12-12 12', reap: 'M24 8a16 16 0 1 0 16 16M40 24c-1-6-5-9-10-9 6 3 7 8 6 14M24 18v12M18 24h12', dodge: 'M10 12l12 12-12 12M24 12l12 12-12 12',
  pause: 'M18 12v24M30 12v24', lock: 'M15 22v-6a9 9 0 0 1 18 0v6M12 22h24v18H12zM24 29v5', close: 'M13 13l22 22M35 13 13 35', heart: 'M24 38S9 29 9 19a7.500 7.500 0 0 1 15-2 7.500 7.500 0 0 1 15 2c0 10-15 19-15 19z',
};
export const icon = (n: string, w = 2.6) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n] ?? P.burst}"/></svg>`;
