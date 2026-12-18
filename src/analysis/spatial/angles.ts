// 한 프레임의 랜드마크 좌표에서 어깨 각도와 몸통 기울기를 계산하는 순수 함수.
// 판정(도달·경계·미도달)과 유지 판정은 여기서 하지 않는다 (B 영역: src/analysis/temporal/).

import type { Motion } from '../contract';

/** MediaPipe Pose Landmarker 한 점. x, y는 0–1 정규화 좌표(y는 아래로 증가) */
export interface Landmark {
  x: number;
  y: number;
  visibility?: number;
}

export type Side = 'left' | 'right';

/** MediaPipe Pose 33점 중 이 계산에 쓰는 번호 */
export const LANDMARK = {
  leftShoulder: 11,
  rightShoulder: 12,
  leftElbow: 13,
  rightElbow: 14,
  leftHip: 23,
  rightHip: 24,
} as const;

export interface AngleOptions {
  /** 이보다 visibility가 낮은 점은 쓰지 않는다. 초기값이며 실측 후 조정한다 */
  minVisibility?: number;
  /**
   * 화면 가로/세로 비율(width / height). 정규화 좌표는 가로·세로 단위가 달라
   * 실제 각도를 구하려면 x에 이 값을 곱해야 한다. 기본 1(정사각형)
   */
  aspectRatio?: number;
}

export const DEFAULT_MIN_VISIBILITY = 0.5;

export interface Point {
  x: number;
  y: number;
}

const RAD_TO_DEG = 180 / Math.PI;

/** 쓸 수 있는 점이면 화면 비율을 반영한 좌표(x에 aspectRatio를 곱함)를, 아니면 null */
export function usablePoint(
  landmarks: ReadonlyArray<Landmark | null | undefined>,
  index: number,
  opts: AngleOptions,
): Point | null {
  const p = landmarks[index];
  if (!p) return null;
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return null;
  const minVis = opts.minVisibility ?? DEFAULT_MIN_VISIBILITY;
  if (p.visibility !== undefined && !(p.visibility >= minVis)) return null;
  const aspect = opts.aspectRatio ?? 1;
  return { x: p.x * aspect, y: p.y };
}

/** 꼭짓점 vertex에서 a와 b로 향하는 두 벡터 사이 각도(0–180°). 길이가 0이면 null */
export function angleAt(vertex: Point, a: Point, b: Point): number | null {
  const ax = a.x - vertex.x;
  const ay = a.y - vertex.y;
  const bx = b.x - vertex.x;
  const by = b.y - vertex.y;
  const la = Math.hypot(ax, ay);
  const lb = Math.hypot(bx, by);
  if (la === 0 || lb === 0) return null;
  const cos = (ax * bx + ay * by) / (la * lb);
  return Math.acos(Math.min(1, Math.max(-1, cos))) * RAD_TO_DEG;
}

/**
 * 어깨 각도: 어깨를 꼭짓점으로 엉덩이 방향과 팔꿈치 방향 사이 각도.
 * 팔을 몸통 옆에 내리면 0°, 어깨 높이로 들면 90°, 머리 위로 곧게 들면 180°.
 * 굽힘(옆모습)과 벌림(정면)은 계산식이 같고 촬영 방향만 다르다.
 */
export function shoulderAngle(
  landmarks: ReadonlyArray<Landmark | null | undefined>,
  side: Side,
  opts: AngleOptions = {},
): number | null {
  const idx =
    side === 'left'
      ? { s: LANDMARK.leftShoulder, e: LANDMARK.leftElbow, h: LANDMARK.leftHip }
      : { s: LANDMARK.rightShoulder, e: LANDMARK.rightElbow, h: LANDMARK.rightHip };
  const shoulder = usablePoint(landmarks, idx.s, opts);
  const elbow = usablePoint(landmarks, idx.e, opts);
  const hip = usablePoint(landmarks, idx.h, opts);
  if (!shoulder || !elbow || !hip) return null;
  return angleAt(shoulder, hip, elbow);
}

/** 어깨 굽힘 각도 (옆모습 촬영) */
export function shoulderFlexion(
  landmarks: ReadonlyArray<Landmark | null | undefined>,
  side: Side,
  opts: AngleOptions = {},
): number | null {
  return shoulderAngle(landmarks, side, opts);
}

/** 어깨 벌림 각도 (정면 촬영) */
export function shoulderAbduction(
  landmarks: ReadonlyArray<Landmark | null | undefined>,
  side: Side,
  opts: AngleOptions = {},
): number | null {
  return shoulderAngle(landmarks, side, opts);
}

/** 동작 종류로 어깨 각도를 고른다 */
export function motionAngle(
  motion: Motion,
  landmarks: ReadonlyArray<Landmark | null | undefined>,
  side: Side,
  opts: AngleOptions = {},
): number | null {
  return motion === 'shoulder_flexion'
    ? shoulderFlexion(landmarks, side, opts)
    : shoulderAbduction(landmarks, side, opts);
}

export interface TrunkTiltOptions extends AngleOptions {
  /** 측정하는 팔 쪽. 한쪽 선만 쓸 수 있을 때 이쪽을 먼저 쓴다 */
  side?: Side;
}

/** 몸통 기울기를 계산할 때 쓴 점: 양쪽 중점(both) 또는 한쪽 어깨-엉덩이 선(left / right) */
export type TrunkLine = 'both' | Side;

export interface TrunkTiltDetail {
  tilt: number;
  line: TrunkLine;
}

/** 어깨 점에서 엉덩이 점으로의 선이 화면 수직(위쪽)에서 기운 각도. 길이가 0이면 null */
function tiltOf(shoulder: Point, hip: Point): number | null {
  const dx = shoulder.x - hip.x;
  const dy = shoulder.y - hip.y;
  if (dx === 0 && dy === 0) return null;
  // 화면 y는 아래로 증가하므로 위쪽은 -y
  return Math.atan2(Math.abs(dx), -dy) * RAD_TO_DEG;
}

/**
 * 몸통 기울기와, 계산에 쓴 선.
 * - 양쪽 어깨·엉덩이 4점을 모두 쓸 수 있으면: 엉덩이 중점→어깨 중점 선
 * - 아니면 한쪽 어깨-엉덩이 선 (opts.side 쪽을 먼저, 없으면 반대쪽). 옆모습에서 반대쪽이 가려질 때
 * - 어깨와 엉덩이가 서로 다른 쪽만 보이거나 아무 선도 없으면 null
 */
export function trunkTiltDetail(
  landmarks: ReadonlyArray<Landmark | null | undefined>,
  opts: TrunkTiltOptions = {},
): TrunkTiltDetail | null {
  const ls = usablePoint(landmarks, LANDMARK.leftShoulder, opts);
  const rs = usablePoint(landmarks, LANDMARK.rightShoulder, opts);
  const lh = usablePoint(landmarks, LANDMARK.leftHip, opts);
  const rh = usablePoint(landmarks, LANDMARK.rightHip, opts);

  if (ls && rs && lh && rh) {
    const tilt = tiltOf(
      { x: (ls.x + rs.x) / 2, y: (ls.y + rs.y) / 2 },
      { x: (lh.x + rh.x) / 2, y: (lh.y + rh.y) / 2 },
    );
    return tilt === null ? null : { tilt, line: 'both' };
  }

  const sides: Side[] = opts.side === 'right' ? ['right', 'left'] : ['left', 'right'];
  for (const s of sides) {
    const shoulder = s === 'left' ? ls : rs;
    const hip = s === 'left' ? lh : rh;
    if (!shoulder || !hip) continue;
    const tilt = tiltOf(shoulder, hip);
    if (tilt !== null) return { tilt, line: s };
  }
  return null;
}

/**
 * 몸통 기울기: 어깨→엉덩이 선이 화면 수직(위쪽)에서 기운 각도(0–180°). 좌우 방향은 구분하지 않는다.
 * 쓰는 선은 trunkTiltDetail 참고. 계산할 수 없으면 null.
 */
export function trunkTilt(
  landmarks: ReadonlyArray<Landmark | null | undefined>,
  opts: TrunkTiltOptions = {},
): number | null {
  return trunkTiltDetail(landmarks, opts)?.tilt ?? null;
}
