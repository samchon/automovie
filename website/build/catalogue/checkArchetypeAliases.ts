import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import {
  AutoMovieArchetypeBicycle,
  AutoMovieArchetypeBoat,
  AutoMovieArchetypeCamera,
  AutoMovieArchetypeCar,
  AutoMovieArchetypeCarriage,
  AutoMovieArchetypeChariot,
  AutoMovieArchetypeDinghy,
  AutoMovieArchetypeDiscus,
  AutoMovieArchetypeHammerThrow,
  AutoMovieArchetypeHorseCart,
  AutoMovieArchetypeJavelin,
  AutoMovieArchetypeKayak,
  AutoMovieArchetypeLimber,
  AutoMovieArchetypeMotorcycle,
  AutoMovieArchetypeOvalBall,
  AutoMovieArchetypePhone,
  AutoMovieArchetypePuck,
  AutoMovieArchetypeQuadruped,
  AutoMovieArchetypeRemote,
  AutoMovieArchetypeRickshaw,
  AutoMovieArchetypeShoppingTrolley,
  AutoMovieArchetypeShot,
  AutoMovieArchetypeShuttlecock,
  AutoMovieArchetypeSphericalBall,
  AutoMovieArchetypeTablet,
  AutoMovieArchetypeWagon,
  AutoMovieArchetypeWheelbarrow,
} from "@automovie/archetypes";
import * as archetypes from "@automovie/archetypes";

import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionHumanPartKeepClear,
  IAutoMovieMotionTrajectory,
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { compileFunction } from "node:vm";
import ts from "typescript";

import {
  ArchetypeRegistry,
  PlaygroundAddress,
  SCENES,
  SCENES_BLADES,
  SCENES_PARTNER,
  formatSceneChain,
  SceneArchetype,
  SceneBuild,
  sceneTrajectoryBuilder,
} from "@automovie/gallery";
import type { IPlaygroundComposition } from "@automovie/gallery";
import {
  playgroundLeggedMove,
  PlaygroundObjects,
  playgroundVehicleTrajectory,
  SceneStatus,
} from "@automovie/gallery/compute";
import { GalleryAddress } from "../../src/gallery/GalleryAddress";
import { GalleryArchetype } from "../../src/gallery/package/GalleryArchetype";
import { GalleryCatalogue } from "../../src/gallery/package/GalleryCatalogue";
import { SceneChainNames } from "../../src/scenes/package/SceneChainNames";

/** A version-three composition naming dispatcher producers for round-trip checks. */
const SAVED_COMPOSITION: IPlaygroundComposition = {
  version: 3,
  seed: "saved-link",
  performers: [],
  mutuals: [],
  objects: [
    {
      subject: "lens-fixture",
      producer: "createDevice",
      kind: "camera",
      seed: 7,
      x: 1,
      y: 0.8,
      z: 2,
      yaw: 90,
    },
    {
      subject: "edit-laptop",
      producer: "createKeyboard",
      kind: "laptop",
      seed: 7,
      x: -1,
      y: 1,
      z: 1,
      yaw: 180,
      fixed: true,
    },
    {
      subject: "saved-phone",
      producer: "createDevice",
      kind: "phone",
      params: { width: 0.071, height: 0.151, thickness: 0.008 },
      x: 0,
      y: 0.9,
      z: 0,
      yaw: 0,
    },
  ],
};

/** Check the site's saved links, seeded animal samples and restored objects. */
export function checkArchetypeAliases(): void {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    checkArchetypeAliasesWithCompiler(compiler);
  } finally {
    compiler.close();
  }
}

function checkArchetypeAliasesWithCompiler(compiler: AutoMovieCompiler): void {
  function checkedArchetype(request: Parameters<typeof GalleryArchetype.build>[0]): GalleryCatalogue.Model {
    const built: ReturnType<typeof GalleryArchetype.build> = GalleryArchetype.build(request);
    assert(built.success, request.subject);
    return built.value.archetype;
  }
  const families: readonly ArchetypeRegistry.IFamily[] =
    ArchetypeRegistry.families();
  const registeredRoots: ArchetypeRegistry.IFactory[] = families.flatMap(
    (family: ArchetypeRegistry.IFamily): readonly ArchetypeRegistry.IFactory[] =>
      family.factories,
  );
  assert.deepEqual(
    ArchetypeRegistry.rootIds(),
    registeredRoots.map((root: ArchetypeRegistry.IFactory): string => root.id),
  );
  for (const root of registeredRoots)
    assert.deepEqual(ArchetypeRegistry.get(root.id), root);
  const boat: ArchetypeRegistry.IFactory | undefined =
    ArchetypeRegistry.get("createBoat");
  assert.ok(boat);
  boat.id = "modified";
  assert.equal(ArchetypeRegistry.get("createBoat")?.id, "createBoat");
  assert.equal(ArchetypeRegistry.get("createCar.toString"), undefined);
  assert.equal(ArchetypeRegistry.get("constructor"), undefined);
  assert.equal(sceneTrajectoryBuilder(SceneBuild.car("car", "sedan", 0, 0)), "AutoMovieMotionVehicle.drive");
  assert.equal(
    ArchetypeRegistry.get("createBoat.rowboat")?.expression,
    "archetypes.AutoMovieArchetypeRowboat.create",
  );
  assert.throws(
    () => sceneTrajectoryBuilder(SceneBuild.object("bad", "constructor", undefined, 0, 0)),
    /"constructor" does not supply a vehicle trajectory\./,
  );
  const bench: IPlaygroundComposition.IObject = {
    subject: "bench",
    producer: "createSeat",
    kind: "bench",
    params: { places: 2, mass: 20, seatWidth: 0.61 },
    x: 0,
    z: 0,
    yaw: 0,
    trajectory: { legs: [{ kind: "straight", length: 1 }], cruise: 1 },
  };
  const seat: SceneArchetype.Model = SceneArchetype.model(bench, undefined, compiler);
  const trajectory = playgroundVehicleTrajectory(bench, seat);
  assert.equal(trajectory.success, false);
  if (trajectory.success) throw new Error("A stationary bench accepted a vehicle trajectory");
  assert.equal(trajectory.value, null);
  assert.equal(trajectory.errors[0]?.path, "trajectory.producer");
  assert.equal(trajectory.errors[0]?.location?.subject, bench.subject);

  const catalogue = GalleryCatalogue.catalogue();
  const listed = catalogue.groups.flatMap((group) =>
    group.subjects.map((subject) => subject.id),
  );
  assert(listed.length >= 374, "the gallery preserves its visible root IDs");
  const aliases: readonly NonNullable<typeof catalogue.aliases>[number][] =
    catalogue.aliases ?? [];
  assert.equal(aliases.length, 34, "the gallery preserves dispatcher aliases");
  assert.equal(listed.filter((id) => id === "createGolfTee").length, 1);
  for (const id of ["createWheelHub", "createServiceWheel", "createWheelFastener", "createLugWrench", "createServiceJack"])
    assert.equal(listed.filter((subject) => subject === id).length, 1, id);
  const wheelService = SCENES.find(({ id }) => id === "wheel-service")?.composition;
  assert(wheelService, "the public scene includes the stock service rig");
  const sharedWheel = PlaygroundAddress.decode(PlaygroundAddress.encode(wheelService));
  assert(sharedWheel);
  const wheelProps = PlaygroundObjects.props(sharedWheel.objects!, sharedWheel.performers, {}, undefined, undefined, compiler);
  assert(wheelProps.success);
  const installedWheel = wheelProps.value.props?.find(({ id }) => id === "wheel");
  assert(installedWheel?.mounted);
  assert.equal(installedWheel.mounted.prop, "hub");
  assert.equal(installedWheel.mounted.point, "mount");
  assert.match(
    formatSceneChain(sharedWheel, SceneChainNames.read(sharedWheel)),
    /mounted: \{\s*prop: "hub",\s*point: "mount",/,
  );
  assert.equal(listed.filter((id) => id === "createCar").length, 1);
  assert.equal(listed.filter((id) => id === "createBicycle").length, 1);
  assert.equal(listed.filter((id) => id === "createMotorcycle").length, 1);
  assert.equal(listed.filter((id) => id === "createDinghy").length, 1);
  assert.equal(listed.filter((id) => id === "createKayak").length, 1);
  assert.equal(listed.filter((id) => id === "createPhone").length, 1);
  assert.equal(listed.filter((id) => id === "createCamera").length, 1);
  assert.equal(listed.filter((id) => id === "createRemote").length, 1);
  assert.equal(listed.filter((id) => id === "createTablet").length, 1);
  // v0.4.3 saved these IDs; the namespace owners must keep resolving them by name.
  for (const [id, expression] of [
    ["createBowlingPin", "archetypes.AutoMovieArchetypeBowlingPin.create"],
    ["createCymbal", "archetypes.AutoMovieArchetypeInstrument.createCymbal"],
    [
      "createDrumstick",
      "archetypes.AutoMovieArchetypeInstrument.createDrumstick",
    ],
    [
      "createViolinBow",
      "archetypes.AutoMovieArchetypeInstrument.createViolinBow",
    ],
    [
      "createRailPlatform",
      "archetypes.AutoMovieArchetypeRailCarriage.createPlatform",
    ],
  ] as const) {
    assert.equal(ArchetypeRegistry.get(id)?.expression, expression);
    assert.equal(listed.filter((listedId) => listedId === id).length, 1);
  }
  assert.equal(
    ArchetypeRegistry.get("createScenicContainer")?.expression,
    "archetypes.AutoMovieArchetypeScenicContainer.create",
  );
  assert(
    catalogue.groups
      .find((group) => group.name === "vehicles")!
      .subjects.some((subject) => subject.id === "createCar"),
  );
  const vehicleSubjects: readonly string[] = catalogue.groups
    .find((group) => group.name === "vehicles")!
    .subjects.map((subject) => subject.id);
  assert(vehicleSubjects.includes("createBicycle"));
  assert(vehicleSubjects.includes("createMotorcycle"));
  const factories: string[] = ArchetypeRegistry.factoryIds();
  assert(factories.length >= 602, "the registry preserves its nested IDs");
  assert.equal(new Set(factories).size, factories.length);
  const roots: string[] = ArchetypeRegistry.rootIds();
  assert.deepEqual(
    [...listed, ...aliases.map(({ id }) => id)].sort(),
    [...roots].sort(),
    "every root is a visible subject or a dispatcher alias, and only one",
  );
  assert.equal(new Set(roots).size, roots.length);
  assert.equal(Object.hasOwn(archetypes, "createCar"), false);
  assert.equal(Object.hasOwn(archetypes, "createBicycle"), false);
  assert.equal(Object.hasOwn(archetypes, "createMotorcycle"), false);
  assert.equal(Object.hasOwn(archetypes, "createBoat"), false);
  assert.equal(Object.hasOwn(archetypes, "createDinghy"), false);
  assert.equal(Object.hasOwn(archetypes, "createKayak"), false);
  assert.equal(Object.hasOwn(archetypes, "createPhone"), false);
  assert.equal(Object.hasOwn(archetypes, "createCamera"), false);
  assert.equal(Object.hasOwn(archetypes, "createRemote"), false);
  assert.equal(Object.hasOwn(archetypes, "createTablet"), false);
  assert.equal(Object.hasOwn(archetypes, "createCarriage"), false);
  assert.equal(Object.hasOwn(archetypes, "createChariot"), false);
  assert.equal(Object.hasOwn(archetypes, "createHorseCart"), false);
  assert.equal(Object.hasOwn(archetypes, "createLimber"), false);
  assert.equal(Object.hasOwn(archetypes, "createRickshaw"), false);
  assert.equal(Object.hasOwn(archetypes, "createShoppingTrolley"), false);
  assert.equal(Object.hasOwn(archetypes, "createWagon"), false);
  assert.equal(Object.hasOwn(archetypes, "createWheelbarrow"), false);
  assert.equal(Object.hasOwn(archetypes, "createDiscus"), false);
  assert.equal(Object.hasOwn(archetypes, "createHammerThrow"), false);
  assert.equal(Object.hasOwn(archetypes, "createJavelin"), false);
  assert.equal(Object.hasOwn(archetypes, "createOvalBall"), false);
  assert.equal(Object.hasOwn(archetypes, "createPuck"), false);
  assert.equal(Object.hasOwn(archetypes, "createShot"), false);
  assert.equal(Object.hasOwn(archetypes, "createShuttlecock"), false);
  assert.equal(Object.hasOwn(archetypes, "createSphericalBall"), false);
  assert.equal(
    ArchetypeRegistry.get("createCar")?.call,
    AutoMovieArchetypeCar.create,
  );
  assert.equal(
    ArchetypeRegistry.get("createCar")?.expression,
    "archetypes.AutoMovieArchetypeCar.create",
  );
  assert.deepEqual(ArchetypeRegistry.get("createCar")?.variant, {
    key: "kind",
    values: AutoMovieArchetypeCar.KINDS,
  });
  assert.equal(
    ArchetypeRegistry.get("createBicycle")?.call,
    AutoMovieArchetypeBicycle.create,
  );
  assert.equal(
    ArchetypeRegistry.get("createBicycle")?.expression,
    "archetypes.AutoMovieArchetypeBicycle.create",
  );
  assert.deepEqual(ArchetypeRegistry.get("createBicycle")?.variant, {
    key: "",
    values: [],
  });
  assert.equal(
    ArchetypeRegistry.get("createMotorcycle")?.call,
    AutoMovieArchetypeMotorcycle.create,
  );
  for (const [id, owner, create] of [
    [
      "createCarriage",
      "AutoMovieArchetypeCarriage",
      AutoMovieArchetypeCarriage.create,
    ],
    [
      "createChariot",
      "AutoMovieArchetypeChariot",
      AutoMovieArchetypeChariot.create,
    ],
    [
      "createHorseCart",
      "AutoMovieArchetypeHorseCart",
      AutoMovieArchetypeHorseCart.create,
    ],
    [
      "createLimber",
      "AutoMovieArchetypeLimber",
      AutoMovieArchetypeLimber.create,
    ],
    [
      "createRickshaw",
      "AutoMovieArchetypeRickshaw",
      AutoMovieArchetypeRickshaw.create,
    ],
    [
      "createShoppingTrolley",
      "AutoMovieArchetypeShoppingTrolley",
      AutoMovieArchetypeShoppingTrolley.create,
    ],
    ["createWagon", "AutoMovieArchetypeWagon", AutoMovieArchetypeWagon.create],
    [
      "createWheelbarrow",
      "AutoMovieArchetypeWheelbarrow",
      AutoMovieArchetypeWheelbarrow.create,
    ],
  ] as const) {
    assert.equal(ArchetypeRegistry.get(id)?.call, create);
    assert.equal(
      ArchetypeRegistry.get(id)?.expression,
      "archetypes." + owner + ".create",
    );
    assert.equal(listed.filter((listedId) => listedId === id).length, 1);
  }
  for (const id of [
    "createCart",
    "createBoat", "createCanoe", "createCanoePaddle", "createDinghy",
    "createKayak", "createKayakPaddle", "createPullingBoat", "createRowboat",
    "createScenicShip",
  ]) assert(roots.includes(id), id);
  assert.equal(
    ArchetypeRegistry.get("createMotorcycle")?.expression,
    "archetypes.AutoMovieArchetypeMotorcycle.create",
  );
  assert.deepEqual(ArchetypeRegistry.get("createMotorcycle")?.variant, {
    key: "kind",
    values: AutoMovieArchetypeMotorcycle.KINDS,
  });
  assert.equal(
    ArchetypeRegistry.get("createBoat")?.call,
    AutoMovieArchetypeBoat.create,
  );
  assert.equal(
    ArchetypeRegistry.get("createBoat")?.expression,
    "archetypes.AutoMovieArchetypeBoat.create",
  );
  assert.deepEqual(ArchetypeRegistry.get("createBoat")?.variant, {
    key: "kind",
    values: AutoMovieArchetypeBoat.KINDS,
  });
  assert.equal(
    ArchetypeRegistry.get("createDinghy")?.call,
    AutoMovieArchetypeDinghy.create,
  );
  assert.equal(
    ArchetypeRegistry.get("createDinghy")?.expression,
    "archetypes.AutoMovieArchetypeDinghy.create",
  );
  assert.deepEqual(ArchetypeRegistry.get("createDinghy")?.variant, {
    key: "",
    values: [],
  });
  assert.equal(
    ArchetypeRegistry.get("createKayak")?.call,
    AutoMovieArchetypeKayak.create,
  );
  assert.equal(
    ArchetypeRegistry.get("createKayak")?.expression,
    "archetypes.AutoMovieArchetypeKayak.create",
  );
  assert.deepEqual(ArchetypeRegistry.get("createKayak")?.variant, {
    key: "",
    values: [],
  });
  for (const [id, kind, ownerName, create] of [
    [
      "createPhone",
      "phone",
      "AutoMovieArchetypePhone",
      AutoMovieArchetypePhone.create,
    ],
    [
      "createCamera",
      "camera",
      "AutoMovieArchetypeCamera",
      AutoMovieArchetypeCamera.create,
    ],
    [
      "createRemote",
      "remote",
      "AutoMovieArchetypeRemote",
      AutoMovieArchetypeRemote.create,
    ],
    [
      "createTablet",
      "tablet",
      "AutoMovieArchetypeTablet",
      AutoMovieArchetypeTablet.create,
    ],
  ] as const) {
    assert.equal(ArchetypeRegistry.get(id)?.call, create);
    assert.equal(
      ArchetypeRegistry.get(id)?.expression,
      `archetypes.${ownerName}.create`,
    );
    assert.deepEqual(ArchetypeRegistry.get(id)?.variant, {
      key: "",
      values: [],
    });
    assert.equal(ArchetypeRegistry.get(`createDevice.${kind}`)?.call, create);
  }
  assert.equal(
    new Set(listed).size,
    listed.length,
    "every displayed producer has exactly one catalogue entry",
  );
  // The authored figures of the gallery's parked sedan, in SI units and degrees.
  const sedanParams = {
    drive: "left",
    model: "corolla",
    height: 1.445,
    mass: 1360,
    wheelDiameter: 0.632,
    frontOverhang: 0.9,
    steeringRatio: 16,
    lockTurns: 2.4,
    bootSwing: 90,
    steeringDiameter: 0.37,
    steeringAngle: 22,
    pedalTravel: 0.05,
    bonnetSwing: 52,
    recline: 28,
    bumpTravel: 0.075,
    droopTravel: 0.08,
    seatHeight: 0.28,
    pedalPlane: 60,
    seatAft: 0.85,
    hipAboveSeat: 0.0975,
  } as const;
  const savedCar: IPlaygroundComposition = {
    version: 3,
    seed: "saved-car",
    performers: [],
    mutuals: [],
    objects: [
      {
        subject: "car",
        producer: "createCar",
        kind: "sedan",
        params: sedanParams,
        seed: 3,
        x: 0,
        z: 0,
        yaw: 0,
      },
    ],
  };
  assert.deepEqual(SceneStatus.lacks(savedCar), []);
  const stockSedan = compileDeclaration(
    AutoMovieArchetypeCar.create({ location: CHECK_LOCATION, id: "car", kind: "sedan", ...sedanParams }, 3),
    compiler,
  );
  assert.deepEqual(
    modelSnapshot(SceneArchetype.model(savedCar.objects![0]!, undefined, compiler)),
    stockSedan,
  );
  const savedCarCode: string = formatSceneChain(
    savedCar,
    SceneChainNames.read(savedCar),
  );
  assert.match(savedCarCode, /archetypes\.AutoMovieArchetypeCar\.create\(/);
  assert.doesNotMatch(savedCarCode, /archetypes\.createCar\(/);
  const bicycleParams = {
    wheelDiameter: 0.687,
    headAngle: 72.5,
    forkOffset: 0.0475,
    bottomBracket: 0.275,
    crank: 0.1725,
    stance: 0.16,
    saddleHeight: 0.71,
    seatAngle: 73,
    saddleWidth: 0.145,
    reach: 0.52,
    handlebarWidth: 0.42,
    gripDiameter: 0.023,
    mass: 11,
    chainstay: 0.42,
    saddleLength: 0.27,
    pedalWidth: 0.09,
    pedalDepth: 0.08,
    lean: 35,
    gears: [{ chainring: 34, sprocket: 17 }],
  } as const;
  const motorcycleParams = {
    seatWidth: 0.3,
    seatDepth: 0.35,
    gripDiameter: 0.022225,
    forkRise: 0.2,
    forkBack: 0.3,
    pegRadius: 0.012,
    footrestHeight: 0.34,
  } as const;
  const dinghyParams = { mass: 82 } as const;
  const savedVehicles: IPlaygroundComposition = {
    version: 3,
    seed: "saved-vehicles",
    performers: [],
    mutuals: [],
    objects: [
      {
        subject: "bicycle",
        producer: "createBicycle",
        params: bicycleParams,
        seed: 3,
        x: -1,
        z: 0,
        yaw: 0,
      },
      {
        subject: "motorcycle",
        producer: "createMotorcycle",
        kind: "motorcycle",
        params: motorcycleParams,
        seed: 5,
        x: 1,
        z: 0,
        yaw: 0,
      },
      {
        subject: "rowboat",
        producer: "createBoat",
        kind: "rowboat",
        seed: 7,
        x: 0,
        z: 2,
        yaw: 0,
      },
      {
        subject: "dinghy",
        producer: "createDinghy",
        params: dinghyParams,
        seed: 7,
        x: 0,
        z: 4,
        yaw: 0,
      },
      {
        subject: "kayak",
        producer: "createKayak",
        seed: 7,
        x: 0,
        z: 6,
        yaw: 0,
      },
    ],
  };
  assert.deepEqual(SceneStatus.lacks(savedVehicles), []);
  const bicycle = compileDeclaration(
    AutoMovieArchetypeBicycle.create({ location: CHECK_LOCATION, id: "bicycle", ...bicycleParams }, 3),
    compiler,
  );
  assert.deepEqual(modelSnapshot(SceneArchetype.model(savedVehicles.objects![0]!, undefined, compiler)), bicycle);
  const motorcycle = compileDeclaration(
    AutoMovieArchetypeMotorcycle.create(
      { location: CHECK_LOCATION, id: "motorcycle", kind: "motorcycle", ...motorcycleParams },
      5,
    ),
    compiler,
  );
  assert.deepEqual(
    modelSnapshot(SceneArchetype.model(savedVehicles.objects![1]!, undefined, compiler)),
    motorcycle,
  );
  for (const [index, declaration] of [
    [2, AutoMovieArchetypeBoat.create({ location: CHECK_LOCATION, id: "boat", kind: "rowboat" }, 7)],
    [3, AutoMovieArchetypeDinghy.create({ location: CHECK_LOCATION, id: "dinghy", ...dinghyParams }, 7)],
    [4, AutoMovieArchetypeKayak.create({ location: CHECK_LOCATION, id: "kayak" }, 7)],
  ] as const) {
    assert.deepEqual(
      modelSnapshot(SceneArchetype.model(savedVehicles.objects![index]!, undefined, compiler)),
      compileDeclaration(declaration, compiler),
    );
  }
  const savedVehiclesCode: string = formatSceneChain(
    savedVehicles,
    SceneChainNames.read(savedVehicles),
  );
  assert.match(
    savedVehiclesCode,
    /archetypes\.AutoMovieArchetypeBicycle\.create\(/,
  );
  assert.match(
    savedVehiclesCode,
    /archetypes\.AutoMovieArchetypeMotorcycle\.create\(/,
  );
  assert.match(
    savedVehiclesCode,
    /archetypes\.AutoMovieArchetypeBoat\.create\(/,
  );
  assert.match(
    savedVehiclesCode,
    /archetypes\.AutoMovieArchetypeDinghy\.create\(/,
  );
  assert.match(
    savedVehiclesCode,
    /archetypes\.AutoMovieArchetypeKayak\.create\(/,
  );
  const savedDevices: IPlaygroundComposition = {
    version: 3,
    seed: "saved-devices",
    performers: [],
    mutuals: [],
    objects: [
      {
        subject: "phone",
        producer: "createPhone",
        seed: 11,
        x: 0,
        z: 0,
        yaw: 0,
      },
      {
        subject: "camera",
        producer: "createCamera",
        seed: 12,
        x: 1,
        z: 0,
        yaw: 0,
      },
      {
        subject: "remote",
        producer: "createRemote",
        seed: 13,
        x: 2,
        z: 0,
        yaw: 0,
      },
      {
        subject: "tablet",
        producer: "createTablet",
        seed: 14,
        x: 3,
        z: 0,
        yaw: 0,
      },
    ],
  };
  assert.deepEqual(SceneStatus.lacks(savedDevices), []);
  for (const [index, declaration] of [
    [0, AutoMovieArchetypePhone.create({ location: CHECK_LOCATION, id: "phone" }, 11)],
    [1, AutoMovieArchetypeCamera.create({ location: CHECK_LOCATION, id: "camera" }, 12)],
    [2, AutoMovieArchetypeRemote.create({ location: CHECK_LOCATION, id: "remote" }, 13)],
    [3, AutoMovieArchetypeTablet.create({ location: CHECK_LOCATION, id: "tablet" }, 14)],
  ] as const) {
    assert.deepEqual(
      modelSnapshot(SceneArchetype.model(savedDevices.objects![index]!, undefined, compiler)),
      compileDeclaration(declaration, compiler),
    );
  }
  const savedDevicesCode: string = formatSceneChain(
    savedDevices,
    SceneChainNames.read(savedDevices),
  );
  for (const owner of [
    "AutoMovieArchetypePhone",
    "AutoMovieArchetypeCamera",
    "AutoMovieArchetypeRemote",
    "AutoMovieArchetypeTablet",
  ])
    assert.match(
      savedDevicesCode,
      new RegExp(`archetypes\\.${owner}\\.create\\(`),
    );
  const aliased = new Set(aliases.map((alias) => alias.id));
  assert(aliased.has("createBoat"));
  assert(
    listed.every((id) => !aliased.has(id)),
    "no saved dispatcher is also listed beside its named forms",
  );
  const animals = {
    horse: "createHorse",
    pony: "createPony",
    donkey: "createDonkey",
    mule: "createMule",
    dog: "createDog",
    cat: "createCat",
    ox: "createOx",
    camel: "createCamel",
    deer: "createDeer",
  } as const;
  const devices = [
    ["createDevice", "phone", "createPhone"],
    ["createDevice", "camera", "createCamera"],
    ["createDevice", "remote", "createRemote"],
    ["createDevice", "tablet", "createTablet"],
    ["createDevice", "walkieTalkie", "createRadio"],
    ["createKeyboard", "keyboard", "createDesktopKeyboard"],
    ["createKeyboard", "laptop", "createLaptop"],
  ] as const;
  for (const [legacy, variant, subject] of [
    ...Object.entries(animals).map(
      ([kind, id]) => ["createQuadruped", kind, id] as const,
    ),
    ...devices,
  ]) {
    assert.deepEqual(
      listed.filter((id) => id === subject),
      [subject],
    );
    assert(!listed.includes(legacy));
    assert.equal(typeof GalleryCatalogue.producer(legacy)?.call, "function");
    const request = GalleryAddress.decode(
      `?subject=${legacy}&variant=${variant}&seed=7&affordances=0&move.hinge=63`,
      catalogue,
    );
    assert.deepEqual(request, {
      subject,
      variant: "",
      seed: 7,
      state: { hinge: 63 },
      affordances: false,
    });
    assert.equal(
      new URLSearchParams(GalleryAddress.encode(request)).get("subject"),
      subject,
    );
  }
  assert.equal(
    GalleryAddress.decode("?subject=createQuadruped", catalogue).subject,
    "createHorse",
  );
  assert.equal(
    GalleryAddress.decode("?subject=createDoor&variant=hinged", catalogue)
      .variant,
    "hinged",
  );
  assert(
    Object.is(
      GalleryCatalogue.producer("createQuadruped")?.call,
      AutoMovieArchetypeQuadruped.create,
    ),
  );
  for (const subject of ["createQuadruped", "createFoal", ...Object.values(animals)])
    assert(GalleryCatalogue.producer(subject), subject);
  for (const subject of ["createBird", "createFish", "createSnake", "createInsect", "createFlower", "createGrass", "createShrub"])
    assert(GalleryCatalogue.producer(subject), subject);
  const quadruped = ArchetypeRegistry.get("createQuadruped");
  assert(quadruped);
  const invalid = ArchetypeRegistry.construct(quadruped, { kind: "bird" }, undefined, compiler);
  assert(!invalid.success && invalid.value === null);
  assert(invalid.errors.some((finding) => finding.path === "kind" && finding.value === "bird"));

  const ballAlias = aliases.find((alias) => alias.id === "createBall");
  assert(ballAlias, "createBall preserves its saved dispatcher route");
  const basketball: ArchetypeRegistry.IFactory | undefined =
    ArchetypeRegistry.get("createBall.basketball");
  assert.equal(
    basketball?.expression,
    "archetypes.AutoMovieArchetypeSphericalBall.create",
  );
  assert.deepEqual(basketball?.variant, {
    key: "kind",
    values: AutoMovieArchetypeSphericalBall.KINDS,
  });
  const savedBasketball = GalleryAddress.decode(
    "?subject=createBall&variant=basketball&seed=7",
    catalogue,
  );
  assert.equal(savedBasketball.subject, "createSphericalBall");
  assert.equal(savedBasketball.variant, "basketball");
  assert.deepEqual(
    ballAlias.variants.map((variant) => variant.id),
    [
      "football",
      "futsal",
      "basketball",
      "volleyball",
      "handball",
      "tennis",
      "tableTennis",
      "padel",
      "squash",
      "baseball",
      "softball",
      "golf",
      "cricket",
      "bowling",
      "pool",
      "rugby",
      "americanFootball",
      "fieldHockey",
      "lacrosse",
      "puck",
    ],
  );

  const cartAlias = aliases.find((alias) => alias.id === "createCart");
  assert(cartAlias, "createCart preserves its saved dispatcher route");
  assert.deepEqual(
    cartAlias.variants.map((variant) => variant.id),
    [
      "trolley",
      "wheelbarrow",
      "cart",
      "rickshaw",
      "chariot",
      "limber",
      "wagon",
      "carriage",
    ],
  );
  const sportProjectileOwners = [
    [
      "createDiscus",
      "AutoMovieArchetypeDiscus",
      AutoMovieArchetypeDiscus.create,
    ],
    [
      "createHammerThrow",
      "AutoMovieArchetypeHammerThrow",
      AutoMovieArchetypeHammerThrow.create,
    ],
    [
      "createJavelin",
      "AutoMovieArchetypeJavelin",
      AutoMovieArchetypeJavelin.create,
    ],
    [
      "createOvalBall",
      "AutoMovieArchetypeOvalBall",
      AutoMovieArchetypeOvalBall.create,
    ],
    ["createPuck", "AutoMovieArchetypePuck", AutoMovieArchetypePuck.create],
    ["createShot", "AutoMovieArchetypeShot", AutoMovieArchetypeShot.create],
    [
      "createShuttlecock",
      "AutoMovieArchetypeShuttlecock",
      AutoMovieArchetypeShuttlecock.create,
    ],
    [
      "createSphericalBall",
      "AutoMovieArchetypeSphericalBall",
      AutoMovieArchetypeSphericalBall.create,
    ],
  ] as const;
  for (const [id, owner, create] of sportProjectileOwners) {
    assert.equal(ArchetypeRegistry.get(id)?.call, create);
    assert.equal(
      ArchetypeRegistry.get(id)?.expression,
      "archetypes." + owner + ".create",
    );
    assert.equal(listed.filter((listedId) => listedId === id).length, 1);
  }
  for (const legacy of [
    "createInstrument",
    "createGoal",
    "createStick",
    "createClub",
    "createBall",
    "createTool",
    "createLongTool",
    "createCareItem",
    "createStationery",
    "createWearable",
    "createSmoking",
    "createAppliance",
    "createMachine",
    "createSanitary",
    "createStreetFixture",
    "createObstacle",
    "createMobilityAid",
    "createBed",
    "createStorage",
    "createVessel",
    "createTray",
    "createLight",
    "createScenicContainer",
    "createCart",
    "createBoat",
    "createStageWeaponProp",
    "createStageBladeProp",
    "createBow",
    "createHolster",
    "createProjectile",
    "createArmour",
  ]) {
    const alias = catalogue.aliases?.find((item) => item.id === legacy);
    assert(alias, `${legacy} has a gallery alias`);
    assert(
      !listed.includes(legacy),
      `${legacy} is represented by its named forms`,
    );
    assert.deepEqual(
      alias.variants.map((item) => item.id),
      GalleryCatalogue.variants(GalleryCatalogue.producer(legacy)!).list,
    );
    for (const replacement of alias.variants) {
      const request = GalleryAddress.decode(
        `?subject=${legacy}&variant=${replacement.id}&seed=7&affordances=0`,
        catalogue,
      );
      assert.equal(request.subject, replacement.subject);
      assert.equal(request.variant, replacement.variant);
      assert.equal(request.seed, 7);
      assert.equal(request.affordances, false);
      const original: GalleryCatalogue.Model = checkedArchetype({
        ...request,
        subject: legacy,
        variant: replacement.id,
      });
      const named: GalleryCatalogue.Model = checkedArchetype(request);
      const label = `${legacy}/${replacement.id}`;
      // A named form keeps the legacy geometry and every legacy affordance; it
      // may add affordances, as the cargo pod adds its mount.
      const { affordances, ...model } = modelSnapshot(named);
      const { affordances: originalContacts, ...originalModel } = modelSnapshot(original);
      assert.deepEqual(model, originalModel, `${label} retains its geometry`);
      for (const contact of originalContacts ?? [])
        assert.deepEqual(
          affordances?.find((each: GalleryCatalogue.Model["affordances"][number]): boolean => each.id === contact.id),
          contact,
          `${label} retains its ${contact.id} affordance`,
        );
      assert.deepEqual(
        named.dimensions,
        original.dimensions,
        `${label} seeded dimensions`,
      );
    }
  }

  for (const [legacy, kind, subject, variant] of [
    ["createClub", "bat", "createBaseballBat", ""],
    ["createGoal", "iceHockeyGoal", "createFieldGoal", "iceHockeyGoal"],
    ["createBall", "americanFootball", "createOvalBall", "americanFootball"],
    ["createStationery", "paper", "createPaper", "sheet"],
    ["createStationery", "map", "createPaper", "foldedMap"],
  ] as const) {
    const oldRequest = {
      subject: legacy,
      variant: kind,
      seed: 7,
      state: {},
      affordances: true,
    };
    const request = GalleryAddress.decode(
      GalleryAddress.encode(oldRequest),
      catalogue,
    );
    assert.deepEqual(request, { ...oldRequest, subject, variant });
    assert.deepEqual(
      modelSnapshot(checkedArchetype(request)),
      modelSnapshot(checkedArchetype(oldRequest)),
      `${legacy}/${kind} retains its displayed geometry`,
    );
  }
  assert(
    catalogue.groups
      .find((group) => group.name === "sport")!
      .subjects.some((subject) => subject.id === "createBaseballBat"),
  );
  const paper = {
    subject: "map",
    producer: "createPaper",
    kind: "foldedMap",
    seed: 7,
    x: 0,
    z: 0,
    yaw: 0,
  };
  assert.deepEqual(
    modelSnapshot(SceneArchetype.model(paper, undefined, compiler)),
    modelSnapshot(
      SceneArchetype.model({
        ...paper,
        producer: "createStationery",
        kind: "map",
      }, undefined, compiler),
    ),
  );
  const mapScene: IPlaygroundComposition = {
    version: 3,
    seed: "map",
    performers: [],
    mutuals: [],
    objects: [paper],
  };
  assert.match(
    formatSceneChain(mapScene, SceneChainNames.read(mapScene)),
    /archetypes\.AutoMovieArchetypePaper\.create\(\{\s*format:\s*"foldedMap"/,
    "the emitted scene uses the producer's actual format parameter",
  );
  checkFormattedArchetypes(mapScene, ["map"], compiler);
  const carEntry: IPlaygroundComposition = SCENES_PARTNER.find(
    ({ id }) => id === "into-a-car",
  )!.composition!;
  assert.match(
    formatSceneChain(carEntry, SceneChainNames.read(carEntry)),
    /AutoMovieMotionHumanObject\.aperture\("car", "driverAperture"\)/,
  );
  const entry = PlaygroundObjects.resolve(
    { through: { $aperture: "car", id: "driverAperture" } },
    carEntry.objects!,
  );
  assert(entry.success);
  assert.equal((entry.value.through as IAutoMovieMotionHumanPartKeepClear.IAperture).id, "driverAperture");

  const sheathed: IPlaygroundComposition = SCENES_BLADES.find(
    ({ id }) => id === "sword-drill",
  )!.composition!;
  assert.match(
    formatSceneChain(sheathed, SceneChainNames.read(sheathed)),
    /AutoMovieMotionProp\.sheathe\("scabbardA", "swordA",/,
  );
  const withScabbard = PlaygroundObjects.props(
    sheathed.objects!,
    sheathed.performers,
    {},
    undefined,
    undefined,
    compiler,
  );
  assert(withScabbard.success);
  const swordA = withScabbard.value.props?.find(({ id }) => id === "swordA");
  assert(swordA?.mate?.type === "socket" && swordA.mate.carrier === "scabbardA");

  const cavalry: IPlaygroundComposition = SCENES_PARTNER.find(
    ({ id }) => id === "cavalry-charge",
  )!.composition!;
  const mountedCode: string = formatSceneChain(
    cavalry,
    SceneChainNames.read(cavalry),
  );
  assert.match(
    mountedCode,
    /declare const h0Ride: IRide;/,
  );
  assert.match(mountedCode, /cues\["h0:gaits"\] = h0Gaits/);
  assert.match(mountedCode, /^\s+cues,$/m);
  const fitted: GalleryCatalogue.Model = checkedArchetype(
    GalleryAddress.decode(
      "?subject=createStageFittedCarrier&seed=7",
      catalogue,
    ),
  );
  assert(fitted.affordance("mouth"));
  assert(fitted.affordance("seated"));

  for (const [kind, speed, gait] of [
    ["horse", 3.5, { type: "equine", reference: 1.6 }],
    ["dog", 0.75, { type: "walk", rows: "dog", reference: 0.55, lag: 0.15 }],
  ] as const) {
    const request = {
      subject: "createQuadruped",
      variant: kind,
      seed: 7,
      state: {},
      affordances: true,
    };
    const legacy: GalleryCatalogue.Model = checkedArchetype(request);
    const named: GalleryCatalogue.Model = checkedArchetype(
      GalleryAddress.decode(GalleryAddress.encode(request), catalogue),
    );
    assert.deepEqual(
      named.dimensions,
      legacy.dimensions,
      `${kind} seeded dimensions`,
    );
    assert.deepEqual(
      named.affordances,
      legacy.affordances,
      `${kind} rest contacts`,
    );
    assert(legacy.body !== null && named.body !== null);
    const trajectory: IAutoMovieMotionTrajectory.ITrajectory = {
      start: { x: 0, z: 0, heading: 0 },
      legs: [{ kind: "straight", length: 9 }],
      cruise: speed,
      startSpeed: speed,
      endSpeed: speed,
    };
    const oldAdmission = playgroundLeggedMove(legacy, trajectory, kind, gait);
    const newAdmission = playgroundLeggedMove(named, trajectory, kind, gait);
    assert(oldAdmission.success && newAdmission.success);
    const oldRide = oldAdmission.value;
    const newRide = newAdmission.value;
    assert.deepEqual(newRide.instants, oldRide.instants, `${kind} gait events`);
    const landings = newRide.instants.filter(
      (event) => event.label === "leftForeOn" && event.seconds > 0,
    );
    const landing = landings[0]!.seconds;
    const sample = newRide.at(landing);
    assert(sample.archetype && oldRide.at(landing).archetype);
    assert.deepEqual(
      sample.archetype.parts,
      oldRide.at(landing).archetype!.parts,
      `${kind} posed rig at a forefoot landing`,
    );
    assert(
      Math.abs(
        terminalSole(
          sample.archetype.parts.find((part) => part.id === "leftForePastern")!,
          sample.placement,
        ),
      ) <= 0.001,
      `${kind} forefoot reaches the ground at landing`,
    );
    if (kind === "dog") {
      // Seed 7 gives this tempo. Light et al. 2010 Table 1
      // supplies the pooled mean and standard deviation in seconds.
      const expected = 1.11 + 0.7686978130595332 * 0.13;
      assert(
        Math.abs(landings[1]!.seconds - landing - expected) <= 1e-9,
        "the seeded dog's actual stride uses its recorded tempo",
      );
    }
  }

  const dog = GalleryAddress.decode(
    "?subject=createQuadruped&variant=dog&seed=7",
    catalogue,
  );
  const collared = {
    mass: 22,
    collar: {
      width: 0.02,
      thickness: 0.003,
      leadLength: 0.6,
      leadRadius: 0.004,
    },
  };
  const oldLead = ArchetypeRegistry.build(
    "createQuadruped",
    { ...collared, kind: "dog" },
    dog.seed ?? undefined,
    compiler,
  ).affordance("lead");
  const newLead = ArchetypeRegistry.build(
    dog.subject,
    collared,
    dog.seed ?? undefined,
    compiler,
  ).affordance("lead");
  assert.deepEqual(newLead, oldLead, "the named dog's lead retains its frame");

  const restored = PlaygroundAddress.decode(
    PlaygroundAddress.encode(SAVED_COMPOSITION),
  )!;
  assert.equal(restored.version, 3);
  assert.deepEqual(
    restored.objects?.map((object) => object.seed),
    [7, 7, undefined],
  );
  assert.deepEqual(
    PlaygroundAddress.decode(PlaygroundAddress.encode(restored)),
    restored,
  );
  const savedObjects: readonly IPlaygroundComposition.IObject[] =
    restored.objects!;
  assert.deepEqual(
    savedObjects.map(
      (object: IPlaygroundComposition.IObject): string => object.producer,
    ),
    ["createDevice", "createKeyboard", "createDevice"],
  );
  const names = ["createCamera", "createLaptop", "createPhone"] as const;
  const canonical: IPlaygroundComposition = {
    ...restored,
    version: 3,
    objects: savedObjects.map((object, index) => ({
      ...object,
      producer: names[index]!,
      kind: undefined,
    })),
  };
  const named: IPlaygroundComposition = PlaygroundAddress.decode(
    PlaygroundAddress.encode(canonical),
  )!;
  const namedObjects: readonly IPlaygroundComposition.IObject[] =
    named.objects!;
  assert.equal(named.version, 3);
  assert.deepEqual(
    namedObjects.map(
      (object: IPlaygroundComposition.IObject): string => object.producer,
    ),
    names,
  );
  /*
   * Scenarios:
   * 1. Dispatcher calls and canonical producer names emit usable SDK imports
   *    and create the same objects through PlaygroundAddress round-trips.
   * 2. The v3 paper fixture above uses the paper namespace and authored format.
   */
  const bindings: readonly string[] = [
    "lens_fixture",
    "edit_laptop",
    "saved_phone",
  ];
  checkFormattedArchetypes(restored, bindings, compiler);
  checkFormattedArchetypes(named, bindings, compiler);
  const placedResult = PlaygroundObjects.props(savedObjects, restored.performers, {}, undefined, undefined, compiler);
  const namedResult = PlaygroundObjects.props(
    namedObjects,
    restored.performers,
    {},
    undefined,
    undefined,
    compiler,
  );
  assert(placedResult.success && namedResult.success);
  const placed = placedResult.value.props!;
  const namedPlaced = namedResult.value.props!;
  assert.deepEqual(
    placed.map((prop) => prop.id),
    ["lens-fixture", "edit-laptop", "saved-phone"],
  );
  assert.deepEqual(placed[0]!.frame.position, { x: 1, y: 0.8, z: 2 });
  assert(Math.abs(placed[0]!.frame.rotation.y - Math.SQRT1_2) <= 1e-9);
  assert(Math.abs(placed[0]!.frame.rotation.w - Math.SQRT1_2) <= 1e-9);
  assert.equal(placed[1]!.fixed, true);
  assert.deepEqual(placed[1]!.frame.position, { x: -1, y: 1, z: 1 });
  assert(Math.abs(placed[1]!.frame.rotation.y - 1) <= 1e-9);
  assert(Math.abs(placed[1]!.frame.rotation.w) <= 1e-9);
  const phone = SceneArchetype.model(savedObjects[2]!, undefined, compiler);
  assert.equal(phone.archetype, "phone");
  assert.equal(phone.declaration.type, "model");
  assert.equal(phone.dimensions.width, 0.071);
  assert.equal(phone.dimensions.height, 0.151);
  assert.equal(phone.dimensions.thickness, 0.008);
  for (const [index, contact] of ["support", "homeRow", "screen"].entries()) {
    const oldProp = placed[index]!;
    const newProp = namedPlaced[index]!;
    assert.equal(newProp.id, oldProp.id);
    assert.deepEqual(newProp.frame, oldProp.frame);
    assert(oldProp.points[contact] !== undefined);
    assert.deepEqual(newProp.points[contact], oldProp.points[contact]);
    const savedModel: SceneArchetype.Model = SceneArchetype.model(
      savedObjects[index]!,
      undefined,
      compiler,
    );
    const namedModel: SceneArchetype.Model = SceneArchetype.model(
      namedObjects[index]!,
      undefined,
      compiler,
    );
    if (namedObjects[index]!.producer === "createLaptop")
      checkSavedLaptop(savedModel, namedModel);
    else assert.deepEqual(modelSnapshot(namedModel), modelSnapshot(savedModel));
  }
}

/*
 * The saved keyboard recipe keeps fixed contacts. The named laptop adds
 * the display hinge at the same open geometry and contact frames.
 */
function checkSavedLaptop(
  saved: SceneArchetype.Model,
  named: SceneArchetype.Model,
): void {
  const { affordances: savedSites, parts: savedParts, ...savedBody } = modelSnapshot(saved);
  const { affordances: namedSites, parts: namedParts, ...namedBody } = modelSnapshot(named);
  assert.deepEqual(namedBody, savedBody);
  assert.equal(saved.reader.joints.length > 0, false);
  assert.equal(named.reader.joints.length > 0, true);
  assert.deepEqual(
    savedSites.map(({ id, rides }) => [id, rides]),
    [
      ["keys", undefined],
      ["homeRow", undefined],
      ["screen", undefined],
      ["lid", undefined],
    ],
  );
  const hinge = named.affordance("hinge");
  assert.equal(hinge.kind, "hinge");
  assert.equal(hinge.travel, 110);
  assert.deepEqual(hinge.parts, ["lid"]);
  assert.deepEqual(
    namedSites.filter(({ id }) => id !== "hinge"),
    savedSites.map((site) =>
      site.id === "screen" || site.id === "lid"
        ? { ...site, rides: "hinge" }
        : site,
    ),
  );

  const savedLid = savedParts.find(({ id }) => id === "lid")?.transform;
  const namedLid = namedParts.find(({ id }) => id === "lid")?.transform;
  assert.ok(savedLid && namedLid);
  // Composing zero hinge travel normalizes the same lid rotation.
  for (const axis of ["x", "y", "z", "w"] as const)
    assert(Math.abs(namedLid.rotation[axis] - savedLid.rotation[axis]) <= 1e-12);
  assert.deepEqual(
    namedParts,
    savedParts.map((part) =>
      part.id === "lid"
        ? { ...part, transform: { ...savedLid, rotation: namedLid.rotation } }
        : part,
    ),
  );
}

/*
 * Run the emitted asset statements without the rest of the scene, which
 * needs the prepared human bodies that the displayed source declares.
 */
function checkFormattedArchetypes(
  composition: IPlaygroundComposition,
  bindings: readonly string[],
  compiler: AutoMovieCompiler,
): void {
  const formatted: ts.SourceFile = ts.createSourceFile(
    "saved-scene.ts",
    formatSceneChain(composition, SceneChainNames.read(composition)),
    ts.ScriptTarget.ES2022,
  );
  const sdkImport: ts.Statement | undefined = formatted.statements.find(
    (statement: ts.Statement): boolean =>
      ts.isImportDeclaration(statement) &&
      ts.isStringLiteral(statement.moduleSpecifier) &&
      statement.moduleSpecifier.text === "@automovie/archetypes",
  );
  assert(
    sdkImport !== undefined,
    "formatted scene must import the archetype SDK",
  );
  const requested: ReadonlySet<string> = new Set<string>(bindings);
  const setup = new Set<string>(["location", "errors", "warnings", "unavailable"]);
  const prepared = formatted.statements
    .filter(ts.isVariableStatement)
    .flatMap((statement) => [...statement.declarationList.declarations])
    .find((declaration) => ts.isIdentifier(declaration.name) && declaration.name.text === "prepared")
    ?.initializer;
  assert(prepared && ts.isCallExpression(prepared));
  const body = prepared.expression;
  assert(ts.isParenthesizedExpression(body) && ts.isArrowFunction(body.expression) && ts.isBlock(body.expression.body));
  const statements = body.expression.body.statements;
  const models: ts.VariableStatement[] = statements.filter(
    (statement: ts.Statement): statement is ts.VariableStatement =>
      ts.isVariableStatement(statement) &&
      statement.declarationList.declarations.some(
        (declaration: ts.VariableDeclaration): boolean =>
          ts.isIdentifier(declaration.name) &&
          requested.has(declaration.name.text),
      ),
  );
  assert.equal(
    models.length,
    bindings.length,
    "every saved object must be emitted",
  );
  const source: string = [
    sdkImport.getText(formatted),
    "export const built = (() => {",
    ...statements.filter((statement): boolean => {
      if (ts.isFunctionDeclaration(statement)) return statement.name?.text === "readResult";
      if (ts.isIfStatement(statement) && ts.isBinaryExpression(statement.expression) &&
          ts.isIdentifier(statement.expression.left)) return requested.has(statement.expression.left.text);
      return ts.isVariableStatement(statement) && statement.declarationList.declarations.some(
          (declaration) => ts.isIdentifier(declaration.name) &&
            (requested.has(declaration.name.text) || setup.has(declaration.name.text)),
        );
    }).map((statement) => statement.getText(formatted)),
    `return { success: true, value: [${bindings.join(", ")}] };`,
    "})();",
  ].join("\n");
  const compiled: ts.TranspileOutput = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: formatted.fileName,
    reportDiagnostics: true,
  });
  assert.deepEqual(compiled.diagnostics, []);
  const output: Record<string, unknown> = {};
  compileFunction(compiled.outputText, ["require", "exports"], {
    filename: "saved-archetype-models.cjs",
  })(require, output);
  const result: unknown = output.built;
  assert(typeof result === "object" && result !== null &&
    "success" in result && result.success === true && "value" in result);
  const built = result.value;
  assert(Array.isArray(built));
  assert.equal(built.length, composition.objects?.length);
  for (const [index, object] of composition.objects!.entries()) {
    const raw: unknown = built[index];
    assert(
      typeof raw === "object" &&
        raw !== null &&
        "type" in raw &&
        raw.type === "model",
      `${object.producer} must emit a model declaration`,
    );
    const actual = compileDeclaration(raw as IAutoMovieModelDeclaration, compiler);
    const restored: SceneArchetype.Model = SceneArchetype.model(object, undefined, compiler);
    assert.equal(actual.archetype, restored.archetype);
    assert.equal(actual.id, restored.id);
    assert.deepEqual(actual.provenance.models, restored.provenance.models);
    assert.deepEqual(
      Object.keys(actual.dimensions),
      Object.keys(restored.dimensions),
    );
    for (const [dimension, value] of Object.entries(restored.dimensions)) {
      const observed: number | undefined = actual.dimensions[dimension];
      assert(
        value === undefined
          ? observed === undefined
          : observed !== undefined && Math.abs(observed - value) <= 1e-12,
        `${object.producer} dimension ${dimension} must survive formatting`,
      );
    }
  }
}

const CHECK_LOCATION: IAutoMovieCompilerLocation = {
  file: "website/build/catalogue/checkArchetypeAliases.ts",
  line: 1,
  column: 1,
};

/** Extract the compiled data fields of a gallery model without reader closures. */
function modelSnapshot(model: SceneArchetype.Model) {
  return {
    id: model.id,
    name: model.name,
    origin: model.origin,
    archetype: model.archetype,
    parts: model.parts,
    materials: model.materials,
    body: model.body,
    entity: model.entity,
    affordances: model.affordances,
    dimensions: model.dimensions,
    properties: model.properties,
    provenance: model.provenance,
  };
}

/** Compile a model declaration through the compiler SDK into the same snapshot shape. */
function compileDeclaration(
  declaration: IAutoMovieModelDeclaration,
  compiler: AutoMovieCompiler,
) {
  const compiled = compiler.model.compile(declaration);
  assert(
    compiled.success,
    compiled.success ? undefined : compiled.errors.map(({ reason }) => reason).join("\n"),
  );
  const scene = compiler.model.product(compiled.value, { type: "scene" });
  assert(
    scene.success,
    scene.success ? undefined : scene.errors.map(({ reason }) => reason).join("\n"),
  );
  const model = compiled.value.model;
  return {
    id: scene.value.id,
    name: scene.value.name,
    origin: scene.value.origin,
    archetype: model.archetype,
    parts: scene.value.parts,
    materials: scene.value.materials,
    body: scene.value.body,
    entity: scene.value.entity,
    affordances: model.affordances,
    dimensions: model.dimensions,
    properties: model.properties,
    provenance: model.provenance,
  };
}

/** Lowest world point of the complete terminal rod, including its radius. */
function terminalSole(
  part: IAutoMovieModelPart,
  frame: IAutoMovieTransform,
): number {
  assert(part.transform && part.geometry.type === "primitive");
  const shape = part.geometry.shape;
  assert(shape.type === "capsule" || shape.type === "cylinder");
  const axis = AutoMovieGeometryQuaternion.rotateVector(
    AutoMovieGeometryQuaternion.multiply(frame.rotation, part.transform.rotation),
    { x: 0, y: 1, z: 0 },
  );
  return (
    AutoMovieGeometryRigidTransform.preparePoint({
      position: frame.translation,
      rotation: frame.rotation,
    })(part.transform.translation).y -
    (Math.abs(axis.y) * shape.height) / 2 -
    shape.radius * (shape.type === "capsule" ? 1 : Math.hypot(axis.x, axis.z))
  );
}
