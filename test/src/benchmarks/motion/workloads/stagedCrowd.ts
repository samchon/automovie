import type * as Geometry from "@automovie/geometry";
import type { IAutoMoviePerformanceReader } from "@automovie/interface";
import assert from "node:assert/strict";
import type * as THREE from "three";

import type { IMotionRow } from "../IMotionRow.ts";
import type { IMotionWorkload } from "../IMotionWorkload.ts";
import type { StagedCrowdScenario } from "../StagedCrowdScenario.ts";
import { digest } from "../internal/digest.ts";
import { isInstancedMesh } from "../internal/isInstancedMesh.ts";
import { measure } from "../internal/measure.ts";
import { measureFrames } from "../internal/measureFrames.ts";
import { playbackTimes } from "../internal/playbackTimes.ts";
import { verifySeekOrder } from "../internal/verifySeekOrder.ts";

interface ISource {
  readonly geometry: typeof Geometry;
  readonly scenario: typeof StagedCrowdScenario;
  readonly three: typeof THREE;
}

type Specification = StagedCrowdScenario.IStagedCrowdSpecification;

const FPS = 60;

/** The film tolerance of a contact, metres. */
const FILM = 0.005;

/**
 * Two people in the foreground, groups that touch each other, and a background
 * that performs one by one or walks as a formation.
 *
 * A formation run also reports the background's own build and the refusal of a
 * group in which one member goes through another.
 *
 * @todo Waits for `render` to draw many staged people from one drawn body, near and
 *   distant ones. Then the crowd is one staging of `createCast`, and the performance and
 *   the formation of `StagedCrowdScenario` go.
 */
export const stagedCrowd: IMotionWorkload<ISource> = {
  name: "staged-crowd",
  inputs: [
    { count: ["12", "100", "300"], density: ["sparse"], material: ["canonical"], drawing: ["individual", "formation"] },
    { count: ["12", "100", "300"], density: ["dense"], material: ["canonical"], drawing: ["formation"] },
  ],
  load: (read: IMotionWorkload.IRead): ISource => ({
    geometry: read<typeof Geometry>("@automovie/geometry"),
    scenario: read<{ StagedCrowdScenario: typeof StagedCrowdScenario }>("./StagedCrowdScenario.ts").StagedCrowdScenario,
    three: read<typeof THREE>("three"),
  }),
  async run(source: ISource, trial: IMotionWorkload.ITrial): Promise<void> {
    const { input, seed } = trial;
    if (input.drawing === "instanced")
      throw new Error("The instanced crowd plays the individual crowd's performance, so only the screen can measure it.");
    const specification: Specification = source.scenario.specifyStagedCrowd({
      count: Number(input.count),
      seed,
      density: input.density as StagedCrowdScenario.IOptions["density"],
      material: input.material as StagedCrowdScenario.IOptions["material"],
    });
    const inputHash: string = digest([specification, [...source.scenario.prepareStagedCrowdBodies()]]);
    const reader: IAutoMoviePerformanceReader = performed(source, trial, specification, inputHash);
    if (input.drawing !== "formation") return;
    background(source, trial, specification, inputHash);
    const refusal = measure(() => source.scenario.verifyStagedCrowdRefusal(specification, reader));
    trial.report({
      case: "refusal",
      outcome: "measured",
      inputHash,
      refuse: refusal.timing,
      witness: refusal.value,
    });
  },
  required: ({ case: name }: IMotionRow): readonly string[] => ({
    performance: ["outputHash", "firstPrepare", "sample", "verify"],
    background: ["outputHash", "build", "verify", "instanceBuffers", "animatedTextureSources"],
    refusal: ["refuse", "witness"],
  })[name as "performance" | "background" | "refusal"],
  screen: {
    entry: "StagedCrowdBrowser.ts",
    inputs: [{
      count: ["12", "100", "300"], density: ["sparse"], material: ["canonical"],
      drawing: ["individual", "instanced", "formation"],
    }],
    views: ["wide", "moving"],
  },
};

/** Measure the performance and require its contacts where they were declared. */
function performed(
  { geometry, scenario }: ISource,
  { input, seed, report }: IMotionWorkload.ITrial,
  specification: Specification,
  inputHash: string,
): IAutoMoviePerformanceReader {
  const bodies = scenario.prepareStagedCrowdBodies();
  const cold = measure(() =>
    scenario.buildStagedCrowdPerformance(
      specification,
      input.drawing as "individual" | "formation",
      bodies,
    ),
  );
  const { performance: staged, people, groupPeople, groups, articulated } = cold.value;
  function read(filmSecond: number): IAutoMoviePerformanceReader.ISample {
    const result = staged.read({ filmSecond });
    if (!result.success) throw new Error(JSON.stringify(result.errors));
    assert.deepEqual(
      result.value.performers.map(({ id }) => id),
      people.map(({ subject }) => subject),
    );
    return result.value;
  }
  const { AutoMovieGeometryBoneIndex, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } = geometry;
  const { NODDED } = scenario;
  const opening: IAutoMoviePerformanceReader.ISample = read(0);
  const nodded: IAutoMoviePerformanceReader.ISample = read(NODDED.filmSecond);
  const shapes: number = opening.shapes.filter(
    ({ entryId }) => entryId === groupPeople[0]!.subject,
  ).length;
  assert.ok(
    specification.groupMaterial === "markers" ? shapes === 1 : shapes > 0,
  );
  for (const subject of articulated) {
    const head = (frame: IAutoMoviePerformanceReader.ISample) =>
      frame.performers.find(
        ({ id }) => id === subject,
      )!.bones![AutoMovieGeometryBoneIndex.head]!.worldRotation;
    const turned: number = AutoMovieGeometryQuaternion.angle(
      head(opening),
      head(nodded),
    );
    assert.ok(
      Math.abs(turned - NODDED.degrees * Math.PI / 180) <= 1e-8,
      `${subject} turned the head by ${turned} rad`,
    );
  }
  const windows = groups.flatMap(({ contacts }, group: number) =>
    contacts.map(({ start, end }, contact: number) => ({
      start,
      end,
      group,
      contact,
    })),
  );
  const edges: number[] = [
    ...new Set(windows.flatMap(({ start, end }) => [start, end])),
  ];
  let widest: number = 0;
  for (
    const time of
    new Set([...edges, ...windows.map(({ start, end }) => (start + end) / 2)])
  ) {
    const active = read(time).groupContacts;
    assert.deepEqual(
      active.map(({ group, contact }) => [group, contact]),
      windows.filter(({ start, end }) => start <= time && time < end).map(
        ({ group, contact }) => [group, contact],
      ),
    );
    for (const { a, b, gap } of active) {
      const apart: number = AutoMovieGeometryVector3.distance(a.point, b.point);
      assert.ok(
        apart <= FILM && gap <= FILM,
        `two members stand ${apart} m apart at ${time} s`,
      );
      assert.ok(AutoMovieGeometryVector3.dot(a.normal, b.normal) < 0);
      widest = Math.max(widest, apart);
    }
  }
  const sample = measureFrames(
    read,
    playbackTimes(specification.duration, FPS),
  );
  const { actions, events, contacts, footfalls } = staged;
  const featured: ReadonlySet<string> = new Set(
    specification.featured.map(({ subject }) => subject),
  );
  const verify = measure(() => digest([
    { actions, events, contacts, footfalls },
    verifySeekOrder(
      (time: number): string => digest(read(time)),
      specification.duration,
      [
        ...actions.filter(({ performer }) => featured.has(performer)).flatMap((
          { entry, interval },
        ) => [entry, interval.end]),
        ...edges,
        ...specification.formations[0]!.motions.flatMap(({ start, end }) => [start, end]),
      ],
      seed,
    ),
  ]));
  report({
    case: "performance",
    outcome: "measured",
    inputHash,
    outputHash: verify.value,
    fps: FPS,
    duration: specification.duration,
    performedPeople: people.length,
    contactWindows: windows.length,
    contactShapes: shapes,
    maxSiteGap: widest,
    firstPrepare: cold.timing,
    sample,
    verify: verify.timing,
  });
  return staged;
}

/** Measure the formations that walk behind, and the matrices they rewrite. */
function background(
  { scenario, three }: ISource,
  { seed, report }: IMotionWorkload.ITrial,
  specification: Specification,
  inputHash: string,
): void {
  const built = measure(() => scenario.buildStagedFormations(specification));
  const camera: THREE.PerspectiveCamera = new three.PerspectiveCamera(
    45,
    16 / 9,
    0.1,
    150,
  );
  camera.position.set(12, 49, 70);
  camera.lookAt(12, 0, 14);
  camera.updateMatrixWorld();
  try {
    const matrices = built.value.flatMap(({ object }) =>
      object.children.filter(isInstancedMesh).map(
        ({ instanceMatrix }) => instanceMatrix,
      ),
    );
    const textures = built.value.flatMap((formation) =>
      formation.describeTextureSources(),
    );
    assert.ok(
      textures.length > 0 && matrices.length > 0,
      "The background must draw animated instance tiers",
    );
    const update = (time: number): void => {
      for (const runtime of built.value) runtime.update(camera, 1080, time);
    };
    const { motions } = specification.formations[0]!;
    const verify = measure(() => verifySeekOrder((time: number): string => {
      update(time);
      for (
        const [index, { stats: { culled, removed, visible } }] of
        built.value.entries()
      )
        assert.equal(
          culled + removed + visible.hero + visible.near + visible.far,
          specification.formations[index]!.design.count,
        );
      return digest([
        built.value.map(({ stats }) => stats),
        matrices.map(({ array }) => digest(array)),
      ]);
    }, specification.duration, motions.map(({ start }) => start), seed));
    const versions = (): number => matrices.reduce(
      (sum: number, { version }): number => sum + version,
      0,
    );
    report({
      case: "background",
      outcome: "measured",
      inputHash,
      outputHash: verify.value,
      members: specification.formations.reduce((
        sum: number,
        { design },
      ): number => sum + design.count, 0),
      build: built.timing,
      verify: verify.timing,
      instanceBuffers: matrices.length,
      animatedTextureSources: textures.length,
      /** Matrix uploads between two instants of each declared motion. */
      uploads: motions.map(({ id, start, end }) => {
        update(start + (end - start) / 4);
        const before: number = versions();
        update(start + (end - start) / 2);
        return { id, matrices: versions() - before };
      }),
    });
  } finally {
    for (const runtime of built.value) runtime.dispose();
  }
}
