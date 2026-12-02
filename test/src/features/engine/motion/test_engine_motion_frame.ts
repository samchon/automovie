import {
  AutoMovieEngineMotionFrame,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * `AutoMovieEngineMotionFrame` evaluates entity frame targets at film seconds
 * with their velocity, angular velocity and acceleration, as pure functions.
 *
 * Scenarios:
 *
 * 1. A `world` target is its own transform, with every derivative zero.
 * 2. A root on a circle of radius `R` at rate `ω`, turning about `−Y` with its
 *    heading, and with no analytic rate: the central differences give the
 *    tangential speed `Rω`, the centripetal acceleration `Rω²` toward the
 *    centre and the angular velocity `−ω ŷ`, within the central
 *    differences' error bounds at the plan step.
 * 3. An offset in `of` axes rides the turning root: its position is the root's
 *    plus the rotated offset, and its velocity adds `ω × r` (closed form, here
 *    `(R + d) ω` tangentially for an offset `d` along the radius).
 * 4. An offset in `world` axes of a root whose reader answers `rate` keeps the
 *    reader's derivatives exactly and translates the frame along world axes
 *    only. A link and a site read through their own reader members, and a
 *    target without `entity` names the scope's actor.
 * 5. Reads are order-independent: a shuffled, repeated read sequence returns the
 *    same samples as a sequential one.
 */
export function test_engine_motion_frame(): void {
  // 1. A fixed world frame.
  const fixed: IAutoMovieRigidTransform = {
    position: { x: 1, y: 2, z: 3 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      30,
    ),
  };
  const world = { type: "world", transform: fixed } as const;
  const sampledScope = scope(null);
  const still = AutoMovieEngineMotionFrame.prepareSample(
    sampledScope,
    world,
  )(world)(4);
  TestValidator.predicate(
    "world frame is still",
    vclose(still.transform.position, fixed.position) &&
      vclose(still.velocity, ZERO) &&
      vclose(still.angularVelocity, ZERO) &&
      vclose(still.acceleration, ZERO),
  );

  // 2. Central differences on a circling, turning root.
  const h: number = AutoMovieEngineMotionFrame.STEP;
  const bound: number = R * OMEGA ** 3 * h * h;
  const root = { type: "root", entity: "cart" } as const;
  const readRoot = AutoMovieEngineMotionFrame.prepareSample(
    sampledScope,
    root,
  )(root);
  for (const t of [0, 0.4, 1.7]) {
    const s = readRoot(t);
    const theta: number = OMEGA * t;
    TestValidator.predicate(
      `circle velocity at ${t}`,
      vclose(
        s.velocity,
        {
          x: -R * OMEGA * Math.sin(theta),
          y: 0,
          z: R * OMEGA * Math.cos(theta),
        },
        bound,
      ),
    );
    TestValidator.predicate(
      `circle acceleration at ${t}`,
      vclose(
        s.acceleration,
        {
          x: -R * OMEGA ** 2 * Math.cos(theta),
          y: 0,
          z: -R * OMEGA ** 2 * Math.sin(theta),
        },
        bound * OMEGA,
      ),
    );
    TestValidator.predicate(
      `circle turn rate at ${t}`,
      vclose(s.angularVelocity, { x: 0, y: -OMEGA, z: 0 }, bound),
    );
  }

  // 3. An offset in the root's axes, along its radius.
  const d: number = 0.5;
  const local: IAutoMovieMotionFrameTarget.IEntity = {
    type: "offset",
    of: { type: "root", entity: "cart" },
    transform: { position: { x: d, y: 0, z: 0 }, rotation: IDENTITY },
  };
  const time: number = 0.9;
  const readLocal = AutoMovieEngineMotionFrame.prepareSample(
    sampledScope,
    local,
  )(local);
  const s3 = readLocal(time);
  const theta3: number = OMEGA * time;
  TestValidator.predicate(
    "of-axes offset position",
    vclose(s3.transform.position, {
      x: (R + d) * Math.cos(theta3),
      y: 0,
      z: (R + d) * Math.sin(theta3),
    }),
  );
  TestValidator.predicate(
    "of-axes offset velocity adds omega cross r",
    vclose(
      s3.velocity,
      {
        x: -(R + d) * OMEGA * Math.sin(theta3),
        y: 0,
        z: (R + d) * OMEGA * Math.cos(theta3),
      },
      (R + d) * OMEGA ** 3 * h * h,
    ),
  );

  // 4. An analytic root, offset in world axes; links, sites and the actor.
  const exact: IAutoMovieMotionEntityReader.IScope = scope(true);
  const worldOffset = {
    type: "offset",
    of: { type: "root" },
    axes: "world",
    transform: { position: { x: 0, y: 1, z: 0 }, rotation: IDENTITY },
  } as const;
  const s4 = AutoMovieEngineMotionFrame.prepareSample(
    exact,
    worldOffset,
  )(worldOffset)(time);
  const base: IAutoMovieMotionFrameSample = circle(time);
  TestValidator.predicate(
    "world-axes offset keeps the analytic rate",
    vclose(s4.velocity, base.velocity, 0) &&
      vclose(s4.acceleration, base.acceleration, 0) &&
      vclose(s4.angularVelocity, base.angularVelocity, 0) &&
      vclose(s4.transform.position, {
        x: base.transform.position.x,
        y: 1,
        z: base.transform.position.z,
      }) &&
      qclose(s4.transform.rotation, base.transform.rotation),
  );
  const axle = { type: "link", link: "axle" } as const;
  const handle = { type: "site", entity: "cart", site: "handle" } as const;
  const segment = { type: "segment", link: "axle", share: 0.5 } as const;
  const link = AutoMovieEngineMotionFrame.prepareTransform(exact, axle)(axle)(
    time,
  );
  const site = AutoMovieEngineMotionFrame.prepareTransform(
    exact,
    handle,
  )(handle)(time);
  const along = AutoMovieEngineMotionFrame.prepareTransform(
    exact,
    segment,
  )(segment)(time);
  TestValidator.predicate(
    "a segment reads through the reader",
    nclose(along.position.y, LINK_HEIGHT * 0.5),
  );
  TestValidator.predicate(
    "link and site read through the reader",
    nclose(link.position.y, LINK_HEIGHT) &&
      nclose(site.position.y, SITE_HEIGHT),
  );

  // 5. Order independence.
  const times: number[] = [0.1, 0.2, 0.3, 0.4, 0.5];
  const sequential = times.map((t) => readLocal(t));
  for (const index of [3, 0, 4, 4, 1, 2, 0]) {
    const again = readLocal(times[index]!);
    TestValidator.predicate(
      `order-independent read ${index}`,
      vclose(
        again.transform.position,
        sequential[index]!.transform.position,
        1e-12,
      ) &&
        qclose(
          again.transform.rotation,
          sequential[index]!.transform.rotation,
        ) &&
        vclose(again.velocity, sequential[index]!.velocity, 1e-12) &&
        vclose(
          again.angularVelocity,
          sequential[index]!.angularVelocity,
          1e-12,
        ) &&
        vclose(again.acceleration, sequential[index]!.acceleration, 1e-12),
    );
  }
}

const R: number = 3;
const OMEGA: number = 0.8;
const LINK_HEIGHT: number = 0.35;
const SITE_HEIGHT: number = 1.1;
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieRigidTransform["rotation"] = {
  x: 0,
  y: 0,
  z: 0,
  w: 1,
};

/*
 * The root circles the origin in the XZ plane from +X toward +Z and turns with
 * its heading: a turn of -θ about +Y carries +X onto (cos θ, 0, sin θ), so its
 * angular velocity is -ω ŷ.
 */
function circle(t: number): IAutoMovieMotionFrameSample {
  const theta: number = OMEGA * t;
  return {
    transform: {
      position: { x: R * Math.cos(theta), y: 0, z: R * Math.sin(theta) },
      rotation: { x: 0, y: -Math.sin(theta / 2), z: 0, w: Math.cos(theta / 2) },
    },
    velocity: {
      x: -R * OMEGA * Math.sin(theta),
      y: 0,
      z: R * OMEGA * Math.cos(theta),
    },
    angularVelocity: { x: 0, y: -OMEGA, z: 0 },
    acceleration: {
      x: -R * OMEGA ** 2 * Math.cos(theta),
      y: 0,
      z: -R * OMEGA ** 2 * Math.sin(theta),
    },
  };
}

/*
 * One entity, `cart`, the actor: its root circles; its link and site sit at
 * fixed heights above the root. `analytic` makes its reader answer `rate`
 * for the root.
 */
function scope(analytic: true | null): IAutoMovieMotionEntityReader.IScope {
  const reader: IAutoMovieMotionEntityReader = {
    entity: "cart",
    root: (t: number): IAutoMovieRigidTransform => circle(t).transform,
    link:
      (_link: string) =>
      (t: number): IAutoMovieRigidTransform =>
        raised(circle(t).transform, LINK_HEIGHT),
    site:
      (_site: string) =>
      (t: number): IAutoMovieRigidTransform =>
        raised(circle(t).transform, SITE_HEIGHT),
    segment:
      (_link: string, share: number, _face: unknown) =>
      (t: number): IAutoMovieRigidTransform =>
        raised(circle(t).transform, LINK_HEIGHT * share),
    rate:
      (target: IAutoMovieMotionEntityReader.ITarget) =>
      (t: number): IAutoMovieMotionFrameSample | null =>
        analytic !== null && target.type === "root" ? circle(t) : null,
    cycle: () => undefined,
    instant: (): undefined => undefined,
    claims: () => [],
    restsThrough: () => false,
  };
  return {
    actor: "cart",
    reader: (entity: string): IAutoMovieMotionEntityReader => {
      if (entity !== "cart") throw new Error(`no entity ${entity}`);
      return reader;
    },
  };
}

function raised(
  frame: IAutoMovieRigidTransform,
  height: number,
): IAutoMovieRigidTransform {
  return {
    position: { ...frame.position, y: frame.position.y + height },
    rotation: frame.rotation,
  };
}
