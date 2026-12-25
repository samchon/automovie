import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieModelDeclaration, IAutoMovieModelPlace, IAutoMovieModelProducts, IAutoMovieStaging, IAutoMovieStagingStatement, IAutoMovieStagingValue } from "@automovie/interface";
import { AutoMovieMotionAnimal, AutoMovieMotionLegs, AutoMovieMotionPosture } from "@automovie/motions";
import assert from "node:assert/strict";

import { sdkFrames } from "./internal/sdkFrames";
import { sdkPlay } from "./internal/sdkPlay";
import { sdkPublished } from "./internal/sdkPublished";
import { sdkStage } from "./internal/sdkStage";

/**
 * Whatever the packages publish plays: every joint of every model goes to the end of its travel,
 * and every named act and gait is done by an animal.
 *
 * The names are read from the packages, so what is added to them is played without an edit.
 */
export function test_sdk_motion_published(): void {
  const { models, refused, unexampled } = sdkPublished();
  console.log(`${models.length} published models, and ${unexampled.length} that publish no example of the sizes they need:\n${unexampled.join("\n")}`);
  const failed: string[] = [...refused];
  for (const { name, model } of models) {
    const fault: string | null = plays(name, model, opens);
    if (fault !== null) failed.push(fault);
  }

  const animals: readonly sdkPublished.IModel[] = models.filter(({ family }) => family === "animals");
  const acts: readonly (readonly [string, IActs])[] = [
    ...Object.entries(AutoMovieMotionAnimal.ACTS).map(([name, what]) => [name, ({ trunk, size }: IStood): IPlay => ({
      ends: sdkFrames.moment("acts/end"),
      statements: [AutoMovieMotionAnimal.does({ id: "acts", from: START, body: BODY, trunk, ground: sdkFrames.on("floor", "top"), size, what })],
    })] as const),
    ...Object.entries(AutoMovieMotionAnimal.GAITS).map(([name, row]) => [name, ({ trunk, size }: IStood): IPlay => {
      const gait = { ...AutoMovieMotionAnimal.gait(row, size), passes: 2 };
      return {
        ends: sdkFrames.moment("goes/end"),
        statements: [AutoMovieMotionLegs.go({ ...gait, id: "goes", from: START, body: BODY, trunk })],
      };
    }] as const),
  ];
  for (const [name, act] of acts) {
    // Not every animal has the feet and joints of an act, and one that does it is enough.
    const faults: string[] = [];
    const does: boolean = animals.some((animal): boolean => {
      const fault: string | null = plays(`${animal.name}, ${name}`, animal.model, act);
      if (fault !== null) faults.push(fault);
      return fault === null;
    });
    if (!does) failed.push(`No published animal does ${name}: ${faults.join("; ")}`);
  }
  assert.deepEqual(failed, []);
}

/** How a model stands before anything happens. */
interface IStood {
  /** What it has that is touched or moved. */
  readonly affordances: readonly IAutoMovieModelPlace[];

  /** How many coordinates of each joint a pose may choose. */
  readonly freedoms: IAutoMovieModelProducts["freedoms"];

  /** Its root with the axes of the world. */
  readonly trunk: IAutoMovieFrameReference;

  /** Metres from the floor to its root. */
  readonly size: number;
}

/** What happens, and when it is over. */
interface IPlay {
  readonly ends: IAutoMovieInstantReference;
  readonly statements: readonly IAutoMovieStagingStatement[];

  /** Whether it stays where it stands. */
  readonly fixed?: boolean;
}

type IActs = (stood: IStood) => IPlay;

/** Every joint that nothing else leads goes to the end of its travel. */
function opens({ affordances, freedoms }: IStood): IPlay {
  const values: readonly IAutoMovieStagingValue[] = affordances.flatMap((joint) =>
    !("kind" in joint) || !freedoms[joint.id] || joint.travel === undefined
      ? []
      : [{ of: joint.id, value: joint.travel === 0 ? -(joint.reverse ?? 0) : joint.travel }]);
  const [first, ...others] = values;
  return {
    ends: sdkFrames.moment("start", 1), fixed: true,
    statements: first === undefined ? [] : [AutoMovieMotionPosture.play({
      id: "opens", from: START, body: BODY, pace: { type: "eased" }, keys: [{ when: 1, values: [first, ...others] }],
    })],
  };
}

/** What is wrong with an act of a model, or `null` when it plays. */
function plays(label: string, model: IAutoMovieModelDeclaration, acts: IActs): string | null {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const affordances = compiler.model.product(model, { type: "affordances" });
    if (!affordances.success) return `${label}: ${JSON.stringify(affordances.errors)}`;
    const freedoms = compiler.model.product(model, { type: "freedoms" });
    if (!freedoms.success) return `${label}: ${JSON.stringify(freedoms.errors)}`;
    const stands: IAutoMovieStaging = sdkStage(compiler, {
      id: "sdk-published", end: START, statements: [],
      things: [{ model, at: { x: 0, y: 0, z: 0 } }],
    });
    const { position: { y: size }, rotation: { x, y, z, w } } = stands.bodies.find(({ id }) => id === BODY)!.start!.place;
    const { ends, statements, fixed = false } = acts({
      affordances: affordances.value, freedoms: freedoms.value, size,
      trunk: { type: "offset", from: sdkFrames.on(BODY), by: { position: { x: 0, y: 0, z: 0 }, rotation: { x: -x, y: -y, z: -z, w } } },
    });
    sdkPlay(label, compiler, {
      ...stands, end: ends,
      bodies: stands.bodies.map((body) => (body.id === BODY && fixed ? { ...body, fixed } : body)),
      statements: [...stands.statements, ...statements],
    });
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : `${label}: ${JSON.stringify(error)}`;
  } finally {
    compiler.close();
  }
}

const BODY: string = "published";
const START = sdkFrames.moment("start");
