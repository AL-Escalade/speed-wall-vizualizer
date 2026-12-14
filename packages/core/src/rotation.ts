/**
 * Rotation calculation for hold orientation
 */

import type { Point, PanelId, InsertPosition } from './types.js';
import { getInsertPosition } from './plate-grid.js';
import { getHoldDefaultOrientation } from './hold-svg-parser.js';

/**
 * Calculate the angle from one point to another
 * @param from - Starting point
 * @param to - Target point
 * @returns Angle in degrees (0° = right, 90° = up, counterclockwise)
 */
export function calculateAngle(from: Point, to: Point): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  // atan2 returns angle in radians, convert to degrees
  // Positions are in wall coordinates (Y increases upward)
  const radians = Math.atan2(dy, dx);
  let degrees = radians * (180 / Math.PI);
  // Normalize to 0-360
  if (degrees < 0) {
    degrees += 360;
  }
  return degrees;
}

/**
 * Calculate the rotation angle for a hold based on its orientation
 * @param positionPanel - Panel of the hold position
 * @param position - Insert position of the hold
 * @param orientationPanel - Panel of the orientation target (may differ from position panel)
 * @param orientation - Insert position of the orientation target
 * @param holdType - Type of hold (BIG, FOOT, etc.)
 * @param laneOffset - Lane offset (0 = leftmost lane). Default: 0
 * @returns Rotation angle in degrees to apply to the SVG
 */
export function calculateHoldRotation(
  positionPanel: PanelId,
  position: InsertPosition,
  orientationPanel: PanelId,
  orientation: InsertPosition,
  holdType: string,
  laneOffset: number = 0
): number {
  return calculateRotationTowards(
    getInsertPosition(positionPanel, position, laneOffset),
    getInsertPosition(orientationPanel, orientation, laneOffset),
    holdType
  );
}

/**
 * Calculate the rotation that points a hold at a target
 * @param from - Hold insert, absolute position in mm
 * @param to - Orientation target, absolute position in mm
 * @param holdType - Type of hold (BIG, FOOT, etc.)
 * @returns Rotation angle in degrees to apply to the SVG, in [-180, 180]
 */
export function calculateRotationTowards(from: Point, to: Point, holdType: string): number {
  let rotation = calculateAngle(from, to) - getHoldDefaultOrientation(holdType);

  while (rotation > 180) rotation -= 360;
  while (rotation < -180) rotation += 360;

  return rotation;
}

/**
 * Calculate rotation for a hold with same panel for position and orientation
 * This is a simplified version for most common cases
 * @param panel - Panel identifier
 * @param position - Insert position of the hold
 * @param orientation - Insert position of the orientation target
 * @param holdType - Type of hold (BIG, FOOT, etc.)
 * @param laneOffset - Lane offset (0 = leftmost lane). Default: 0
 * @returns Rotation angle in degrees
 */
export function calculateRotation(
  panel: PanelId,
  position: InsertPosition,
  orientation: InsertPosition,
  holdType: string,
  laneOffset: number = 0
): number {
  return calculateHoldRotation(panel, position, panel, orientation, holdType, laneOffset);
}

/** Distances closer than this (mm) are equal: insert coordinates are multiples of 62.5 mm */
const AXIS_TOLERANCE = 1e-6;

/** An insert ahead of the hold, measured against the orientation axis (mm) */
interface AxisCandidate {
  insert: Point;
  /** Distance to the axis */
  offAxis: number;
  /** Distance from the unsnapped target, along the axis */
  gap: number;
  /** Distance from the hold, along the axis */
  along: number;
}

/**
 * Find the insert an orientation points at, so that an arrow always ends on an insert
 * even when the route was moved onto the panel seams. Among the inserts ahead of
 * `from`, picks the one nearest to the axis `from` → `through`, then nearest to
 * `through`, then the farthest (the prolongation of the axis).
 * @param from - Hold position, absolute in mm
 * @param through - Orientation target before snapping, absolute position in mm
 * @param inserts - Every insert of the wall (`getWallInserts`)
 * @returns The chosen insert; `through` itself when it coincides with `from`, when no insert
 * lies ahead, or when `from` is not an insert: a hold moved onto a seam keeps its route direction
 */
export function findOrientationInsert(from: Point, through: Point, inserts: Point[]): Point {
  const length = Math.hypot(through.x - from.x, through.y - from.y);
  if (length === 0 || !inserts.some((insert) => isSamePoint(insert, from))) return through;
  const ux = (through.x - from.x) / length;
  const uy = (through.y - from.y) / length;

  let best: AxisCandidate | undefined;
  for (const insert of inserts) {
    const rx = insert.x - from.x;
    const ry = insert.y - from.y;
    const along = rx * ux + ry * uy;
    if (along <= AXIS_TOLERANCE) continue;
    const candidate = { insert, offAxis: Math.abs(rx * uy - ry * ux), gap: Math.abs(along - length), along };
    if (best === undefined || isCloserToAxis(candidate, best)) best = candidate;
  }
  return best?.insert ?? through;
}

function isSamePoint(a: Point, b: Point): boolean {
  return Math.abs(a.x - b.x) <= AXIS_TOLERANCE && Math.abs(a.y - b.y) <= AXIS_TOLERANCE;
}

function isCloserToAxis(a: AxisCandidate, b: AxisCandidate): boolean {
  if (Math.abs(a.offAxis - b.offAxis) > AXIS_TOLERANCE) return a.offAxis < b.offAxis;
  if (Math.abs(a.gap - b.gap) > AXIS_TOLERANCE) return a.gap < b.gap;
  return a.along > b.along;
}
