import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryVector3 } from "@automovie/geometry";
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
import { listMotionFeatureTimes } from "../../../../executable/cases/feature/listMotionFeatureTimes";
import { everydayGestureSwings } from "../../../../executable/cases/internal/everydayGestureSwings";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

/** The bodies every played case runs on, by their fixture names. */
const BODIES = ["m-average", "f-small"] as const;

describe("AutoMovieMotionHumanGesture.prepareStroke", () => {
  let bodies: Record<(typeof BODIES)[number], IAutoMovieMotionHumanBody>;
  let body: IAutoMovieMotionHumanBody;
  beforeAll(async (): Promise<void> => {
    bodies = { "m-average": await humanFixtureBody("m-average"), "f-small": await humanFixtureBody("f-small") };
    body = bodies["m-average"];
  });

  test("prepareStroke waves the stated hand side to side once for each stated beat and brings it back, for any body", (): void => {
    keeps(
      Object.fromEntries(BODIES.flatMap((name) => SIDES.map((hand): [string, readonly [unknown, unknown]] => {
        const swept = beats(
          stroked(bodies[name], `gesture-wave-beats-${name}-${hand}`, { kind: "wave", hand, count: 3 }, (film, t) =>
            film.bones("a")(t)[AutoMovieGeometryBoneIndex[`${hand}Hand`]]!.worldPosition.x),
          (far) => far >= AutoMovieCoreFilmTolerance.SITE,
        );
        return [`${name}-${hand}`, [swept, { far: true, beats: 3 }]];
      }))),
      BODIES.flatMap((name) => SIDES.map((hand): playHumanOperand.IProps => played(`gesture-wave-${name}-${hand}`, name, { kind: "wave", hand, count: 3 }, [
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

  test("prepareStroke repeats the wave for a stated count, so two beats wave twice and end sooner than three", (): void => {
    const waved = (count: number): readonly [end: number | string, beaten: ReturnType<typeof beats>] => {
      const film = AutoMovieMotionHumanPerformance.prepare({
        seed: `gesture-wave-count-${count}`,
        performers: [{ subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" } }],
        composition: playHumanOperand.compose({
          phases: AutoMovieMotionHumanGesture.prepareStroke({ kind: "wave", hand: "right", count }).clock,
          declare: () => AutoMovieMotionHumanGesture.prepareStroke({ kind: "wave", hand: "right", count }).operations,
        }),
      });
      if (!film.success) {
        const refused: string = film.errors.map(({ axis, reason }) => `${axis}: ${reason}`).join("\n");
        return [refused, refused];
      }
      return [
        film.value.end,
        beats(read(film.value, (t) => film.value.bones("a")(t)[AutoMovieGeometryBoneIndex.rightHand]!.worldPosition.x), (far) =>
          far >= AutoMovieCoreFilmTolerance.SITE),
      ];
    };
    const [[two, twice], [three]] = [waved(2), waved(3)];
    assert.deepEqual(
      { twice, longer: typeof two === "number" && typeof three === "number" ? three > two : [two, three] },
      { twice: { far: true, beats: 2 }, longer: true },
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

  test("prepareStroke swings the head in a nod's flexion and a head shake's twist by a conversational angle, once for each stated beat, for any body", (): void => {
    // Hadar, Steiner, Grant and Rose 1983, Hum Mov Sci 2:35: a conversational
    // nod or shake swings the head 5 to 20 degrees.
    const NODS = [["nod", 0], ["shakeHead", 2]] as const;
    keeps(
      Object.fromEntries(BODIES.flatMap((name) => NODS.map(([kind, axis]): [string, readonly [unknown, unknown]] => [
        `${kind}-${name}`,
        [
          beats(
            stroked(bodies[name], `gesture-${kind}-beats-${name}`, { kind, count: 2 }, (film, t) => {
              const head = film.pose("a")(t).joints.find((joint) => joint.bone === "head");
              return (axis === 0 ? head?.flexion : head?.twist) ?? 0;
            }),
            (far) => far >= 5 && far <= 20,
          ),
          { far: true, beats: 2 },
        ],
      ]))),
      BODIES.flatMap((name) => NODS.map(([kind]) => played(`gesture-${kind}-${name}`, name, { kind, count: 2 }, []))),
    );
  });

  test("prepareStroke lays the right index finger in line with a pointed target as the stroke starts, and keeps the phases in order", (): void => {
    const params: IAutoMovieMotionHumanGesture.IParams = { kind: "point", target: { kind: "point", at: GOAL, frame: "world" } };
    const film = AutoMovieMotionHumanPerformance.prepare({
      seed: "gesture-point",
      performers: [{ subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" } }],
      composition: playHumanOperand.compose({
        phases: AutoMovieMotionHumanGesture.prepareStroke({ hand: "right", ...params }).clock,
        declare: () => AutoMovieMotionHumanGesture.prepareStroke({ hand: "right", ...params }).operations,
        playing: { anchor: "point" },
      }),
    });
    const off = ((): number | string => {
      if (!film.success) return film.errors.map(({ axis, reason }) => `${axis}: ${reason}`).join("\n");
      const at = film.value.time({ type: "reference", of: "point", event: "strokeStart" });
      if (!at.success) return at.errors.map(({ axis, reason }) => `${axis}: ${reason}`).join("\n");
      const pose = film.value.bones("a")(at.value);
      const [knuckle, middle] = (["rightIndexProximal", "rightIndexIntermediate"] as const).map((joint) =>
        pose[AutoMovieGeometryBoneIndex[joint]]!.worldPosition);
      // The degrees between the first phalanx and the line from the knuckle to
      // the target.
      const [a, b] = [AutoMovieGeometryVector3.subtract(middle!, knuckle!), AutoMovieGeometryVector3.subtract(GOAL, knuckle!)];
      const cosine = AutoMovieGeometryVector3.dot(a, b) / (AutoMovieGeometryVector3.length(a) * AutoMovieGeometryVector3.length(b));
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
 * One gesture played over the entered stand on its own clock, read at each film
 * second of its stroke, or why it was refused.
 */
function stroked(
  body: IAutoMovieMotionHumanBody,
  seed: string,
  params: IAutoMovieMotionHumanGesture.IParams,
  reading: (film: AutoMovieMotionHumanPerformance, t: number) => number,
): readonly number[] | string {
  const film = AutoMovieMotionHumanPerformance.prepare({
    seed,
    performers: [{ subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" } }],
    composition: playHumanOperand.compose({
      phases: AutoMovieMotionHumanGesture.prepareStroke({ hand: "right", ...params }).clock,
      declare: () => AutoMovieMotionHumanGesture.prepareStroke({ hand: "right", ...params }).operations,
    }),
  });
  if (!film.success) return film.errors.map(({ axis, reason }) => `${axis}: ${reason}`).join("\n");
  return read(film.value, (t) => reading(film.value, t));
}

/** One quantity of a played film at each second the promises judge its stroke at. */
function read(film: AutoMovieMotionHumanPerformance, reading: (t: number) => number): readonly number[] | string {
  const times: readonly number[] | string = listMotionFeatureTimes(film, STROKE);
  return typeof times === "string" ? times : times.map(reading);
}

/**
 * How far a stroke's quantity goes from where the stroke starts, judged by
 * `far`, and how many beats it makes: one for each swing out to the side it
 * goes farthest on. A wave that starts at one end of its sweep reaches the
 * other end once a cycle, and a shake that turns both ways reaches each side
 * once a cycle.
 */
function beats(
  readings: readonly number[] | string,
  far: (distance: number) => boolean,
): { far: true | string; beats: number } | string {
  if (typeof readings === "string") return readings;
  const offsets: readonly number[] = readings.map((value) => value - readings[0]!);
  const farthest: number = offsets.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0);
  return {
    far: far(Math.abs(farthest)) || `${Math.abs(farthest).toFixed(4)} at the farthest`,
    beats: everydayGestureSwings(offsets.map((offset) => Math.sign(farthest) * offset)),
  };
}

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
    phases: AutoMovieMotionHumanGesture.prepareStroke({ hand: "right", ...params }).clock,
    declare: () => AutoMovieMotionHumanGesture.prepareStroke({ hand: "right", ...params }).operations,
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
