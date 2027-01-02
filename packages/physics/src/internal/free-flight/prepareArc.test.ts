import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { STATE } from "../free-flight/STATE";
import type { IFlightBody } from "./IFlightBody";
import { prepareArc } from "./prepareArc";
import { writeFlightPieces } from "./writeFlightPieces";

function close(actual: number, expected: number, tol: number = 1e-12): void {
  assert.ok(Math.abs(actual - expected) <= tol, `${actual} vs ${expected}`);
}

describe("prepareArc scalar playback parity", (): void => {
  test("matches ballistic flight with and without sway or shift", (): void => {
    const base = Float64Array.of(1, 2, -0.5, 0, 0, 0, 1, 2, 5, -1, 0.3, -0.4, 0.2);
    const arcNoSway = prepareArc({
      state: base,
      start: 1,
      end: 3,
      pull: [0, -9.81, 0],
      twist: [0.1, -0.2, 0.05],
    });
    const out = new Float64Array(STATE);
    arcNoSway.read(2.5, out);
    const dt = 1.5;
    close(out[0]!, 1 + dt * 2);
    close(out[1]!, 2 + dt * (5 - 0.5 * 9.81 * dt));
    close(out[2]!, -0.5 - dt);
    close(out[7]!, 2);
    close(out[8]!, 5 - 9.81 * dt);
    close(out[9]!, -1);
    close(out[10]!, 0.3 + dt * 0.1);
    close(out[11]!, -0.4 - dt * 0.2);
    close(out[12]!, 0.2 + dt * 0.05);
    const expectedTurn = AutoMovieGeometryQuaternion.fromAxisAngleVector({
      x: dt * (0.3 + 0.5 * dt * 0.1),
      y: dt * (-0.4 - 0.5 * dt * 0.2),
      z: dt * (0.2 + 0.5 * dt * 0.05),
    });
    close(out[3]!, expectedTurn.x);
    close(out[4]!, expectedTurn.y);
    close(out[5]!, expectedTurn.z);
    close(out[6]!, expectedTurn.w);

    const sway: readonly [number, number, number] = [0.2, 0.5, -0.3];
    const shift: readonly [number, number, number] = [0.4, -0.2, 0.6];
    const arcWithSway = prepareArc({
      state: base,
      start: 1,
      end: 3,
      pull: [0, -9.81, 0],
      twist: [0.1, -0.2, 0.05],
      sway,
      shift,
    });
    arcWithSway.read(2.5, out);
    const share = 1.5 / 2;
    const ease = share * share * (3 - 2 * share);
    const pace = (6 * share * (1 - share)) / 2;
    close(out[0]!, 1 + dt * 2 + ease * shift[0]);
    close(out[7]!, 2 + pace * shift[0]);
    const outer = AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: dt * sway[0], y: dt * sway[1], z: dt * sway[2] });
    const inner = AutoMovieGeometryQuaternion.fromAxisAngleVector({
      x: dt * (0.3 - sway[0] + 0.5 * dt * 0.1),
      y: dt * (-0.4 - sway[1] - 0.5 * dt * 0.2),
      z: dt * (0.2 - sway[2] + 0.5 * dt * 0.05),
    });
    const combined = AutoMovieGeometryQuaternion.multiply(outer, inner);
    close(out[3]!, combined.x);
    close(out[4]!, combined.y);
    close(out[5]!, combined.z);
    close(out[6]!, combined.w);
    const rotRate = AutoMovieGeometryQuaternion.rotateVector(outer, {
      x: 0.3 - sway[0] + dt * 0.1,
      y: -0.4 - sway[1] - dt * 0.2,
      z: 0.2 - sway[2] + dt * 0.05,
    });
    close(out[10]!, rotRate.x + sway[0]);
    close(out[11]!, rotRate.y + sway[1]);
    close(out[12]!, rotRate.z + sway[2]);
  });
  test("rounded extrema enclose the adjacent vertex samples, both signs and shifted ends", () => {
    for (const sign of [-1, 1]) for (const shift of [0, -1 / 64, 1 / 64]) {
      const state = Float64Array.of(0, 0, 0, 0, 0, 0, 1, sign, 0, 0, 0, 0, 0);
      const arc = prepareArc({ state, start: 0, end: 1, pull: [-3 * sign, 0, 0],
        twist: [0, 0, 0], shift: [shift, 0, 0] });
      const at = new Float64Array(STATE);
      const bounds = new Float64Array(6);
      for (const reach of [0, 1 / 8]) {
        arc.bound!(0, 1, reach, bounds);
        assert.ok(bounds.every(Number.isFinite));
        for (const t of [0, 0.33333333333333326, 1 / 3, 0.33333333333333337, 1 - 2 ** -53, 1]) {
          arc.read(t, at);
          const x = 0 + t * (sign - 1.5 * sign * t) + t * t * (3 - 2 * t) * shift;
          assert.ok(at[0] === x);
          assert.ok(bounds[0]! <= x - reach && bounds[3]! >= x + reach);
        }
      }
    }
  });

  test("checks the whole flight interval against independent laws at two scales", (): void => {
    for (const scale of [1, 1e-3]) {
      const q0 = AutoMovieGeometryQuaternion.normalize({ x: 0.1, y: -0.2, z: 0.3, w: 0.9 });
      const state = Float64Array.of(
        0.5 * scale, 1.25 * scale, -0.75 * scale,
        q0.x, q0.y, q0.z, q0.w,
        2 * scale, 5 * scale, -1 * scale,
        0.4, -0.3, 0.2,
      );
      const pull: readonly [number, number, number] = [0, -10 * scale, 0];
      const twist: readonly [number, number, number] = [0.2, -0.4, 0.3];
      const start = 1, end = 3, duration = end - start;
      const arc = prepareArc({ state, start, end, pull, twist });
      const out = new Float64Array(STATE);
      const apex = 5 / 10;
      const times = [start, start + apex, start + 0.75, start + duration / 2, end];
      for (const second of times) {
        const dt = second - start;
        arc.read(second, out, "right");
        const px = 0.5 * scale + dt * 2 * scale;
        const py = 1.25 * scale + dt * (5 * scale - 5 * scale * dt);
        const pz = -0.75 * scale - dt * 1 * scale;
        const tolerance = 1e-11 * scale + 1e-14;
        close(out[0]!, px, tolerance);
        close(out[1]!, py, tolerance);
        close(out[2]!, pz, tolerance);
        close(out[7]!, 2 * scale, tolerance);
        close(out[8]!, 5 * scale - 10 * scale * dt, tolerance);
        close(out[9]!, -1 * scale, tolerance);
        const ax = dt * (0.4 + 0.5 * dt * 0.2);
        const ay = dt * (-0.3 + 0.5 * dt * -0.4);
        const az = dt * (0.2 + 0.5 * dt * 0.3);
        const turn = AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: ax, y: ay, z: az });
        const expected = AutoMovieGeometryQuaternion.multiply(turn, q0);
        const attitude = AutoMovieGeometryQuaternion.normalize({ x: out[3]!, y: out[4]!, z: out[5]!, w: out[6]! });
        close(attitude.x, expected.x, 1e-11);
        close(attitude.y, expected.y, 1e-11);
        close(attitude.z, expected.z, 1e-11);
        close(attitude.w, expected.w, 1e-11);
        close(out[10]!, 0.4 + dt * 0.2, 1e-11);
        close(out[11]!, -0.3 - dt * 0.4, 1e-11);
        close(out[12]!, 0.2 + dt * 0.3, 1e-11);
      }
      // Apex height of the physical parabola is independent of sampling.
      arc.read(start + apex, out);
      close(out[1]!, 1.25 * scale + (5 * scale) ** 2 / (2 * 10 * scale), 1e-11 * scale);
      // Shifted motion has zero displacement at both ends and zero endpoint speed corrections.
      const shift: readonly [number, number, number] = [0.4 * scale, -0.2 * scale, 0.6 * scale];
      const shifted = prepareArc({ state, start, end, pull, twist, shift });
      shifted.read(start, out);
      close(out[0]!, 0.5 * scale, 1e-11 * scale);
      close(out[7]!, 2 * scale, 1e-11 * scale);
      shifted.read(end, out);
      close(out[0]!, 0.5 * scale + duration * 2 * scale + shift[0], 1e-11 * scale);
      close(out[7]!, 2 * scale, 1e-11 * scale);
      shifted.read(start + duration / 2, out);
      close(out[0]!, 0.5 * scale + (duration / 2) * 2 * scale + 0.5 * shift[0], 1e-11 * scale);
      // Sway composes the outer and inner rotations at every sampled time.
      const sway: readonly [number, number, number] = [0.2, 0.5, -0.3];
      const swayed = prepareArc({ state, start, end, pull, twist, sway });
      for (const second of times) {
        const dt = second - start;
        swayed.read(second, out);
        const outer = AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: dt * sway[0], y: dt * sway[1], z: dt * sway[2] });
        const inner = AutoMovieGeometryQuaternion.fromAxisAngleVector({
          x: dt * (0.4 - sway[0] + 0.5 * dt * 0.2),
          y: dt * (-0.3 - sway[1] + 0.5 * dt * -0.4),
          z: dt * (0.2 - sway[2] + 0.5 * dt * 0.3),
        });
        const combined = AutoMovieGeometryQuaternion.multiply(outer, AutoMovieGeometryQuaternion.multiply(inner, q0));
        const attitude = AutoMovieGeometryQuaternion.normalize({ x: out[3]!, y: out[4]!, z: out[5]!, w: out[6]! });
        close(attitude.x, combined.x, 1e-11);
        close(attitude.y, combined.y, 1e-11);
        close(attitude.z, combined.z, 1e-11);
        close(attitude.w, combined.w, 1e-11);
      }
      // Explicit whole turns stay on the physical rotation on both sides of the endpoint seam.
      for (const turns of [1, -1, 2, -2]) {
        const omega = (2 * Math.PI * turns) / duration;
        const spun = prepareArc({
          state: Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, omega),
          start, end, pull: [0, 0, 0], twist: [0, 0, 0],
        });
        for (const [second, side] of [[start, "right"], [start + duration / 2, "right"], [end, "left"]] as const) {
          spun.read(second, out, side);
          const angle = omega * (second - start);
          const expected = AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: 0, y: 0, z: angle });
          const attitude = AutoMovieGeometryQuaternion.normalize({ x: out[3]!, y: out[4]!, z: out[5]!, w: out[6]! });
          close(attitude.x, expected.x, 1e-12);
          close(attitude.y, expected.y, 1e-12);
          close(attitude.z, expected.z, 1e-12);
          close(attitude.w, expected.w, 1e-12);
        }
      }
    }
  });

  test("a quadratic law keeps one piece while a changed force adds an explicit seam", (): void => {
    const body: IFlightBody = {
      firm: true, stands: () => true, cubicCentre: true,
      read: () => {},
    };
    const state = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0);
    const first = prepareArc({ state, start: 0, end: 1, pull: [0, -10, 0], twist: [0, 0, 0] });
    const single = writeFlightPieces(body, [first], 1e-3, 1e-3);
    assert.equal(single.place.times.length, 2);
    assert.equal(single.attitude.times.length, 2);
    const second = prepareArc({
      state: Float64Array.of(1, -5, 0, 0, 0, 0, 1, 1, -10, 0, 0, 0, 0),
      start: 1, end: 2, pull: [0, -20, 0], twist: [0, 0, 0],
    });
    const changed = writeFlightPieces(body, [first, second], 1e-3, 1e-3);
    assert.ok(changed.place.times.length - 1 >= 2);
    assert.ok(changed.place.times.includes(1));
  });
});
