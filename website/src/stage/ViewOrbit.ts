import * as THREE from "three";

import { ViewReach } from "./ViewReach";
import type { viewAngles } from "./viewAngles";

/** A camera that a visitor turns about a point. It begins at an eye and can go back there. */
export class ViewOrbit {
  /** Lowest and highest elevation, degrees. The camera stays above the floor and off the vertical. */
  private static readonly ELEVATION: readonly [number, number] = [2, 85];

  /** Nearest and farthest distance, as shares of the first one. */
  private static readonly REACH: readonly [number, number] = [0.4, 2.5];

  public readonly camera: THREE.PerspectiveCamera;
  private readonly target: THREE.Vector3;
  private readonly opening: ViewOrbit.IPlace;
  private at: ViewOrbit.IPlace;

  public constructor({ eye, target }: ViewOrbit.IOpening, fov: number) {
    this.camera = new THREE.PerspectiveCamera(fov, 16 / 9, 0.05, 60);
    this.target = new THREE.Vector3(target.x, target.y, target.z);
    const { radius, phi, theta } = new THREE.Spherical().setFromVector3(
      new THREE.Vector3(eye.x, eye.y, eye.z).sub(this.target),
    );
    this.opening = {
      azimuth: THREE.MathUtils.radToDeg(theta),
      elevation: 90 - THREE.MathUtils.radToDeg(phi),
      away: radius,
    };
    this.at = this.opening;
    this.stand();
  }

  /**
   * Turn the camera and change its distance.
   *
   * @param azimuth Degrees about the vertical.
   * @param elevation Degrees upwards.
   * @param zoom Factor of the distance.
   */
  public turn(azimuth: number, elevation: number, zoom: number): void {
    const [low, high] = ViewOrbit.ELEVATION;
    const [near, far] = ViewOrbit.REACH;
    this.at = {
      azimuth: this.at.azimuth + azimuth,
      elevation: THREE.MathUtils.clamp(this.at.elevation + elevation, low, high),
      away: THREE.MathUtils.clamp(this.at.away * zoom, this.opening.away * near, this.opening.away * far),
    };
    this.stand();
  }

  /** Go back to where the camera began. */
  public reset(): void {
    this.at = this.opening;
    this.stand();
  }

  private stand(): void {
    ViewReach.stand(this.camera, this.target, this.at, this.at.away);
  }
}
export namespace ViewOrbit {
  /** Where the camera begins and what it looks at, world metres. */
  export interface IOpening {
    readonly eye: Readonly<Record<"x" | "y" | "z", number>>;
    readonly target: Readonly<Record<"x" | "y" | "z", number>>;
  }

  /** Where the camera stands about its target. */
  export interface IPlace extends viewAngles.IAngles {
    /** Distance from the target, metres. */
    away: number;
  }
}
