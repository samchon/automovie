import { AutoMovieArchetypeHorse } from "@automovie/archetypes";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { prepareMountTread } from "../../../../../../packages/motions/src/lexicon/internal/prepareMountTread";
import { HumanPropFrame } from "../../../../../../packages/motions/src/perform/internal/HumanPropFrame";
import { humanFixtureBody } from "../../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../../internal/nclose";

/**
 * In the stored m-average profile the left foot and toes at neutral extend from
 * -43.528857044 to +87.415468998 mm laterally about the ball. In an aperture
 * with inner faces at ±70 mm and full foot height and depth, subtract those two
 * projections from the respective iron positions. The left and right feet give
 * mirrored lateral targets and keep their exact anatomical ball and ankle
 * relation. A 90 mm opening and an off-plate depth refuse. A heels-down foot
 * whose heel passes below the plane behind a front plate is admitted by the
 * interval search, and a toe-down foot dipping into it is refused. The original
 * 660 mm equine drop and measured classic iron profile also admit the recorded
 * material-local left ball interval in the actual iron.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines support placement using the rig's body footprint, finite stirrup aperture and permitted heel overhang.
 * @evidence contracts/development/testing.md#behavioral-verification Derives candidates for synthetic widths, exact contact requests and the actual classic stirrup, including off-plate and penetrating geometry.
 * @evidence contracts/development/testing.md#independent-expectations Subtract the subtalar and midfoot extremes from the synthetic rails. For the classic iron, solve the hallux and fifth-toe hull clearance against the inner and outer arch capsules.
 */
export async function test_motions_mounted_tread(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const origin: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const pose: IAutoMoviePose = {
    skeleton: body.skeleton.id,
    root: AutoMovieEngineTransform.of(
      { x: 1, y: 0.2, z: -2 },
      AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 90),
    ),
    joints: [],
  };
  const plate: prepareMountTread.IPlate = {
    pose: origin,
    shape: {
      id: "physical-plate",
      kind: "box",
      material: "iron",
      halfExtents: { x: 0.07, y: 0.005, z: 0.025 },
      transform: { ...origin, position: { x: 0, y: -0.005, z: 0 } },
    },
  };
  function rails(opening: number): prepareMountTread.IPlate[] {
    return [-1, 1].map(
      (sign: number): prepareMountTread.IPlate => ({
        pose: origin,
        shape: {
          id: sign < 0 ? "inner" : "outer",
          kind: "box",
          material: "iron",
          halfExtents: { x: 0.005, y: 0.08, z: 0.16 },
          transform: {
            ...origin,
            position: { x: sign * (opening / 2 + 0.005), y: 0.08, z: -0.05 },
          },
        },
      }),
    );
  }
  const input: prepareMountTread.IInput = {
    body,
    side: "left",
    pose,
    plate,
    iron: rails(0.14),
    rotation: origin.rotation,
    depth: 0,
  };
  const left: readonly prepareMountTread.ICandidate[] =
    prepareMountTread(input);
  const right: readonly prepareMountTread.ICandidate[] = prepareMountTread({
    ...input,
    side: "right",
  });
  const a: prepareMountTread.ICandidate = left[0]!;
  const b: prepareMountTread.ICandidate = right[0]!;
  const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    a.ankle.position,
    AutoMovieEngineQuaternion.rotateVector(a.ankle.rotation, a.contact),
  );
  // The half-space edge is located by GJK's native 1 nm distance bound.
  const precision: number = 1e-9 + 64 * Number.EPSILON;
  const lower: number = -0.07 + 0.043528857044;
  const upper: number = 0.07 - 0.087415468998;
  TestValidator.predicate(
    "the actual foot profile fits only after its ball moves transversely",
    left.length === 1 &&
      right.length === 1 &&
      nclose(a.range[0], lower, precision) &&
      nclose(a.range[1], upper, precision) &&
      nclose(a.ball.x, (lower + upper) / 2, precision) &&
      nclose(b.ball.x, -a.ball.x, precision) &&
      nclose(b.range[0], -a.range[1], precision) &&
      nclose(b.range[1], -a.range[0], precision) &&
      nclose(AutoMovieEngineVector3.distance(pivot, a.ball), 0, precision) &&
      AutoMovieEngineQuaternion.angle(a.ankle.rotation, input.rotation) === 0,
  );
  TestValidator.predicate(
    "a narrow real opening and a point past the finite plate both refuse",
    prepareMountTread({ ...input, iron: rails(0.09) }).length === 0 &&
      prepareMountTread({ ...input, depth: 0.03 }).length === 0,
  );

  const selected: number = -0.024;
  const exact: readonly prepareMountTread.ICandidate[] = prepareMountTread({
    ...input,
    x: selected,
  });
  TestValidator.predicate(
    "a solved abscissa is kept exactly and both rails refuse a misplaced foot",
    exact.length === 1 &&
      exact[0]!.ball.x === selected &&
      prepareMountTread({ ...input, x: -0.035 }).length === 0 &&
      prepareMountTread({ ...input, x: 0 }).length === 0,
  );

  // The tilted heel is below the plane only behind the finite front plate.
  // Pitch around the ball sends only points behind z=0 below y=0.
  const raised: readonly prepareMountTread.ICandidate[] = prepareMountTread({
    ...input,
    x: selected,
    plate: {
      ...plate,
      shape: {
        ...plate.shape,
        transform: { ...origin, position: { x: 0, y: -0.005, z: 0.025 } },
      },
    },
    rotation: AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, -4),
  });
  const tilted: prepareMountTread.ICandidate = raised[0]!;
  const heel: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    tilted.ankle.position,
    AutoMovieEngineQuaternion.rotateVector(
      tilted.ankle.rotation,
      body.surfaces.sockets.heelLeft.point,
    ),
  );
  TestValidator.predicate(
    "the finite plate permits a heel behind it but refuses actual penetration",
    raised.length === 1 &&
      heel.y < -precision &&
      heel.z < 0 &&
      prepareMountTread({ ...input, x: selected, y: -0.006 }).length === 0,
  );

  // The interval search admits the same heels-down foot, whose heel passes
  // below the plane only behind the front plate, and refuses the toe-down
  // foot, whose forefoot passes below it over the plate.
  const front: prepareMountTread.IPlate = {
    ...plate,
    shape: {
      ...plate.shape,
      transform: { ...origin, position: { x: 0, y: -0.005, z: 0.025 } },
    },
  };
  function pitched(degrees: number): readonly prepareMountTread.ICandidate[] {
    return prepareMountTread({
      ...input,
      plate: front,
      rotation: AutoMovieEngineQuaternion.fromAxisAngle(
        { x: 1, y: 0, z: 0 },
        degrees,
      ),
    });
  }
  TestValidator.predicate(
    "the interval search admits a heels-down foot and refuses a toe-down one",
    pitched(-4).length === 1 && pitched(4).length === 0,
  );

  const horse: ReturnType<typeof AutoMovieArchetypeHorse.create> =
    AutoMovieArchetypeHorse.create(
      { withersHeight: 1.65, stirrupDrop: 0.66, tempo: 0 },
      1028,
    );
  const tack: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "horse",
    horse,
    origin,
  );
  const site: IAutoMovieAffordance = horse.affordance("leftStirrup");
  const local: IAutoMovieRigidTransform = HumanPropFrame.relative(
    { position: site.frame.translation, rotation: site.frame.rotation },
    tack.frame,
  );
  const metal: readonly IAutoMoviePhysicalShape[] = tack.shapes ?? [];
  const actual: IAutoMoviePhysicalShape | undefined = metal.find(
    (part: IAutoMoviePhysicalShape): boolean => part.id === "stirrup-left",
  );
  if (actual?.kind !== "box") throw new Error("The named stirrup has no tread");
  const stock: readonly prepareMountTread.ICandidate[] = prepareMountTread({
    ...input,
    plate: { pose: local, shape: actual },
    iron: metal
      .filter((part: IAutoMoviePhysicalShape): boolean =>
        part.id.startsWith("stirrup-left-"),
      )
      .map((shape: IAutoMoviePhysicalShape) => ({ pose: local, shape })),
    rotation: AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 7),
  });
  // Subtract each arch capsule's centre segment from its limiting toe hull.
  // The crossing of the capsule radius against that hull gives the ball range.
  const observation: number = 2e-8;
  TestValidator.predicate(
    "the authored classic iron keeps its finite aperture and pad contact",
    nclose(actual.halfExtents.x * 2, 0.121006522055, precision) &&
      stock.some(
        (foot: prepareMountTread.ICandidate): boolean =>
          nclose(foot.range[0], -0.050100032378, observation) &&
          nclose(foot.range[1], -0.020911042141, observation) &&
          foot.range[0] < -0.036183395673 &&
          foot.range[1] > -0.036183395673 &&
          foot.ball.y === 0 &&
          foot.ball.z === 0,
      ),
  );
}
