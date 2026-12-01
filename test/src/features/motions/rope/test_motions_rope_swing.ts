import {
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanRopeSwing,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanFrame } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";
import { HumanRope } from "../../../../../packages/motions/src/lexicon/internal/HumanRope";

/**
 * A pendulum release onto a lowered platform keeps its physical event clock.
 *
 * Scenarios:
 *
 * 1. A landing at the pendulum's bottom-point tangent arrives on the vertical 0.32
 *    m drop, with the hands releasing at the analytical half-arc midpoint and
 *    the feet bearing only after touchdown.
 * 2. A different seed keeps those event times; the final pose stands on the staged
 *    platform.
 */
export async function test_motions_rope_swing(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: IAutoMovieMotionHumanRopeSwing = {
    kind: "swing",
    rope: "rope",
    line: "line",
    landing: "landing",
    surface: "top",
  };
  const at: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const anchor: IAutoMovieVector3 = { ...at, y: 3.8, z: 0.9 };
  const entered: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRopeSwing> =
    motionActionContext(body, params, { at });
  const hips: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(entered, {
    target: { type: "link", link: "hips" },
    seconds: 0,
  }).position;
  const g: number = AutoMovieEngineGravity.STANDARD;
  const radius: number = Math.hypot(anchor.z - hips.z, anchor.y - hips.y);
  const amplitude: number = Math.atan2(anchor.z - hips.z, anchor.y - hips.y);
  const release: number = (Math.PI / 2) * Math.sqrt(radius / g);
  const drop: number = 0.32;
  const flight: number = Math.sqrt((2 * drop) / g);
  const floor: number = anchor.y - radius - drop - body.measure.hipHeight;
  const landing: IAutoMovieVector3 = {
    x: 0,
    y: floor,
    z: anchor.z + amplitude * Math.sqrt(g * radius) * flight,
  };
  const rotation = AutoMovieEngineQuaternion.identity();
  const scale: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
  const props: IAutoMovieMotionHumanProp[] = [
    {
      subject: params.rope,
      fixed: true,
      frame: { position: at, rotation },
      points: {},
      affordances: [
        {
          id: params.line,
          kind: "bar",
          extent: null,
          length: anchor.y,
          frame: {
            translation: { ...anchor, y: anchor.y / 2 },
            rotation: AutoMovieEngineQuaternion.fromAxisAngle(
              { x: 0, y: 0, z: 1 },
              90,
            ),
            scale,
          },
        },
      ],
    },
    {
      subject: params.landing,
      fixed: true,
      frame: { position: landing, rotation },
      points: {},
      affordances: [
        {
          id: params.surface,
          kind: "surface",
          extent: null,
          frame: { translation: at, rotation, scale },
        },
      ],
    },
  ];
  function swing(seed: string): IAutoMovieMotionHumanActionPlan {
    return HumanRope.rope.plan(
      motionActionContext(body, params, { at, props, seed }),
    );
  }
  const first: IAutoMovieMotionHumanActionPlan = swing("first");
  const second: IAutoMovieMotionHumanActionPlan = swing("second");
  function when(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
    return (
      (plan.events.find((event) => event.name === name)?.share ?? NaN) *
      plan.duration
    );
  }
  TestValidator.predicate(
    "release and touchdown keep the pendulum and flight clock for both seeds",
    [first, second].every(
      (plan: IAutoMovieMotionHumanActionPlan): boolean =>
        plan.events.length === 2 &&
        nclose(when(plan, "release"), release, 1e-9) &&
        nclose(when(plan, "touchdown"), release + flight, 1e-9),
    ),
  );
  TestValidator.predicate(
    "the hands leave at release and the feet bear only at touchdown",
    first.contacts.filter(
      (contact) =>
        contact.kind === "grip" &&
        nclose(contact.to * first.duration, release, 1e-9),
    ).length === 2 &&
      first.contacts.filter(
        (contact) =>
          contact.kind === "bear" &&
          nclose(contact.from * first.duration, release + flight, 1e-9),
      ).length === 2,
  );
  TestValidator.predicate(
    "the action finishes at the centre of the platform",
    vclose(
      first.posture(first.duration).root,
      motionActionContext(body, params, { at: landing }).entry.posture.root,
      1e-9,
    ),
  );
}
