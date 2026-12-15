import { describe, expect, it } from 'vitest';
import { EMPTY_LOCK, formatLeft, LOCK_STEPS, lockInfo, MAX_FAILS, parseLock, registerFailure, type LockState } from './lockout';

const fail = (s: LockState, now: number, times: number) => {
  let st = s;
  for (let i = 0; i < times; i++) st = registerFailure(st, now).state;
  return st;
};

describe('login lockout', () => {
  it('counts down the attempts left and locks on the 5th failure for 5 minutes', () => {
    let s = { ...EMPTY_LOCK };
    for (let i = 1; i < MAX_FAILS; i++) {
      const r = registerFailure(s, 0);
      s = r.state;
      expect(r.info).toEqual({ locked: false, attemptsLeft: MAX_FAILS - i });
    }
    const r = registerFailure(s, 1000);
    expect(r.info).toEqual({ locked: true, forever: false, until: 1000 + 5 * 60_000 });
  });

  it('escalates 5 min → 1 h → 1 day → 1 week → 1 month → forever', () => {
    let s = { ...EMPTY_LOCK };
    let now = 0;
    for (const step of LOCK_STEPS) {
      s = fail(s, now, MAX_FAILS);
      const info = lockInfo(s, now);
      if (step === Infinity) {
        expect(info).toEqual({ locked: true, forever: true, until: null });
      } else {
        expect(info).toEqual({ locked: true, forever: false, until: now + step });
        expect(lockInfo(s, now + step - 1).locked).toBe(true);
        now += step;
        expect(lockInfo(s, now)).toEqual({ locked: false, attemptsLeft: MAX_FAILS });
      }
    }
    expect(lockInfo(s, now + 1e12).locked).toBe(true);
  });

  it('ignores failures while locked', () => {
    const s = fail({ ...EMPTY_LOCK }, 0, MAX_FAILS);
    expect(registerFailure(s, 10).state).toBe(s);
  });

  it('parses stored state defensively', () => {
    expect(parseLock(null)).toEqual(EMPTY_LOCK);
    expect(parseLock({ fails: 99, level: 2, until: 'x', forever: 'yes' })).toEqual({ fails: 4, level: 2, until: 0, forever: false });
  });

  it('formats the time left', () => {
    const day = (n: number) => `${n} kun`;
    expect(formatLeft(299_001, day)).toBe('5:00');
    expect(formatLeft(59 * 60_000, day)).toBe('59:00');
    expect(formatLeft(3_600_000, day)).toBe('1:00:00');
    expect(formatLeft(7 * 86_400_000 - 1000, day)).toBe('6 kun 23:59:59');
  });
});
