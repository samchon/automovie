import { nclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsApparatusOperations as Apparatus } from "../../operations/AutoMoviePhysicsApparatusOperations";

const g: number = Gravity.STANDARD;

/** Composite Simpson rule for a smooth integrand on [0, 1]. */
function integrate(f: (x: number) => number): number {
  const n: number = 2000;
  let sum: number = f(0) + f(1);
  for (let i: number = 1; i < n; ++i) sum += (i % 2 ? 4 : 2) * f(i / n);
  return sum / (3 * n);
}

/** The central derivative of a sampled value. */
function slope(f: (t: number) => number, t: number): number {
  const h: number = 1e-5;
  return (f(t + h) - f(t - h)) / (2 * h);
}

/** Legendre's quarter period in seconds for a swing from rest. */
function quarter(length: number, amplitude: number): number {
  const m: number = Math.sin(amplitude / 2) ** 2;
  return Math.sqrt(length / g) * integrate((x) => (Math.PI / 2) / Math.sqrt(1 - m * Math.sin((x * Math.PI) / 2) ** 2));
}

test("a body that hangs still swings with the elliptic period of its angle", () => {
  const length: number = 1.1;
  for (const degrees of [10, 60, 150]) {
    const amplitude: number = (degrees * Math.PI) / 180;
    const swing = Apparatus.preparePendulum({ length, angle: amplitude, rate: 0 })!;
    const expected: number = quarter(length, amplitude);
    assert.ok(nclose(swing.period, 4 * expected, 1e-7));
    assert.ok(nclose(swing.amplitude!, amplitude, 1e-12));
    assert.ok(nclose(swing.bottom(1), expected, 1e-7) && nclose(swing.bottom(3), 5 * expected, 1e-7));
    assert.ok(nclose(swing.at(0).angle, amplitude, 1e-12));
    assert.ok(nclose(swing.at(2 * expected).angle, -amplitude, 1e-7));
    assert.ok(nclose(swing.at(swing.bottom(1)).angle, 0, 1e-12) && swing.at(swing.bottom(1)).rate < 0);
  }
});

test("a swing entered in motion keeps its state, its energy and the pendulum equation", () => {
  const length: number = 0.9;
  const energy = ({ angle, rate }: { angle: number; rate: number }): number =>
    (rate * rate) / 2 - (g / length) * Math.cos(angle);
  for (const [angle, rate] of [[0.7, 1.3], [0.7, -1.3], [-2, 2.5], [0, 3], [0.4, 9], [-0.4, -9]] as const) {
    const swing = Apparatus.preparePendulum({ length, angle, rate })!;
    const entered = swing.at(0);
    assert.ok(nclose(entered.angle, angle, 1e-12) && nclose(entered.rate, rate, 1e-12));
    for (const second of [0.13, 0.9, 2.4]) {
      const state = swing.at(second);
      assert.ok(nclose(energy(state), energy({ angle, rate }), 1e-9));
      assert.ok(nclose(slope((t) => swing.at(t).angle, second), state.rate, 1e-6));
      assert.ok(nclose(slope((t) => swing.at(t).rate, second), -(g / length) * Math.sin(state.angle), 1e-6));
    }
    // The first bottom is ahead of the entry, and its angle is a whole turn.
    const bottom: number = swing.bottom(1);
    assert.ok(bottom > 0 && bottom <= swing.period);
    assert.ok(nclose(Math.sin(swing.at(bottom).angle / 2), 0, 1e-9));
  }
});

test("a body with energy past the top turns on in its own sense", () => {
  const length: number = 1;
  const over = Apparatus.preparePendulum({ length, angle: 0, rate: -2.001 * Math.sqrt(g / length) })!;
  assert.equal(over.amplitude, null);
  assert.ok(nclose(over.at(over.period).angle, -2 * Math.PI, 1e-9));
  assert.ok(nclose(over.bottom(1), over.period, 1e-9));
  const under = Apparatus.preparePendulum({ length, angle: 0, rate: -1.999 * Math.sqrt(g / length) })!;
  assert.ok(under.amplitude! > 3 && under.amplitude! < Math.PI);
  assert.equal(Apparatus.preparePendulum({ length, angle: Math.PI, rate: 0 }), null);
});

test("a linear bed returns the closed form of a spring under weight", () => {
  const load = { mass: 60, linear: 6000, cubic: 0 };
  const speed: number = 4;
  const frequency: number = Math.sqrt(load.linear / load.mass);
  const rest: number = (load.mass * g) / load.linear;
  const swing: number = Math.hypot(rest, speed / frequency);
  const contact = Apparatus.prepareBedContact(load, speed);
  assert.ok(nclose(Apparatus.restBedDepth(load), rest, 1e-15));
  assert.ok(nclose(contact.depth, rest + swing, 1e-12));
  assert.ok(nclose(contact.duration, Math.acos(-rest / swing) / frequency, 1e-12));
  for (const second of [-0.1, 0, 0.07])
    assert.ok(nclose(contact.at(second).depth, rest + swing * Math.cos(frequency * second), 1e-12));
});

test("a stiffening bed conserves energy and obeys its force through the contact", () => {
  const load = { mass: 70, linear: 5000, cubic: 9000 };
  const pull = (x: number): number => g - (x * (load.linear + load.cubic * x * x)) / load.mass;
  const work = (x: number): number =>
    2 * g * x - (load.linear * x * x + (load.cubic * (x * x) ** 2) / 2) / load.mass;
  assert.ok(nclose(pull(Apparatus.restBedDepth(load)), 0, 1e-12));
  for (const speed of [0, 0.5, 4.4, 7]) {
    const contact = Apparatus.prepareBedContact(load, speed);
    const { depth, duration } = contact;
    assert.ok(nclose(speed * speed + work(depth), 0, 1e-10));
    const touch = contact.at(-duration), leave = contact.at(duration);
    assert.ok(nclose(touch.depth, 0, 1e-9) && nclose(touch.speed, speed, 1e-7));
    assert.ok(nclose(leave.depth, 0, 1e-9) && nclose(leave.speed, -speed, 1e-7));
    for (const share of [-0.8, -0.3, 0.1, 0.6]) {
      const second: number = share * duration;
      const state = contact.at(second);
      assert.ok(nclose(state.speed ** 2, speed * speed + work(state.depth), 1e-9));
      assert.ok(nclose(slope((t) => contact.at(t).depth, second), state.speed, 1e-6));
      assert.ok(nclose(slope((t) => contact.at(t).speed, second), pull(state.depth), 1e-5));
    }
    // An independent quadrature of dx / v(x), with x = depth (1 - u^2). At
    // zero entry speed the integrand is singular at the bed as well.
    if (speed > 0) assert.ok(nclose(duration, integrate((u) => {
      const x: number = depth * (1 - u * u);
      const rate: number = -2 * g + (load.linear * (x + depth) +
        (load.cubic * (x + depth) * (x * x + depth * depth)) / 2) / load.mass;
      return 2 * Math.sqrt(depth / rate);
    }), 1e-6));
  }
});

test("a stiffer bed throws the body back sooner and from less depth", () => {
  const contacts = [4000, 6000, 9000].map((linear) =>
    Apparatus.prepareBedContact({ mass: 70, linear, cubic: 5000 }, 5));
  for (let i: number = 1; i < contacts.length; ++i)
    assert.ok(contacts[i]!.duration < contacts[i - 1]!.duration && contacts[i]!.depth < contacts[i - 1]!.depth);
});
