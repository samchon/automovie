import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { STATE } from "../free-flight/STATE";
import { prepareArc } from "./prepareArc";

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
});
