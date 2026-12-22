import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanInput,
  IAutoMovieModelProducts,
  IAutoMoviePerformanceReader,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { SceneTake, SCENES_GESTURES } from "@automovie/gallery";
import { PlaygroundPerformance } from "@automovie/gallery/compute";

/**
 * Read both hands during both photographs of the maintained Snapshot take. The
 * contact skin and the landmarks retain the physical checks from #3755.
 */
export function checkSnapshotCamera(): void {
  const scene = SCENES_GESTURES.find((entry) => entry.id === "snapshot")!;
  const composition = SceneTake.apply(scene.composition!, scene.takes[0]!);
  assert.equal(
    composition.objects!.find((object) => object.subject === "camera")!
      .producer,
    "createCamera",
    "Snapshot uses the named camera",
  );
  const prepared = PlaygroundPerformance.prepare(composition);
  assert(prepared.success);
  const { source, models } = prepared.value;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const submitted = compiler.replace(
      [...models.values()].map((model) => model.declaration),
    );
    assert(submitted.success);
    const built = compiler.motion.author.prepare(source, {
      keypoints: ["fay", "gil"],
      shapes: ["fay"],
    });
    assert(built.success);
    const performance: IAutoMoviePerformanceReader = built.value;
    const photos = performance.actions.filter(
      ({ performer, action }) => performer === "fay" && action === "photograph",
    );
    assert.equal(photos.length, 2);
    const gilHuman: IAutoMovieHumanInput = humanOf(source, "gil");
    const fayHuman: IAutoMovieHumanInput = humanOf(source, "fay");
    const faceSite = compiler.model.product(gilHuman, {
      type: "humanoidSite",
      site: "face",
    });
    assert(faceSite.success);
    const face: IAutoMovieModelProducts.IHumanoidSite = faceSite.value;
    const checkGripAt = prepareGripCheck(
      compiler,
      performance,
      fayHuman,
      models.get("camera")!.declaration,
    );
    for (const photo of photos) {
      const grip = performance.contacts.find(
        (contact) =>
          contact.performer === "fay" &&
          contact.action === "photograph" &&
          contact.part === "leftHand" &&
          contact.kind === "grip" &&
          contact.support.kind === "prop" &&
          contact.support.subject === "camera" &&
          contact.start >= photo.interval.start - 1e-9 &&
          contact.end <= photo.interval.end + 1e-9,
      );
      const duration: number = photo.interval.end - photo.interval.start;
      assert(duration > 0, "invalid photograph duration");
      const supported: number = photo.events.find(
        (event) => event.name === "strokeStart",
      )!.filmSecond;
      const shutter: number = photo.events.find(
        (event) => event.name === "stroke",
      )!.filmSecond;
      assert(
        grip !== undefined &&
          Math.abs(grip.start - supported) <= 1e-9 &&
          grip.start <= shutter &&
          shutter < grip.end,
        "the support closes before the shutter and persists through the hold",
      );
      const midGrip: number = (grip.start + grip.end) / 2;
      for (const time of [supported, shutter, midGrip])
        checkGripAt(time);
      const entrySample = performance.read({ filmSecond: photo.entry });
      assert(entrySample.success);
      const gilBone: IAutoMovieRigidTransform = jointFrame(
        entrySample.value,
        "gil",
        face.bone,
      );
      const target: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
        gilBone.position,
        AutoMovieGeometryQuaternion.rotateVector(gilBone.rotation, face.point),
      );
      const reading = performance.prop("camera", { filmSecond: supported }, "lens");
      if (!reading.success)
        assert.fail(
          reading.errors.map(({ path, reason }): string => `${path}: ${reason}`).join("\n"),
        );
      const lens: IAutoMovieRigidTransform = reading.value;
      const ray = AutoMovieGeometryQuaternion.rotateVector(lens.rotation, {
        x: 0,
        y: 1,
        z: 0,
      });
      const toward = AutoMovieGeometryVector3.normalize(
        AutoMovieGeometryVector3.subtract(target, lens.position),
      );
      assert.ok(
        AutoMovieGeometryVector3.dot(ray, toward) >=
          Math.cos(
            (AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE * Math.PI) /
              180,
          ),
        "the displayed lens points at Gil's entry face when the support hand closes",
      );
    }
  } finally {
    compiler.close();
  }
}

/**
 * Both photographs use Fay's body and the same camera. Resolve the camera
 * solids and Fay's hand bones once, then check distances through the compiler.
 */
function prepareGripCheck(
  compiler: AutoMovieCompiler,
  performance: IAutoMoviePerformanceReader,
  fayHuman: IAutoMovieHumanInput,
  cameraDeclaration: NonNullable<ReturnType<PlaygroundPerformance.IBuilt["models"]["get"]>>["declaration"],
): (seconds: number) => void {
  const noseSite = compiler.model.product(fayHuman, {
    type: "humanoidSite",
    site: "noseBridge",
  });
  assert(noseSite.success);
  const nose: IAutoMovieModelProducts.IHumanoidSite = noseSite.value;
  const faySolids = compiler.model.product(fayHuman, { type: "solids" });
  assert(faySolids.success);
  const rightBones: AutoMovieHumanoidBone[] = Object.entries(faySolids.value)
    .filter(
      ([bone, shapes]) =>
        /^right(Hand|Thumb|Index|Middle|Ring|Little)/u.test(bone) &&
        shapes.length > 0,
    )
    .map(([bone]) => bone as AutoMovieHumanoidBone);
  const leftBones: AutoMovieHumanoidBone[] = Object.entries(faySolids.value)
    .filter(
      ([bone, shapes]) =>
        /^left(Hand|Thumb|Index|Middle|Ring|Little)/u.test(bone) &&
        shapes.length > 0,
    )
    .map(([bone]) => bone as AutoMovieHumanoidBone);
  assert(rightBones.length > 0 && leftBones.length > 0);
  const cameraSolids = compiler.model.product(cameraDeclaration, { type: "solids" });
  assert(cameraSolids.success);
  const allCameraShapes: IAutoMoviePhysicalShape[] = Object.values(cameraSolids.value).flat();
  const rod: IAutoMoviePhysicalShape | undefined = allCameraShapes.find(
    (shape) => shape.id === "grip",
  );
  const shell: IAutoMoviePhysicalShape | undefined = allCameraShapes.find(
    (shape) => shape.id === "body",
  );
  assert(rod && shell?.kind === "box" && shell.transform);
  const half = shell.halfExtents;
  const centre = shell.transform.position;
  // The supporting hand meets the outer lower front corner of the case.
  const support: IAutoMoviePhysicalShape = {
    ...shell,
    transform: {
      ...shell.transform,
      position: {
        x: centre.x + (3 * half.x) / 4,
        y: centre.y - (3 * half.y) / 4,
        z: centre.z + half.z / 2,
      },
    },
    halfExtents: { x: half.x / 4, y: half.y / 4, z: half.z / 2 },
  };
  const skin: number = AutoMovieGeometryFilmToleranceOperations.FILM_SELF;
  return (seconds: number): void => {
    const screen = performance.prop("camera", { filmSecond: seconds }, "screen");
    assert(screen.success);
    const sample = performance.read({ filmSecond: seconds });
    assert(sample.success);
    const head: IAutoMovieRigidTransform = jointFrame(sample.value, "fay", nose.bone);
    assert(
      AutoMovieGeometryVector3.distance(
        screen.value.position,
        AutoMovieGeometryVector3.add(
          head.position,
          AutoMovieGeometryQuaternion.rotateVector(head.rotation, nose.point),
        ),
      ) <= skin,
      "the viewfinder reaches the nose bridge",
    );
    const instant: IAutoMoviePerformanceReader.IInstant = { filmSecond: seconds };
    const gripGap = compiler.motion.audit.rigidGap(performance, {
      subject: "fay",
      bones: rightBones,
      prop: "camera",
      shape: rod,
      instant,
    });
    assert(gripGap.success);
    const supportGap = compiler.motion.audit.rigidGap(performance, {
      subject: "fay",
      bones: leftBones,
      prop: "camera",
      shape: support,
      instant,
    });
    assert(supportGap.success);
    const rightOpposite = compiler.motion.audit.rigidGap(performance, {
      subject: "fay",
      bones: rightBones,
      prop: "camera",
      shape: support,
      instant,
    });
    assert(rightOpposite.success);
    const leftOpposite = compiler.motion.audit.rigidGap(performance, {
      subject: "fay",
      bones: leftBones,
      prop: "camera",
      shape: rod,
      instant,
    });
    assert(leftOpposite.success);
    assert(Math.abs(gripGap.value) <= skin, "the right hand closes on the grip rod");
    assert(Math.abs(supportGap.value) <= skin, "the left hand braces the outer underside");
    assert(
      Math.min(rightOpposite.value, leftOpposite.value) > skin,
      "both hands miss the opposite contact site",
    );
  };
}

function humanOf(
  source: PlaygroundPerformance.IBuilt["source"],
  subject: string,
): IAutoMovieHumanInput {
  const actor = source.performers.find(({ id }) => id === subject);
  assert.ok(
    actor &&
      actor.source.type === "spawn" &&
      typeof actor.source.subject !== "string" &&
      actor.source.subject.type === "human",
    `the staged portrait subject ${subject} is present`,
  );
  return actor.source.subject;
}

function jointFrame(
  sample: IAutoMoviePerformanceReader.ISample,
  subject: string,
  bone: string,
): IAutoMovieRigidTransform {
  const actor = sample.performers.find(({ id }) => id === subject);
  assert(actor, `${subject} is missing from the sample`);
  const frame = actor.frames.find(
    (entry) =>
      entry.type === "joint" &&
      entry.performer === subject &&
      entry.path.length === 1 &&
      entry.path[0] === bone,
  );
  assert(frame, `${subject} supplies joint frame ${bone}`);
  return { position: frame.world.translation, rotation: frame.world.rotation };
}
