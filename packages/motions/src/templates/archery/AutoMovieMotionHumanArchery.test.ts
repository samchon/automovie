import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import {
  AutoMovieArchetypeBow,
  AutoMovieArchetypeStageQuiver,
  AutoMovieArchetypeStageShaftToken,
} from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionTarget,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanObject,
} from "../../index";
import { AutoMovieMotionHumanArchery } from "./AutoMovieMotionHumanArchery";
import { prepareReadPreparedScalar } from "../../internal/prepared-track-sampling/prepareReadPreparedScalar";
import { humanFixtureBody } from "../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../internal/test/motions/motionActionContext";
import { readMotionFinding } from "../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../internal/test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../../internal/test/requireArchetypeFixture";

const SECONDS: number = 1e-6;
const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** Read an event's action second, or -1 if absent. */
function eventTime(plan: IAutoMovieMotionHumanPrepared, name: string): number {
  return plan.events.find((event) => event.name === name)?.time ?? -1;
}

/** Build a horse bow prop and a war arrow prop for archery plan tests. */
function archeryProps(): {
  bow: IAutoMovieMotionHumanProp;
  arrow: IAutoMovieMotionHumanProp;
  quiver: IAutoMovieMotionHumanProp;
} {
  const bowModel = requireArchetypeFixture(
    AutoMovieArchetypeBow.create({ kind: "horseBow", model: "warrior" }),
  );
  const arrowModel = requireArchetypeFixture(
    AutoMovieArchetypeStageShaftToken.create({
      id: "arrow",
      kind: "arrow",
      model: "westminster",
      length: 0.78,
    }),
  );
  const quiverModel = requireArchetypeFixture(
    AutoMovieArchetypeStageQuiver.create({ id: "quiver" }),
  );
  return {
    bow: AutoMovieMotionHumanObject.prop("bow", bowModel, {
      at: { x: 0.25, y: 1.0, z: 0.3 },
      yaw: 0,
      fixed: false,
    }),
    arrow: AutoMovieMotionHumanObject.prop("arrow", arrowModel, {
      at: { x: -0.24, y: 0.92, z: 0.12 },
      yaw: 0,
      fixed: false,
    }),
    quiver: AutoMovieMotionHumanObject.prop("quiver", quiverModel, {
      at: { x: -0.24, y: 0.55, z: 0.12 },
      yaw: 0,
      fixed: false,
    }),
  };
}

/** Create an archer context standing with bow held in left hand. */
function archerContext<P extends object>(
  body: IAutoMovieMotionHumanBody,
  params: P,
  options: motionActionContext.IOptions = {},
): IAutoMovieMotionHumanActionContext<P> {
  const { bow, arrow, quiver } = archeryProps();
  return motionActionContext(body, params, {
    props: [bow, arrow, quiver],
    holds: { left: "bow" },
    ...options,
  });
}

describe("AutoMovieMotionHumanArchery", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("quiverDraw reaches the arrow nockGrip, takes custody, and refuses negative lift", (): void => {
    const context = archerContext(body, {
      arrow: "arrow",
      quiver: "quiver",
      bow: "bow",
      lift: 0.12,
    });
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanArchery.quiverDraw(context),
    );
    assert.equal(plan.decisive, "gripClosed");
    assert.equal(plan.overlay, true);
    assert.ok(eventTime(plan, "gripClosed") > 0);
    assert.ok(eventTime(plan, "liftOff") > eventTime(plan, "gripClosed"));
    assert.ok(plan.end > eventTime(plan, "liftOff"));
    assert.ok(
      plan.holds.some((hold) => hold.side === "right" && hold.prop === "arrow"),
      "drawing hand keeps arrow custody after quiverDraw",
    );
    assert.ok(
      plan.holds.some((hold) => hold.side === "left" && hold.prop === "bow"),
      "bow hand retains bow custody",
    );

    const refused = readMotionFinding(
      AutoMovieMotionHumanArchery.quiverDraw(
        archerContext(body, { arrow: "arrow", lift: -0.05 }),
      ),
    );
    assert.deepEqual([refused?.kind, refused?.axis], ["parameter", "lift"]);
  });

  test("nock seats the held arrow onto bow.nock and transfers custody to a mount", (): void => {
    const { bow, arrow } = archeryProps();
    const bowReady: IAutoMovieMotionHumanProp = {
      ...bow,
      frame: {
        position: { x: 0.08, y: 0.58, z: 0.36 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const arrowReady: IAutoMovieMotionHumanProp = {
      ...arrow,
      frame: {
        position: { x: -0.18, y: 1.05, z: 0.25 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const context = motionActionContext(
      body,
      { bow: "bow", arrow: "arrow", duration: 0.4, hold: 0.15 },
      {
        props: [bowReady, arrowReady],
        holds: { left: "bow", right: "arrow" },
      },
    );
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanArchery.nock(context),
    );
    assert.equal(plan.decisive, "nocked");
    assert.equal(plan.overlay, true);
    assert.ok(nclose(eventTime(plan, "nocked"), 0.4, SECONDS));
    assert.ok(nclose(eventTime(plan, "release"), 0.55, SECONDS));
    assert.ok(
      plan.mounts.some(
        (mount) =>
          mount.prop === "arrow" &&
          mount.onto === "bow" &&
          mount.point === "nock",
      ),
      "arrow mounts onto bow.nock socket",
    );

    const badDuration = readMotionFinding(
      AutoMovieMotionHumanArchery.nock(
        motionActionContext(
          body,
          { bow: "bow", arrow: "arrow", duration: 0 },
          { props: [bowReady, arrow], holds: { left: "bow", right: "arrow" } },
        ),
      ),
    );
    assert.deepEqual([badDuration?.kind, badDuration?.axis], ["parameter", "duration"]);

    const badHold = readMotionFinding(
      AutoMovieMotionHumanArchery.nock(
        motionActionContext(
          body,
          { bow: "bow", arrow: "arrow", hold: -0.1 },
          { props: [bowReady, arrow], holds: { left: "bow", right: "arrow" } },
        ),
      ),
    );
    assert.deepEqual([badHold?.kind, badHold?.axis], ["parameter", "hold"]);
  });

  test("drawBow aims forward, broadside, and rearward (Parthian) and drives bow.string", (): void => {
    const targets: readonly [string, IAutoMovieMotionTarget][] = [
      ["forward", { kind: "point", at: { x: 0, y: 1.5, z: 20 }, frame: "world" }],
      ["broadside", { kind: "point", at: { x: 20, y: 1.5, z: 0 }, frame: "world" }],
      ["rearward-parthian", { kind: "point", at: { x: 14, y: 1.5, z: -14 }, frame: "world" }],
    ];
    for (const [label, target] of targets) {
      const context = archerContext(body, {
        bow: "bow",
        target,
        draw: 0.9,
        hold: 0.4,
      });
      const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
        AutoMovieMotionHumanArchery.drawBow(context),
      );
      assert.equal(plan.decisive, "drawn", label);
      assert.equal(plan.overlay, true, label);
      assert.ok(nclose(eventTime(plan, "draw"), 0.45, SECONDS), label);
      assert.ok(nclose(eventTime(plan, "drawn"), 1.35, SECONDS), label);
      assert.ok(nclose(plan.end, 1.75, SECONDS), label);
      const stringDrive = plan.drives.find(
        (drive) => drive.prop === "bow" && drive.articulation === "string",
      );
      assert.ok(stringDrive !== undefined, `${label}: drives bow.string slider`);
      const readTravel = prepareReadPreparedScalar(stringDrive.travel);
      assert.ok(nclose(readTravel(0.45), 0, 1e-6), `${label}: braced at draw start`);
      assert.ok(readTravel(1.35) > 0.1, `${label}: drawn back at full draw`);
      assert.ok(
        plan.holds.some((hold) => hold.side === "left" && hold.prop === "bow"),
        `${label}: retains bow custody`,
      );
    }

    const badDraw = readMotionFinding(
      AutoMovieMotionHumanArchery.drawBow(
        archerContext(body, { bow: "bow", draw: 0 }),
      ),
    );
    assert.deepEqual([badDraw?.kind, badDraw?.axis], ["parameter", "draw"]);

    const badTravel = readMotionFinding(
      AutoMovieMotionHumanArchery.drawBow(
        archerContext(body, { bow: "bow", drawTravel: 5.0 }),
      ),
    );
    assert.deepEqual([badTravel?.kind, badTravel?.axis], ["parameter", "drawTravel"]);
  });

  test("loose snaps bow.string back to brace, launches arrow, and works over a moving mount carrier", (): void => {
    const target: IAutoMovieMotionTarget = {
      kind: "point",
      at: { x: 0, y: 1.5, z: 25 },
      frame: "world",
    };
    const context = archerContext(body, {
      bow: "bow",
      arrow: "arrow",
      speed: 52,
      target,
      delay: 0.1,
      followThrough: 0.35,
    });
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanArchery.loose(context),
    );
    assert.equal(plan.decisive, "release");
    assert.equal(plan.overlay, true);
    assert.ok(nclose(eventTime(plan, "release"), 0.1, SECONDS));
    assert.ok(nclose(eventTime(plan, "followThrough"), 0.14, SECONDS));
    assert.ok(nclose(plan.end, 0.49, SECONDS));

    assert.equal(plan.launches.length, 1, "publishes one arrow launch");
    assert.equal(plan.launches[0]!.prop, "arrow");
    assert.ok(nclose(plan.launches[0]!.time, 0.1, SECONDS));

    const stringDrive = plan.drives.find(
      (drive) => drive.prop === "bow" && drive.articulation === "string",
    );
    assert.ok(stringDrive !== undefined);
    const readTravel = prepareReadPreparedScalar(stringDrive.travel);
    assert.ok(readTravel(0.1) > 0.1, "string is drawn at release");
    assert.ok(nclose(readTravel(0.14), 0, 1e-6), "string snaps back to brace");

    // Verify overlay execution over a moving carrier (chariot/horseback riding frame).
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
    const sampleRelease = read(0.1, [], undefined, context.entry.posture);
    const sampleEnd = read(0.49, [], undefined, context.entry.posture);
    assert.ok(sampleRelease !== undefined && sampleEnd !== undefined);

    const carrier: IAutoMovieMotionHumanActionContext.ICarrier = {
      name: "ride",
      posture: (t: number) => ({
        ...context.entry.posture,
        root: {
          x: context.entry.posture.root.x,
          y: context.entry.posture.root.y,
          z: context.entry.posture.root.z + 4.0 * t,
        },
      }),
      frame: (t: number) => ({
        transform: {
          position: { x: 0, y: 0, z: 4.0 * t },
          rotation: IDENTITY.rotation,
        },
        velocity: { x: 0, y: 0, z: 4.0 },
        angularVelocity: { x: 0, y: 0, z: 0 },
        acceleration: { x: 0, y: 0, z: 0 },
      }),
    };
    const carrierContext: IAutoMovieMotionHumanActionContext<
      AutoMovieMotionHumanArchery.ILoose
    > = {
      ...context,
      carrier,
    };
    const mountedPlan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanArchery.loose(carrierContext),
    );
    assert.equal(mountedPlan.decisive, "release");
    assert.equal(mountedPlan.launches.length, 1);

    const mountedDrawContext: IAutoMovieMotionHumanActionContext<
      AutoMovieMotionHumanArchery.IDrawBow
    > = {
      ...archerContext(body, {
        bow: "bow",
        target: { kind: "point", at: { x: 14, y: 1.5, z: -14 }, frame: "world" },
        draw: 0.9,
        hold: 0.3,
      }),
      carrier,
    };
    const mountedDraw: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanArchery.drawBow(mountedDrawContext),
    );
    assert.equal(mountedDraw.decisive, "drawn");
    assert.equal(mountedDraw.overlay, true);

    const badSpeed = readMotionFinding(
      AutoMovieMotionHumanArchery.loose(
        archerContext(body, { bow: "bow", arrow: "arrow", speed: 0 }),
      ),
    );
    assert.deepEqual([badSpeed?.kind, badSpeed?.axis], ["parameter", "speed"]);
  });
});
