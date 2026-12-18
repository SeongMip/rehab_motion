// 촬영 준비 점검: 측정을 시작하기 전 한 프레임을 보고 contract의 SetupCheck를 만든다.
// 안내 문구·음성은 만들지 않는다 (이슈 코드만 돌려준다).
// 밝기는 화면에서 따로 계산한 평균값 숫자 하나만 받는다. 영상 프레임·픽셀 배열은 받지 않는다.

import type { Motion, SetupCheck } from '../contract';
import {
  LANDMARK,
  trunkTilt,
  usablePoint,
  type AngleOptions,
  type Landmark,
  type Point,
  type Side,
} from './angles';

type Issue = SetupCheck['issues'][number];

/** 측정 쪽 어깨·팔꿈치·엉덩이가 화면 가장자리에서 떨어져 있어야 하는 최소 거리(정규화 좌표). 실측 전 임시값 */
export const EDGE_MARGIN = 0.02;

/**
 * 팔을 머리 위로 들 여유: 어깨 위쪽에 (위팔 길이 × 이 값)만큼 화면이 남아 있어야 한다.
 * 위팔 길이는 어깨-팔꿈치 거리. 실측 전 임시값
 */
export const OVERHEAD_HEADROOM_RATIO = 1.0;

/** 옆모습으로 보는 최대 비율(양 어깨 가로 거리 / 몸통 길이). 실측 전 임시값 */
export const SIDE_VIEW_MAX_RATIO = 0.25;

/** 정면으로 보는 최소 비율(양 어깨 가로 거리 / 몸통 길이). 실측 전 임시값 */
export const FRONT_VIEW_MIN_RATIO = 0.5;

/** 화면 평균 밝기(0–255)가 이보다 낮으면 too_dark. 실측 전 임시값 */
export const MIN_BRIGHTNESS = 50;

/** 몸통 기울기가 이 값(°)을 넘으면 trunk_tilt (CLAUDE.md 초기값. quality.ts의 MAX_TRUNK_TILT와 같은 값) */
export const SETUP_MAX_TRUNK_TILT = 10;

export interface SetupInput {
  landmarks: ReadonlyArray<Landmark | null | undefined>;
  motion: Motion;
  /** 측정하는 팔 */
  side: Side;
  /** 화면 평균 밝기(0–255). 계산은 이 함수 밖에서 한다 */
  brightness: number;
}

export interface SetupOptions extends AngleOptions {
  edgeMargin?: number;
  overheadHeadroomRatio?: number;
  sideViewMaxRatio?: number;
  frontViewMinRatio?: number;
  minBrightness?: number;
  maxTrunkTilt?: number;
}

export type ViewDirection = 'side' | 'front' | 'unclear';

function sideIndices(side: Side) {
  return side === 'left'
    ? { s: LANDMARK.leftShoulder, e: LANDMARK.leftElbow, h: LANDMARK.leftHip }
    : { s: LANDMARK.rightShoulder, e: LANDMARK.rightElbow, h: LANDMARK.rightHip };
}

function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * 측정 쪽 어깨·팔꿈치·엉덩이가 모두 보이고 가장자리 여백 안에 있으며,
 * 어깨 위로 팔을 들 여유가 있으면 true.
 */
export function isInFrame(
  landmarks: ReadonlyArray<Landmark | null | undefined>,
  side: Side,
  opts: SetupOptions = {},
): boolean {
  const margin = opts.edgeMargin ?? EDGE_MARGIN;
  const headroomRatio = opts.overheadHeadroomRatio ?? OVERHEAD_HEADROOM_RATIO;
  const idx = sideIndices(side);

  for (const i of [idx.s, idx.e, idx.h]) {
    if (!usablePoint(landmarks, i, opts)) return false;
    const p = landmarks[i]!;
    if (p.x < margin || p.x > 1 - margin || p.y < margin || p.y > 1 - margin) return false;
  }

  // 화면 비율을 반영한 좌표로 위팔 길이를 잰다 (y 단위와 같아진다)
  const shoulder = usablePoint(landmarks, idx.s, opts)!;
  const elbow = usablePoint(landmarks, idx.e, opts)!;
  const headroom = dist(shoulder, elbow) * headroomRatio;
  return shoulder.y - headroom >= margin;
}

/**
 * 몸이 카메라를 향한 방향. 양 어깨 가로 거리 / 몸통 길이 비율로 판단한다.
 * - 반대쪽 어깨가 보이지 않으면 옆모습으로 본다 (옆모습에서는 반대쪽이 몸에 가려진다)
 * - 측정 쪽 어깨·엉덩이가 보이지 않으면 unclear
 */
export function viewDirection(
  landmarks: ReadonlyArray<Landmark | null | undefined>,
  side: Side,
  opts: SetupOptions = {},
): ViewDirection {
  const sideMax = opts.sideViewMaxRatio ?? SIDE_VIEW_MAX_RATIO;
  const frontMin = opts.frontViewMinRatio ?? FRONT_VIEW_MIN_RATIO;
  const idx = sideIndices(side);
  const shoulder = usablePoint(landmarks, idx.s, opts);
  const hip = usablePoint(landmarks, idx.h, opts);
  if (!shoulder || !hip) return 'unclear';
  const trunkLen = dist(shoulder, hip);
  if (trunkLen === 0) return 'unclear';

  const otherShoulder = usablePoint(
    landmarks,
    side === 'left' ? LANDMARK.rightShoulder : LANDMARK.leftShoulder,
    opts,
  );
  if (!otherShoulder) return 'side';

  const ratio = Math.abs(shoulder.x - otherShoulder.x) / trunkLen;
  if (ratio <= sideMax) return 'side';
  if (ratio >= frontMin) return 'front';
  return 'unclear';
}

/** 동작별 기대 촬영 방향: 굽힘은 옆모습, 벌림은 정면 */
export function expectedDirection(motion: Motion): Exclude<ViewDirection, 'unclear'> {
  return motion === 'shoulder_flexion' ? 'side' : 'front';
}

/** 촬영 준비 점검. issues 순서는 contract의 정의 순서(out_of_frame, wrong_direction, too_dark, trunk_tilt) */
export function checkSetup(input: SetupInput, opts: SetupOptions = {}): SetupCheck {
  const minBrightness = opts.minBrightness ?? MIN_BRIGHTNESS;
  const maxTilt = opts.maxTrunkTilt ?? SETUP_MAX_TRUNK_TILT;
  const issues: Issue[] = [];

  const inFrame = isInFrame(input.landmarks, input.side, opts);
  if (!inFrame) issues.push('out_of_frame');

  // 측정 쪽 점이 안 보이면 방향을 판단할 수 없다 → out_of_frame만 낸다
  const dir = viewDirection(input.landmarks, input.side, opts);
  if (dir !== 'unclear' || inFrame) {
    if (dir !== expectedDirection(input.motion)) issues.push('wrong_direction');
  }

  if (!(input.brightness >= minBrightness)) issues.push('too_dark');

  const tilt = trunkTilt(input.landmarks, { ...opts, side: input.side });
  if (tilt !== null && tilt > maxTilt) issues.push('trunk_tilt');

  return { ok: issues.length === 0, issues };
}
