import { AutoMovieCoreBoneIndex, AutoMovieCoreFilmTolerance, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGesture,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieMotionHumanGesture, AutoMovieMotionHumanPerformance } from "../../../../index";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

/** The bodies every played case runs on, by their fixture names. */
const BODIES = ["m-average", "f-small"] as const;

describe("AutoMovieMotionHumanGesture.prepareStroke", () => {
  let body: IAutoMovieMotionHumanBody;
  beforeAll(async (): Promise<void> => {
    body = await humanFixtureBody("m-average");
  });

  test("prepareStroke waves the stated hand through its four phases in order and brings it back, for any body", (): void => {
    keeps({}, BODIES.flatMap((name) => SIDES.map((hand): playHumanOperand.IProps => played(`gesture-wave-${name}-${hand}`, name, { kind: "wave", hand }, [
      {
        type: "travel",
        point: { type: "joint", bone: `${hand}Hand` },
        from: { type: "film", bound: "start" },
        to: "strokeStart",
        measure: "distance",
        minimum: AutoMovieCoreFilmTolerance.SITE,
      },
      {
        type: "travel",
        point: { type: "joint", bone: `${hand}Hand` },
        from: { type: "film", bound: "start" },
        to: { type: "film", bound: "end" },
        measure: "distance",
        maximum: AutoMovieCoreFilmTolerance.SITE,
      },
    ]))));
  });

  test("prepareStroke repeats the wave for a stated count, so more beats last longer", (): void => {
    const end = (count: number): number | string => {
      const film = AutoMovieMotionHumanPerformance.prepare({
        seed: `gesture-wave-count-${count}`,
        performers: [{ subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" } }],
        composition: playHumanOperand.compose({
          phases: AutoMovieMotionHumanGesture.prepareStroke({ kind: "wave", count }).clock,
          declare: () => AutoMovieMotionHumanGesture.prepareStroke({ kind: "wave", count }).operations,
        }),
      });
      return film.success ? film.value.end : film.errors.map(({ axis, reason }) => `${axis}: ${reason}`).join("\n");
    };
    const [two, three] = [end(2), end(3)];
    assert.deepEqual(
      { longer: typeof two === "number" && typeof three === "number" ? three > two : [two, three] },
      { longer: true },
    );
  });

  test("prepareStroke lays the index tip on the face region a self-touch names through the stroke, for any body", (): void => {
    keeps({}, BODIES.flatMap((name) => (["touchFace", "pushGlasses", "scratchHead"] as const).map((kind): playHumanOperand.IProps =>
      played(`gesture-${kind}-${name}`, name, { kind, ...(kind === "touchFace" ? { region: "forehead" as const } : {}) }, [
        {
          type: "meet",
          a: { type: "region", region: "indexTipRight" },
          b: { type: "region", region: TOUCHED[kind] },
          during: STROKE,
        },
      ]))));
  });

  test("prepareStroke lays the palms flat on each other through a palms-together stroke, for any body", (): void => {
    keeps({}, BODIES.map((name) => played(`gesture-palms-together-${name}`, name, { kind: "palmsTogether" }, [
      {
        type: "meet",
        a: { type: "socket", socket: "palmLeft" },
        b: { type: "socket", socket: "palmRight" },
        during: STROKE,
        flat: true,
      },
    ])));
  });

  test("prepareStroke keeps a nod's flexion and a head shake's twist within a conversational swing, for any body", (): void => {
    // Hadar, Steiner, Grant and Rose 1983, Hum Mov Sci 2:35: the swing of a
    // conversational nod or shake stays within 20 degrees.
    keeps({}, BODIES.flatMap((name) => (["nod", "shakeHead"] as const).map((kind) => played(`gesture-${kind}-${name}`, name, { kind }, [
      {
        type: "bend",
        bone: "head",
        axis: kind === "nod" ? "flexion" : "twist",
        minimum: -20,
        maximum: 20,
        during: STROKE,
      },
    ]))));
  });

  test("prepareStroke lays the right index finger in line with a pointed target as the stroke starts, and keeps the phases in order", (): void => {
    const params: IAutoMovieMotionHumanGesture.IParams = { kind: "point", target: { kind: "point", at: GOAL, frame: "world" } };
    const film = AutoMovieMotionHumanPerformance.prepare({
      seed: "gesture-point",
      performers: [{ subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" } }],
      composition: playHumanOperand.compose({
        phases: AutoMovieMotionHumanGesture.prepareStroke(params).clock,
        declare: () => AutoMovieMotionHumanGesture.prepareStroke(params).operations,
        playing: { anchor: "point" },
      }),
    });
    const off = ((): number | string => {
      if (!film.success) return film.errors.map(({ axis, reason }) => `${axis}: ${reason}`).join("\n");
      const at = film.value.time({ type: "reference", of: "point", event: "strokeStart" });
      if (!at.success) return at.errors.map(({ axis, reason }) => `${axis}: ${reason}`).join("\n");
      const pose = film.value.bones("a")(at.value);
      const [knuckle, middle] = (["rightIndexProximal", "rightIndexIntermediate"] as const).map((joint) =>
        pose[AutoMovieCoreBoneIndex[joint]]!.worldPosition);
      // The degrees between the first phalanx and the line from the knuckle to
      // the target.
      const [a, b] = [AutoMovieCoreVector3.subtract(middle!, knuckle!), AutoMovieCoreVector3.subtract(GOAL, knuckle!)];
      const cosine = AutoMovieCoreVector3.dot(a, b) / (AutoMovieCoreVector3.length(a) * AutoMovieCoreVector3.length(b));
      return (Math.acos(Math.max(-1, Math.min(1, cosine))) * 180) / Math.PI;
    })();
    keeps(
      { aligned: [typeof off === "number" ? off <= AutoMovieCoreFilmTolerance.SITE_ATTITUDE || `${off.toFixed(1)} degrees off` : off, true] },
      BODIES.map((name) => played(`gesture-point-${name}`, name, params, [])),
    );
  });
});

/** Both hands. */
const SIDES: readonly AutoMovieHumanSide[] = ["right", "left"];

/** The stroke of a gesture, from its start to its end. */
const STROKE: IMotionFeatureCase.Span = { type: "between", from: "strokeStart", to: "strokeEnd" };

/** The face region each self-touch reaches. */
const TOUCHED = {
  touchFace: "forehead",
  pushGlasses: "noseBridge",
  scratchHead: "templeRight",
} as const;

/** What a point aims at, world metres: up ahead and to the performer's left. */
const GOAL: IAutoMovieVector3 = { x: 1.5, y: 2.2, z: 3 };

/**
 * One gesture played over the entered stand on its own clock, keeping its four
 * phases in order besides its own promises.
 */
function played(
  name: string,
  body: (typeof BODIES)[number],
  params: IAutoMovieMotionHumanGesture.IParams,
  promises: readonly IMotionFeaturePromise[],
): playHumanOperand.IProps {
  return {
    name,
    performers: [{ subject: "a", body }],
    phases: AutoMovieMotionHumanGesture.prepareStroke(params).clock,
    declare: () => AutoMovieMotionHumanGesture.prepareStroke(params).operations,
    promises: [{ type: "order", instants: ["prepare", "strokeStart", "strokeEnd", "retract"] }, ...promises],
  };
}

/**
 * Require each stated outcome to be as expected and each played case to keep
 * its promises, judging all of them together so one failure hides no other.
 */
function keeps(
  stated: Readonly<Record<string, readonly [actual: unknown, expected: unknown]>>,
  cases: readonly playHumanOperand.IProps[],
): void {
  assert.deepEqual(
    {
      stated: Object.fromEntries(Object.entries(stated).map(([name, [actual]]) => [name, actual])),
      played: Object.fromEntries(cases.map((props) => [props.name, playHumanOperand(props)])),
    },
    {
      stated: Object.fromEntries(Object.entries(stated).map(([name, [, expected]]) => [name, expected])),
      played: Object.fromEntries(cases.map(({ name }) => [name, []])),
    },
  );
}
