import { AutoMovieArchetypeCar } from "@automovie/archetypes";
import {
  AutoMovieEngineEntity,
  AutoMovieEngineFilm,
  AutoMovieEngineMatrix4,
  AutoMovieEngineMotionClip,
  AutoMovieEngineMotionCourse,
  AutoMovieEngineResolve,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieMotionToClip,
  IAutoMovieNode,
  IAutoMoviePropSpec,
  IAutoMovieScene,
} from "@automovie/interface";
import { AutoMovieMotionVehicle } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { IDENTITY_TRANSFORM } from "../../internal/fixtures";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * A sedan turns with its front-left hub spinning under the steered knuckle. The
 * declared joint ids scope under the placed car, and both local frames
 * reproduce the posed wheel at two authored shot keys.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the steered parent, spinning child, and the film keys at which playback reproduces them.
 * @evidence contracts/development/testing.md#behavioral-verification Bakes a real sedan drive into two declared prop joints, gates the clip and resolves both nodes through film playback.
 * @evidence contracts/development/testing.md#independent-expectations The engine's posed world frames are the oracle for the separate production hierarchy composition. Shifting the placement cannot change local channels.
 */
export function test_engine_motion_entity_plan_link_clip(): void {
  const car = AutoMovieArchetypeCar.create({ kind: "sedan" }, 3);
  const entity = AutoMovieEngineEntity.fromModel(car);
  const course = AutoMovieEngineMotionCourse.plan({
    start: { x: 12, z: -8, heading: 33 },
    legs: [{ kind: "turn", radius: 22, angle: 45 }],
    cruise: 3,
    acceleration: 2,
    deceleration: 2,
  });
  if (!course.success) throw new Error(course.reason);
  const driven = AutoMovieMotionVehicle.drive({
    entity,
    vehicle: AutoMovieArchetypeCar.vehicle(car),
    course: course.plan,
  });
  if (!driven.success) throw new Error(driven.reason);

  const links: IAutoMovieMotionToClip.IEntityLinkBinding[] = [
    {
      link: "frontLeftWheel",
      node: joint("knuckle", "frontLeftWheel", null, null),
    },
    {
      link: "frontLeftSpin",
      node: joint(
        "tire",
        "frontLeftSpin",
        "knuckle",
        car.affordance("frontLeftSpin").parts![0]!,
      ),
    },
  ];
  function joint(
    id: string,
    link: string,
    parent: string | null,
    mesh: string | null,
  ): IAutoMovieNode {
    return {
      id,
      parent,
      name: null,
      kind: "group",
      mesh,
      camera: null,
      light: null,
      skin: null,
      transform: entity.rig.bones.find((bone) => bone.bone === link)!.rest,
    };
  }

  const clock: number[] = [1.125, 2.75];
  const plan: IAutoMovieMotionEntityPlan = {
    ...driven.plan,
    instants: [
      ...driven.plan.instants,
      ...clock.map((seconds) => ({ name: "wheel-check", seconds })),
    ],
  };
  const base: IAutoMovieMotionToClip.IEntityProps = {
    id: "sedan-turn",
    node: "street/sedan",
    plan,
    window: { from: 0.125, to: plan.to },
    sampleRate: null,
  };
  const articulated: IAutoMovieMotionToClip.IEntityArticulatedProps = {
    ...base,
    plan,
    links,
  };
  const clip = AutoMovieEngineMotionClip.entityPlanToClip(articulated);
  TestValidator.equals(
    "opt-in bindings keep the root tracks",
    clip.tracks.slice(0, 2),
    AutoMovieEngineMotionClip.entityPlanToClip(base).tracks,
  );
  TestValidator.equals(
    "only the named wheel chain adds channels",
    clip.tracks.slice(2).map(({ channel }) => channel),
    [
      { kind: "node", node: "street/sedan/knuckle", path: "translation" },
      { kind: "node", node: "street/sedan/knuckle", path: "rotation" },
      { kind: "node", node: "street/sedan/tire", path: "translation" },
      { kind: "node", node: "street/sedan/tire", path: "rotation" },
    ],
  );

  const spec: IAutoMoviePropSpec = {
    node: car.id,
    model: car,
    articulation: {
      nodes: links.map(({ node }) => node),
      profile: {
        id: "sedan-wheel",
        name: "Sedan wheel",
        drivers: [],
        limits: [],
      },
      binding: { profile: "sedan-wheel", boneMap: {} },
    },
  };
  const scene: IAutoMovieScene = {
    id: "street",
    name: null,
    cameras: [],
    lights: [],
    nodes: [
      {
        id: base.node,
        model: car.id,
        transform: IDENTITY_TRANSFORM,
        motion: null,
        pose: null,
      },
    ],
  };
  TestValidator.equals(
    "the film gate admits the two scoped prop nodes",
    AutoMovieEngineFilm.gateAuthoredObjectMotions({
      scene,
      props: [spec],
      clips: [clip],
      baked: [],
      performed: new Set(),
      duration: clip.duration,
      path: "$input.objectMotions",
    }),
    [],
  );
  const nodes: IAutoMovieNode[] = AutoMovieEngineResolve.sceneToNodes({
    scene,
    props: { [car.id]: spec },
  });
  const rig = AutoMovieEngineEntity.prepare(entity);
  for (const filmSeconds of clock) {
    const pose = plan.pose(filmSeconds);
    const expected = rig.pose(pose).links;
    const frame = AutoMovieEngineResolve.resolveFrame({
      nodes,
      clip: [clip],
      limits: [],
      seconds: filmSeconds - base.window!.from,
    });
    for (const { link, node } of links) {
      const actual = AutoMovieEngineMatrix4.decompose(
        frame.world.get(`${base.node}/${node.id}`)!,
      );
      TestValidator.predicate(
        `native ${link} at film ${filmSeconds}`,
        vclose(actual.position, expected[link]!.position, 1e-9) &&
          qclose(actual.rotation, expected[link]!.rotation, 1e-9),
      );
    }
  }
  TestValidator.predicate(
    "the wheel physically turns between the two oracle keys",
    !qclose(
      rig.pose(plan.pose(clock[0]!)).links.frontLeftSpin!.rotation,
      rig.pose(plan.pose(clock[1]!)).links.frontLeftSpin!.rotation,
      1e-9,
    ),
  );

  const distant: IAutoMovieMotionEntityPlan = {
    ...plan,
    pose: (seconds: number): IAutoMovieMotionPose => {
      const pose = plan.pose(seconds);
      return {
        ...pose,
        root: {
          ...pose.root,
          position: { ...pose.root.position, x: 1e16 + pose.root.position.x },
        },
      };
    },
  };
  TestValidator.equals(
    "distant placement keeps the same local joint keys",
    AutoMovieEngineMotionClip.entityPlanToClip({
      ...articulated,
      plan: distant,
    }).tracks.slice(2),
    clip.tracks.slice(2),
  );
  for (const invalid of [
    [{ ...links[0]!, link: "missingWheel" }],
    [links[0]!, { ...links[0]!, node: { ...links[0]!.node, id: "repeat" } }],
    [links[1]!],
  ])
    TestValidator.error(
      "a binding needs a unique rig link and its declared parent",
      () =>
        AutoMovieEngineMotionClip.entityPlanToClip({
          ...articulated,
          links: invalid,
        }),
    );
}
