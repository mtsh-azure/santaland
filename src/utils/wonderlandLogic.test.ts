import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeHolidayCountdown,
  countCustomPhotos,
  DEFAULT_MEMORIES,
  distanceXZ,
  getMuseumFramePlacement,
  headingAngleDeg,
  padTwo,
  resolveMuseumMovement,
  resolveVillageMovement,
  TOTAL_SARA_SLOTS,
  TOTAL_TOGETHER_SLOTS,
} from './wonderlandLogic';

test('default memories contain exactly 6 solo slots for Sara and 4 together slots', () => {
  const sara = DEFAULT_MEMORIES.filter((m) => m.category === 'sara');
  const together = DEFAULT_MEMORIES.filter((m) => m.category === 'together');
  assert.equal(sara.length, TOTAL_SARA_SLOTS);
  assert.equal(together.length, TOTAL_TOGETHER_SLOTS);
  assert.equal(DEFAULT_MEMORIES.length, 10);
});

test('computeHolidayCountdown detects Christmas Day accurately', () => {
  const xmas = new Date(2026, 11, 25, 10, 30, 0);
  const res = computeHolidayCountdown(xmas, 11, 25);
  assert.equal(res.isToday, true);
  assert.equal(res.days, 0);
});

test('computeHolidayCountdown counts down accurately on Christmas Eve', () => {
  const eve = new Date(2026, 11, 24, 12, 0, 0);
  const res = computeHolidayCountdown(eve, 11, 25);
  assert.equal(res.isToday, false);
  assert.equal(res.days, 0);
  assert.equal(res.hours, 12);
  assert.equal(res.minutes, 0);
});

test('computeHolidayCountdown wraps to next year after Dec 25', () => {
  const dec26 = new Date(2026, 11, 26, 0, 0, 0);
  const res = computeHolidayCountdown(dec26, 11, 25);
  assert.equal(res.isToday, false);
  assert.equal(res.days, 364);
});

test('resolveVillageMovement pushes player out of the central tree and clamps world radius', () => {
  const pushed = resolveVillageMovement(0, -2.0);
  const distFromTree = distanceXZ(pushed.x, pushed.z, 0, -2.2);
  assert.ok(distFromTree >= 3.5, `expected outside tree collider, got ${distFromTree}`);

  const clamped = resolveVillageMovement(50, 0);
  assert.ok(Math.hypot(clamped.x, clamped.z) <= 28.01);
});

test('resolveMuseumMovement keeps characters inside gallery walls', () => {
  const out = resolveMuseumMovement(-50, 20);
  assert.equal(out.x, -9.5);
  assert.equal(out.z, 6.2);
});

test('countCustomPhotos tallies sara and together uploads separately', () => {
  const updated = DEFAULT_MEMORIES.map((m) =>
    m.id === 'sara-1' || m.id === 'sara-2' || m.id === 'together-1'
      ? { ...m, isCustom: true }
      : m,
  );
  const counts = countCustomPhotos(updated);
  assert.equal(counts.saraCustom, 2);
  assert.equal(counts.togetherCustom, 1);
  assert.equal(counts.totalCustom, 3);
});

test('padTwo and headingAngleDeg format cleanly', () => {
  assert.equal(padTwo(5), '05');
  assert.equal(padTwo(12), '12');
  assert.equal(headingAngleDeg(0, 0, 0, -10), 0);
  assert.equal(headingAngleDeg(0, 0, 10, 0), 90);
});

test('all 10 museum frame placements have distinct coordinates', () => {
  const keys = new Set<string>();
  for (let i = 0; i < 10; i++) {
    const p = getMuseumFramePlacement(i);
    const key = `${p.x.toFixed(1)}_${p.z.toFixed(1)}`;
    assert.ok(!keys.has(key), `duplicate frame position ${key}`);
    keys.add(key);
  }
});
