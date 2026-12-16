import * as archetypes from "@automovie/archetypes";
import * as engine from "@automovie/core";
import * as evidence from "@automovie/evidence";
import * as exchange from "@automovie/exchange";
import * as gallery from "@automovie/gallery";
import * as galleryChecks from "@automovie/gallery/checks";
import * as galleryCompute from "@automovie/gallery/compute";
import * as host from "@automovie/host";
import * as human from "@automovie/human";
import * as interfaces from "@automovie/interface";
import * as motions from "@automovie/motions";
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
  engine,
  evidence,
  exchange,
  gallery,
  galleryChecks,
  galleryCompute,
  host,
  human,
  interfaces,
  motions,
  recovery,
  render,
  viewer,
};
