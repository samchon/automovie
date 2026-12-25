import assert from "node:assert/strict";

import type { IAutoMovieGarmentSolver } from "@automovie/interface";
import { test } from "vitest";

import { prepareGarmentGap } from "./prepareGarmentGap";

function measureGarmentGap({ outer, inner, solid }: {
  outer: IAutoMovieGarmentSolver.ISurface; inner: IAutoMovieGarmentSolver.ISurface; solid: boolean;
}): ReturnType<ReturnType<typeof prepareGarmentGap>> {
  return prepareGarmentGap({ inner, solid })(outer);
}

/** A square sheet of `side` metres in cells of 0.1 m, facing +Z, at the height `z` gives. */
function sheet(side: number, z: (x: number, y: number) => number): IAutoMovieGarmentSolver.ISurface {
  const cells: number = Math.round(side / 0.1);
  const [positions, indices]: [number[], number[]] = [[], []];
  for (let i: number = 0; i <= cells; ++i) for (let k: number = 0; k <= cells; ++k) {
    const [x, y] = [i * 0.1 - side / 2, k * 0.1 - side / 2];
    positions.push(x, y, z(x, y));
    if (i === cells || k === cells) continue;
    const a: number = i * (cells + 1) + k;
    const b: number = a + cells + 1;
    indices.push(a, b, a + 1, a + 1, b, b + 1);
  }
  return { positions, indices };
}
/** A box about the origin with outward faces. */
function box(half: number): IAutoMovieGarmentSolver.ISurface {
  const positions: number[] = [];
  for (const x of [-half, half]) for (const y of [-half, half]) for (const z of [-half, half]) positions.push(x, y, z);
  return { positions, indices: [
    0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1,
    2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3,
  ] };
}
const near = (a: number, b: number): void => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const dip = (depth: number) => (x: number, y: number): number => Math.hypot(x, y) < 0.05 ? 0.02 - depth : 0.02;

test("a clear cloth has its least distance and where it is", (): void => {
  const { distance, at } = measureGarmentGap({
    outer: sheet(0.6, dip(0.015)), inner: sheet(1, () => 0), solid: false,
  });
  near(distance, 0.005);
  near(at.x, 0);
  near(at.y, 0);
  near(at.z, 0.005);
});

test("a cloth that dips through the surface is as deep as its lowest vertex", (): void => {
  const { distance, at } = measureGarmentGap({
    outer: sheet(0.6, dip(0.032)), inner: sheet(1, () => 0), solid: false,
  });
  near(distance, -0.012);
  near(at.z, -0.012);
});

test("a surface that pokes through a flat cloth is as deep as its peak", (): void => {
  const { distance, at } = measureGarmentGap({
    outer: sheet(0.6, () => 0), inner: sheet(1, (x, y) => Math.hypot(x, y) < 0.05 ? 0.01 : -0.01), solid: false,
  });
  near(distance, -0.01);
  near(at.z, 0);
});

test("a cloth that hangs on past the rim of a crossed layer counts only over that layer", (): void => {
  // The outer sheet slopes under the inner one and goes on for 0.2 m beyond its rim.
  const { distance } = measureGarmentGap({
    outer: sheet(1, (x) => -0.1 * (x + 0.05)), inner: sheet(0.6, () => 0), solid: false,
  });
  assert.ok(distance < -0.02 && distance > -0.036, `${distance}`);
});

test("a cloth buried in a body crosses nothing and is as deep as its deepest vertex", (): void => {
  const buried = sheet(0.4, () => 0.9);
  const inside = measureGarmentGap({ outer: buried, inner: box(1), solid: true });
  near(inside.distance, -0.1);
  // The same faces without a body behind them are only a surface at a distance.
  near(measureGarmentGap({ outer: buried, inner: box(1), solid: false }).distance, 0.1);
});

test("a surface whose faces include one without area is measured like any other", (): void => {
  const flat = sheet(1, () => 0);
  const inner = { positions: flat.positions, indices: [...Array.from(flat.indices), 0, 1, 1] };
  near(measureGarmentGap({ outer: sheet(0.6, dip(0.032)), inner, solid: false }).distance, -0.012);
});

test("edges that only graze each other lie at zero", (): void => {
  const outer = { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2] };
  const inner = { positions: [0.2, 0.2, -1, 0.2, 0.2, 1, -1, -1, 0], indices: [0, 1, 2] };
  const { distance, at } = measureGarmentGap({ outer, inner, solid: false });
  assert.ok(distance <= 0);
  near(at.z, 0);
});

test("an open surface marked solid encloses no body and measures a clear cloth's gap", (): void => {
  const openSkin: IAutoMovieGarmentSolver.ISurface = {
    positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
    indices: [0, 1, 2, 0, 2, 3],
  };
  const patch = (z: number): IAutoMovieGarmentSolver.ISurface => ({
    positions: [0.3, 0.1, z, 0.8, 0.1, z, 0.8, 0.6, z],
    indices: [0, 1, 2],
  });
  const measure = prepareGarmentGap({ inner: openSkin, solid: true });
  const front = measure(patch(0.01));
  near(front.distance, 0.01);
  near(front.at.z, 0.01);
  const back = measure(patch(-0.01));
  near(back.distance, 0.01);
  near(back.at.z, -0.01);
  // A cloth that crosses the open surface still reports its penetration depth below zero.
  const dipping = measureGarmentGap({
    outer: sheet(0.6, dip(0.032)),
    inner: sheet(1, () => 0),
    solid: true,
  });
  near(dipping.distance, -0.012);
  near(dipping.at.z, -0.012);
});
