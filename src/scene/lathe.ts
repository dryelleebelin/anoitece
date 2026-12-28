import { LatheGeometry, SplineCurve, Vector2 } from "three";
import type { Profile } from "./shapes";

export function latheGeometry(profile: Profile, segments: number): LatheGeometry {
  const curve = new SplineCurve(profile.map(([radius, height]) => new Vector2(radius, height)));
  return new LatheGeometry(curve.getPoints(60), segments);
}
