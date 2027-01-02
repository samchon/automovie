import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieFrameReference, IAutoMovieStagingBody } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { grip } from "../../../internal/handling/grip";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { leaning } from "../../../internal/statement/leaning";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { TOUCHES, gripHand } from "../../../internal/test/staging/gripHand";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
import { stageWork } from "../../../internal/test/staging/stageWork";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionFrame } from "../../AutoMovieMotionFrame";
import { AutoMovieMotionGrip } from "./AutoMovieMotionGrip";

const DIGITS = ["Thumb", "Index", "Middle", "Ring", "Little"] as const;
const HAND = { body: "a", side: "right" } as const;

/** Each joint coordinate that a shape of this hand states. */
const JOINTS = grip.bends(HAND, FINGERS.gripped).map(({ coordinate }) => coordinate);

/** A rod of 0.2 m whose length runs along the `+X` of its only site. */
function barOf(radius: number): IAutoMovieStagingBody {
  const origin = { x: 0, y: 0, z: 0 };
  const [mass, half] = [0.1, 0.1];
  const across = (mass * (3 * radius * radius + 4 * half * half)) / 12;
  return {
    id: "bar",
    rig: {
      type: "rig", id: "bar", materials: [{ id: "steel", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
      links: [{
        id: "bar",
        mass: { mass, centre: origin, moments: { x: (mass * radius * radius) / 2, y: across, z: across }, products: origin },
        solids: [{ kind: "cylinder", id: "rod", material: "steel", radius, halfLength: half, transform: { position: origin, rotation: rotatedBy("z", 90) } }],
      }],
      sites: [{ id: "middle", material: "steel", on: { type: "link", id: "bar", frame: { position: origin, rotation: { x: 0, y: 0, z: 0, w: 1 } } }, surface: { type: "point" } }],
    },
  };
}

interface IGripped {
  readonly scale: number;
  readonly radius: number;
  readonly compiler: AutoMovieCompiler;
  /** Where the hand has the bar. Absent, where `grip.bar` lays it. */
  readonly axis?: IAutoMovieFrameReference;
  readonly spread?: number;
  /** A stated shape instead of a closing on the bar. */
  readonly closed?: grip.Shape;
  readonly digits?: AutoMovieMotionGrip.ICloses["digits"];
  readonly seconds?: number;
}

/** A fixed wrist with five digits that has a rod in its palm and closes on it. */
function compileBar({ scale, radius, compiler, axis, spread = TOUCHES, closed, digits = DIGITS, seconds = 1.5 }: IGripped) {
  const person = gripHand(scale, true);
  const bar = barOf(radius);
  const join = grip.bar({ ...HAND, on: onPart("bar", "middle"), radius });
  const grasp = AutoMovieMotionGrip.closes({
    ...AutoMovieMotionGrip.CUPPED, ...HAND, on: "bar", digits, opposes: true, depth: 0, spread, parts: null,
    ...(closed === undefined ? {} : { closed }),
  });
  const drawn = drawActs({
    seconds, gravity: 0, compiler, bodies: [person, bar],
    statements: [
      AutoMovieMotionContact.hold({ id: "lies", from: STAGE_START, a: join.a, b: axis ?? join.b, lead: 0, lasts: null, stance: UNSTATED }),
      AutoMovieMotionClosing.close({ ...grasp, id: "grips", from: STAGE_START, arrives: 0.4, closes: 0.6, lasts: null }),
    ],
  });
  return { person, bar, grasp, ...drawn };
}

/** A compiler session that counts what each pass of the compilation is asked to do. */
function counted() {
  const counts = new Map<string, number>();
  const compiler = new AutoMovieCompiler({
    observe(event, done) {
      if (!event.name.startsWith("stagingCompilation.")) return;
      const key = `${event.type} ${event.name}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
      done?.(() => {});
    },
  });
  return {
    compiler,
    totals: () => Object.fromEntries(counts),
    /** Poses solved, in a record or as a service. */
    poses: () => (counts.get("execute stagingCompilation.pose") ?? 0) + (counts.get("service stagingCompilation.pose") ?? 0),
  };
}

describe("A hand that closes on a bar in its palm", (): void => {
  test("keeps a solved grip only while its tolerance, its bearing link and its rod stay, and solves less for a stated shape", (): void => {
    // The little finger stays open, so that it can bear the rod while the others close.
    const base = { scale: 1, radius: 0.01, digits: ["Thumb", "Index", "Middle", "Ring"] } as const;
    const session = counted();
    const alone = <Result>(run: (own: ReturnType<typeof counted>) => Result): Result => {
      const own = counted();
      try {
        return run(own);
      } finally {
        own.compiler.close();
      }
    };
    try {
      compileBar({ ...base, compiler: session.compiler });
      const first = session.poses();
      assert.ok(first > 0);
      compileBar({ ...base, compiler: session.compiler, seconds: 1.6 });
      assert.equal(session.poses(), first, "a longer hold solves no pose again");

      const onFinger = AutoMovieMotionFrame.facing(AutoMovieMotionFrame.beside(onPart("a", "rightLittleProximal"), { y: 0.02, z: -0.02 }, leaning({ yaw: 20 })));
      for (const [name, change, solves] of [
        ["tolerance", { spread: 10 * TOUCHES }, true],
        ["bearing link", { axis: onFinger }, false],
        ["rod", { radius: 0.015 }, true],
      ] as const) {
        const before = session.poses();
        const kept = compileBar({ ...base, ...change, compiler: session.compiler });
        if (solves) assert.ok(session.poses() > before, `another ${name} kept every solve`);
        // Whatever was kept, the session has to give what a session that keeps nothing gives.
        const fresh = alone(({ compiler }) => compileBar({ ...base, ...change, compiler }));
        for (const { of, axis } of JOINTS)
          assertNear(kept.played.value("a", of, 1.5, axis!), fresh.played.value("a", of, 1.5, axis!), `${name} ${of} ${axis}`, 0.5);
        const [held, solved] = [kept, fresh].map(({ played }) => played.frame("bar", "bar", 1.5).position);
        assertNear(AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(held!, solved!)), 0, `${name} rod`, 0.001);
      }

      // A stated shape assigns its angles and prepares no contact target. The closing is its control.
      const stated = alone((own) => {
        compileBar({ ...base, closed: "gripped", compiler: own.compiler });
        return own.poses();
      });
      assert.ok(stated < first, `${stated} poses for a stated shape, ${first} for a closing`);
      stageWork.current()?.mark("measured", { closing: first, stated, work: session.totals() });
    } finally {
      session.compiler.close();
    }
  });
});
