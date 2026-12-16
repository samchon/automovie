import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPropLaunch,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanFrame,
} from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanThrowing } from "../../templates/activity/sport/AutoMovieMotionHumanThrowing";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../test/requireArchetypeFixture";
import { THROW_CUTS } from "./THROW_CUTS";
import { throwingThrowObject } from "./throwingThrowObject";

describe("throwingThrowObject", (): void => {
  const velocity: IAutoMovieVector3 = { x: 0, y: 3, z: 12 };

  async function delivery(
    ball: boolean,
    follow?: number,
  ): Promise<IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanThrowing.IThrow>> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const model: NonNullable<
      Extract<ReturnType<typeof AutoMovieArchetypeSphericalBall.create>, { success: true }>["value"]
    > = requireArchetypeFixture(AutoMovieArchetypeSphericalBall.create({ id: "ball", kind: "tennis" }));
    const prop: IAutoMovieMotionHumanProp = {
      subject: "ball",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      points: {},
      shapes: model.shapes(),
      body: model.body,
    };
    const options: motionActionContext.IOptions = {
      holds: { right: "ball" },
      carried: { right: { position: { x: 0, y: 0, z: 0.04 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      props: [prop],
    };
    const entry: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, options);
    const sphere: IAutoMoviePhysicalShapeSphere | undefined = AutoMovieMotionHumanCustody.rigidSphere(prop);
    assert.ok(sphere !== undefined);
    // The overarm row's wrist landmark places a release the arm can reach.
    const released: IAutoMovieMotionHumanCustody.IWristReleaseFrame = requireMotionValue(
      AutoMovieMotionHumanCustody.wristRelease(entry, {
        prop: "ball",
        side: "right",
        landmark: { x: 0.41, y: 0.25, z: 0.44 },
        point: sphere.transform.position,
      }),
    );
    const params: AutoMovieMotionHumanThrowing.IThrow = {
      side: "right",
      ...(ball ? { ball: "ball" } : {}),
      release: released.release,
      velocity,
      deliver: 0.65,
      recover: 0.55,
      follow: follow ?? AutoMovieMotionHumanFrame.distance(entry, "arm", 0.12),
    };
    return motionActionContext(body, params, ball ? options : { props: [prop] });
  }

  test("launches a held ball from the struck arm at release and throws an empty hand without one", async (): Promise<void> => {
    const held: IAutoMovieMotionHumanPrepared = requireMotionValue(throwingThrowObject(await delivery(true)));
    const release: number | undefined = held.events.find(
      ({ name }: IAutoMovieMotionEvent): boolean => name === "release",
    )?.time;
    assert.ok(release !== undefined);
    assert.equal(held.decisive, "release");
    assert.equal(held.interrupts, THROW_CUTS);
    assert.deepEqual(
      held.launches.map(({ prop, time }: IAutoMovieMotionPropLaunch): [string, number] => [prop, time]),
      [["ball", release]],
    );
    assert.ok(AutoMovieCoreVector3.distance(held.launches[0]!.velocity, velocity) <= 1e-9);

    const empty: IAutoMovieMotionHumanPrepared = requireMotionValue(throwingThrowObject(await delivery(false)));
    assert.equal(empty.decisive, "release");
    assert.equal(empty.interrupts, THROW_CUTS);
    assert.deepEqual(empty.launches, []);
  });

  test("a refused arm suppresses the launch and keeps the entered stance", async (): Promise<void> => {
    // At the contact speed |v| a landed strike with impact 1 follows through
    // for 1.875 follow / |v| s: 10 m of follow-through outlasts the 0.55 s
    // recovery at about 12.4 m/s.
    const refused: ReturnType<typeof throwingThrowObject> = throwingThrowObject(await delivery(true, 10));
    assert.ok(!refused.success && refused.value !== null);
    assert.deepEqual(
      refused.errors.map(({ kind, axis }: IAutoMovieMotionError): [string, string] => [kind, axis]),
      [["parameter", "follow"]],
    );
    assert.deepEqual(refused.value.launches, []);
    assert.equal(refused.value.decisive, undefined);
    assert.deepEqual(refused.value.interrupts, {});
  });
});
