// 한 프레임의 품질 검사. 랜드마크 신뢰도(visibility), 화면 안 여부, 몸통 기울기로
// contract의 Quality(good / caution / bad)와 각도를 버릴지(angle=null)를 정한다.
// 유지 판정·회차·3단계 판정은 여기서 하지 않는다 (B 영역: src/analysis/temporal/).

import type { Quality } from '../contract';
import {
  DEFAULT_MIN_VISIBILITY,
  LANDMARK,
  trunkTiltDetail,
  type AngleOptions,
  type Landmark,
  type Side,
} from './angles';

/** 몸통 기울기가 이 값(°)을 넘으면 bad: 다시 측정 대상 (CLAUDE.md 초기값) */
export const MAX_TRUNK_TILT = 10;

/** 몸통 기울기가 이 값(°)을 넘으면 caution. 실측 전 임시값 */
export const CAUTION_TRUNK_TILT = 5;

/** 필요한 점의 visibility 중 가장 낮은 값이 이보다 낮으면 caution. 실측 전 임시값 */
export const CAUTION_VISIBILITY = 0.7;

export interface QualityInput {
  /** 각도·몸통 기울기 계산에 쓴 점들의 visibility. undefined는 값이 없는 점으로 보고 건너뛴다 */
  visibilities: ReadonlyArray<number | undefined>;
  /** 어깨·엉덩이·팔꿈치가 모두 화면 안에 있는지 */
  inFrame: boolean;
  /** 몸통 기울기(°). 계산하지 못했으면 null */
  trunkTilt: number | null;
  /** 계산한 어깨 각도(°). 넘기면 null일 때 bad로 본다. 넘기지 않으면 검사하지 않는다 */
  angle?: number | null;
}

export type QualityReason =
  | 'out_of_frame'
  | 'low_visibility'
  | 'trunk_tilt_unknown'
  | 'trunk_tilt'
  | 'angle_unknown';

export interface QualityResult {
  quality: Quality;
  /** true면 이 프레임의 angle은 버린다(PoseFrame.angle = null) */
  discardAngle: boolean;
  /** quality가 good이 아닌 이유. good이면 빈 배열 */
  reasons: QualityReason[];
}

export interface QualityOptions {
  minVisibility?: number;
  cautionVisibility?: number;
  maxTrunkTilt?: number;
  cautionTrunkTilt?: number;
}

/**
 * 한 프레임의 품질을 정한다.
 * - bad (각도 버림): 화면 밖, visibility가 기준 미만이거나 숫자가 아님, 몸통 기울기 없음,
 *   몸통 기울기 > MAX_TRUNK_TILT, angle이 null로 넘어옴
 * - caution (각도 유지): 가장 낮은 visibility < CAUTION_VISIBILITY, 또는 몸통 기울기 > CAUTION_TRUNK_TILT
 * - good: 그 밖
 */
export function assessQuality(input: QualityInput, opts: QualityOptions = {}): QualityResult {
  const minVis = opts.minVisibility ?? DEFAULT_MIN_VISIBILITY;
  const cautionVis = opts.cautionVisibility ?? CAUTION_VISIBILITY;
  const maxTilt = opts.maxTrunkTilt ?? MAX_TRUNK_TILT;
  const cautionTilt = opts.cautionTrunkTilt ?? CAUTION_TRUNK_TILT;

  const bad: QualityReason[] = [];
  const caution: QualityReason[] = [];

  if (!input.inFrame) bad.push('out_of_frame');

  const known = input.visibilities.filter((v): v is number => v !== undefined);
  if (known.some((v) => !(v >= minVis))) {
    // NaN도 여기서 걸린다
    bad.push('low_visibility');
  } else if (known.some((v) => v < cautionVis)) {
    caution.push('low_visibility');
  }

  const tilt = input.trunkTilt;
  if (tilt === null || !Number.isFinite(tilt)) {
    bad.push('trunk_tilt_unknown');
  } else if (tilt > maxTilt) {
    bad.push('trunk_tilt');
  } else if (tilt > cautionTilt) {
    caution.push('trunk_tilt');
  }

  if (input.angle !== undefined && (input.angle === null || !Number.isFinite(input.angle))) {
    bad.push('angle_unknown');
  }

  if (bad.length > 0) return { quality: 'bad', discardAngle: true, reasons: bad };
  if (caution.length > 0) return { quality: 'caution', discardAngle: false, reasons: caution };
  return { quality: 'good', discardAngle: false, reasons: [] };
}

/**
 * 품질 검사에 넘길 visibility 목록. 각도·몸통 기울기 계산에 실제로 쓰는 점만 넣는다.
 * - 재는 팔(side)의 어깨·팔꿈치·엉덩이: 어깨 각도에 항상 필요
 * - 반대쪽 어깨·엉덩이: trunkTiltDetail이 그 점을 썼을 때만 (4점 중점 선이거나 반대쪽 선)
 * 옆모습에서 반대쪽이 가려져 몸통 기울기를 측정 쪽 선으로 계산했다면 반대쪽 점은 넣지 않는다.
 * 재는 팔의 점이 없으면 NaN을 넣어 bad가 되게 한다.
 */
export function requiredVisibilities(
  landmarks: ReadonlyArray<Landmark | null | undefined>,
  side: Side,
  opts: AngleOptions = {},
): Array<number | undefined> {
  const same =
    side === 'left'
      ? [LANDMARK.leftShoulder, LANDMARK.leftElbow, LANDMARK.leftHip]
      : [LANDMARK.rightShoulder, LANDMARK.rightElbow, LANDMARK.rightHip];
  const opposite =
    side === 'left'
      ? [LANDMARK.rightShoulder, LANDMARK.rightHip]
      : [LANDMARK.leftShoulder, LANDMARK.leftHip];
  const line = trunkTiltDetail(landmarks, { ...opts, side })?.line;
  const usesOpposite = line === 'both' || (line !== undefined && line !== side);
  const idx = usesOpposite ? [...same, ...opposite] : same;
  return idx.map((i) => {
    const p = landmarks[i];
    return p ? p.visibility : NaN;
  });
}
