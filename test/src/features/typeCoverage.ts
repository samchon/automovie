import * as archetypes from "@automovie/archetypes";
import * as compiler from "@automovie/compiler";
import * as compilerEnvironment from "@automovie/compiler/environment";
import * as compilerFilm from "@automovie/compiler/film";
import * as compilerHuman from "@automovie/compiler/human";
import * as compilerModel from "@automovie/compiler/model";
import * as compilerMotion from "@automovie/compiler/motion";
import * as engine from "@automovie/core";
import * as evidence from "@automovie/evidence";
import * as exchange from "@automovie/exchange";
import * as film from "@automovie/film";
import * as gallery from "@automovie/gallery";
import * as galleryChecks from "@automovie/gallery/checks";
import * as galleryCompute from "@automovie/gallery/compute";
import * as geometry from "@automovie/geometry";
import * as host from "@automovie/host";
import * as human from "@automovie/human";
import * as interfaces from "@automovie/interface";
import * as kinematics from "@automovie/kinematics";
import * as motions from "@automovie/motions";
import * as physics from "@automovie/physics";
import * as recovery from "@automovie/recovery";
import * as render from "@automovie/render";
import * as viewer from "@automovie/viewer";
import * as cli from "automovie";

/**
 * Bring every package's public entry into the test program.
 *
 * The test ttsc watch checks only the files the program reaches. Importing each package index
 * and using it once makes the watch type-check all package sources. Nothing runs this module.
 */
export const typeCoverage = {
  archetypes,
  cli,
  compiler,
  compilerEnvironment,
  compilerFilm,
  compilerHuman,
  compilerModel,
  compilerMotion,
  engine,
  evidence,
  exchange,
  film,
  gallery,
  galleryChecks,
  galleryCompute,
  geometry,
  host,
  human,
  interfaces,
  kinematics,
  motions,
  physics,
  recovery,
  render,
  viewer,
};
