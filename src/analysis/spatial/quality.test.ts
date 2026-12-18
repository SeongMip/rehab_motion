import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MIN_VISIBILITY,
  LANDMARK,
  shoulderFlexion,
  trunkTilt,
  type Landmark,
} from './angles';
import {
  CAUTION_TRUNK_TILT,
  CAUTION_VISIBILITY,
  MAX_TRUNK_TILT,
  assessQuality,
  requiredVisibilities,
  type QualityInput,
} from './quality';

const ok: QualityInput = { visibilities: [0.99, 0.95, 0.9], inFrame: true, trunkTilt: 0, angle: 90 };

function q(patch: Partial<QualityInput>) {
  return assessQuality({ ...ok, ...patch });
}

describe('기준 상수', () => {
  it('몸통 기울기 bad 기준은 CLAUDE.md 초기값 10°', () => {
    expect(MAX_TRUNK_TILT).toBe(10);
  });
  it('visibility 기준은 angles.ts와 같은 값', () => {
    expect(DEFAULT_MIN_VISIBILITY).toBe(0.5);
  });
  it('caution 기준은 bad 기준보다 느슨하지 않다', () => {
    expect(CAUTION_TRUNK_TILT).toBeLessThan(MAX_TRUNK_TILT);
    expect(CAUTION_VISIBILITY).toBeGreaterThan(DEFAULT_MIN_VISIBILITY);
  });
});

describe('good', () => {
  it('모든 조건이 좋으면 good, 각도 유지', () => {
    expect(q({})).toEqual({ quality: 'good', discardAngle: false, reasons: [] });
  });
  it('angle을 넘기지 않으면 각도는 검사하지 않는다', () => {
    const { angle: _omit, ...noAngle } = ok;
    expect(assessQuality(noAngle).quality).toBe('good');
  });
});

describe('몸통 기울기 경계', () => {
  it('정확히 10°는 bad가 아니다 (초과만 bad)', () => {
    const r = q({ trunkTilt: 10 });
    expect(r.quality).toBe('caution');
    expect(r.discardAngle).toBe(false);
  });
  it('10°를 조금이라도 넘으면 bad, 각도 버림', () => {
    expect(q({ trunkTilt: 10.01 })).toEqual({
      quality: 'bad',
      discardAngle: true,
      reasons: ['trunk_tilt'],
    });
  });
  it('caution 기준 정확히 그 값은 good', () => {
    expect(q({ trunkTilt: CAUTION_TRUNK_TILT }).quality).toBe('good');
  });
  it('caution 기준을 넘으면 caution', () => {
    expect(q({ trunkTilt: CAUTION_TRUNK_TILT + 0.01 })).toEqual({
      quality: 'caution',
      discardAngle: false,
      reasons: ['trunk_tilt'],
    });
  });
  it('기준을 옵션으로 바꿀 수 있다', () => {
    expect(assessQuality({ ...ok, trunkTilt: 12 }, { maxTrunkTilt: 15 }).quality).toBe('caution');
  });
});

describe('visibility', () => {
  it('하나라도 0.5 미만이면 bad, 각도 버림', () => {
    expect(q({ visibilities: [0.99, 0.49] })).toEqual({
      quality: 'bad',
      discardAngle: true,
      reasons: ['low_visibility'],
    });
  });
  it('정확히 0.5는 bad가 아니다 (angles.ts와 같은 기준)', () => {
    expect(q({ visibilities: [0.99, 0.5] }).quality).toBe('caution');
  });
  it('caution 기준 미만이면 caution', () => {
    expect(q({ visibilities: [0.99, CAUTION_VISIBILITY - 0.01] })).toEqual({
      quality: 'caution',
      discardAngle: false,
      reasons: ['low_visibility'],
    });
  });
  it('caution 기준 정확히 그 값은 good', () => {
    expect(q({ visibilities: [CAUTION_VISIBILITY] }).quality).toBe('good');
  });
  it('NaN이면 bad', () => {
    expect(q({ visibilities: [0.99, NaN] }).quality).toBe('bad');
  });
  it('undefined는 건너뛴다', () => {
    expect(q({ visibilities: [0.99, undefined] }).quality).toBe('good');
  });
});

describe('inFrame', () => {
  it('화면 밖이면 bad, 각도 버림', () => {
    expect(q({ inFrame: false })).toEqual({
      quality: 'bad',
      discardAngle: true,
      reasons: ['out_of_frame'],
    });
  });
});

describe('null 입력', () => {
  it('trunkTilt가 null이면 bad', () => {
    expect(q({ trunkTilt: null })).toEqual({
      quality: 'bad',
      discardAngle: true,
      reasons: ['trunk_tilt_unknown'],
    });
  });
  it('trunkTilt가 NaN이면 bad', () => {
    expect(q({ trunkTilt: NaN }).quality).toBe('bad');
  });
  it('angle이 null로 넘어오면 bad', () => {
    expect(q({ angle: null })).toEqual({
      quality: 'bad',
      discardAngle: true,
      reasons: ['angle_unknown'],
    });
  });
});

describe('여러 문제가 겹칠 때', () => {
  it('bad가 하나라도 있으면 caution 이유는 빼고 bad 이유만 모두 돌려준다', () => {
    const r = q({ inFrame: false, trunkTilt: 20, visibilities: [0.6] });
    expect(r.quality).toBe('bad');
    expect(r.reasons).toEqual(['out_of_frame', 'trunk_tilt']);
  });
  it('caution 이유가 둘이면 둘 다', () => {
    const r = q({ trunkTilt: 7, visibilities: [0.6] });
    expect(r.quality).toBe('caution');
    expect(r.reasons).toEqual(['low_visibility', 'trunk_tilt']);
  });
});

describe('requiredVisibilities', () => {
  function pose(pts: Partial<Record<keyof typeof LANDMARK, Landmark>>) {
    const arr: Array<Landmark | undefined> = new Array(33).fill(undefined);
    for (const [name, p] of Object.entries(pts)) arr[LANDMARK[name as keyof typeof LANDMARK]] = p;
    return arr;
  }
  // 정면: 6점이 모두 보임. 값으로 어느 점이 들어갔는지 구분한다
  const front = pose({
    leftShoulder: { x: 0.6, y: 0.4, visibility: 0.91 },
    rightShoulder: { x: 0.4, y: 0.4, visibility: 0.92 },
    leftHip: { x: 0.58, y: 0.7, visibility: 0.93 },
    rightHip: { x: 0.42, y: 0.7, visibility: 0.94 },
    leftElbow: { x: 0.8, y: 0.4, visibility: 0.95 },
    rightElbow: { x: 0.2, y: 0.4, visibility: 0.96 },
  });
  // 오른쪽 옆모습: 왼쪽 어깨·엉덩이·팔꿈치는 몸에 가려 visibility가 낮다
  const sideView = pose({
    rightShoulder: { x: 0.5, y: 0.4, visibility: 0.92 },
    rightHip: { x: 0.5, y: 0.7, visibility: 0.94 },
    rightElbow: { x: 0.7, y: 0.4, visibility: 0.96 },
    leftShoulder: { x: 0.52, y: 0.4, visibility: 0.1 },
    leftHip: { x: 0.52, y: 0.7, visibility: 0.2 },
    leftElbow: { x: 0.6, y: 0.45, visibility: 0.05 },
  });

  it('4점 중점 선을 쓴 정면: 재는 팔 3점 + 반대쪽 어깨·엉덩이', () => {
    expect(requiredVisibilities(front, 'right')).toEqual([0.92, 0.96, 0.94, 0.91, 0.93]);
    expect(requiredVisibilities(front, 'left')).toEqual([0.91, 0.95, 0.93, 0.92, 0.94]);
  });
  it('반대쪽 팔꿈치는 넣지 않는다', () => {
    expect(requiredVisibilities(front, 'right')).not.toContain(0.95);
  });
  it('옆모습에서 반대쪽이 가려지면 측정 쪽 3점만 넣는다', () => {
    expect(requiredVisibilities(sideView, 'right')).toEqual([0.92, 0.96, 0.94]);
  });
  it('옆모습 반대쪽 가림이어도 bad가 아니다 (trunkTilt와 같은 점 기준)', () => {
    const r = assessQuality({
      visibilities: requiredVisibilities(sideView, 'right'),
      inFrame: true,
      trunkTilt: trunkTilt(sideView, { side: 'right' }),
      angle: shoulderFlexion(sideView, 'right'),
    });
    expect(r).toEqual({ quality: 'good', discardAngle: false, reasons: [] });
  });
  it('측정 쪽 엉덩이가 가려지면 몸통 기울기는 반대쪽 선으로 나와도 bad', () => {
    const lm = pose({
      rightShoulder: { x: 0.5, y: 0.4, visibility: 0.92 },
      rightHip: { x: 0.5, y: 0.7, visibility: 0.2 },
      rightElbow: { x: 0.7, y: 0.4, visibility: 0.96 },
      leftShoulder: { x: 0.52, y: 0.4, visibility: 0.9 },
      leftHip: { x: 0.52, y: 0.7, visibility: 0.9 },
    });
    // 몸통 기울기는 왼쪽 선으로 계산되므로 왼쪽 점도 포함된다
    expect(requiredVisibilities(lm, 'right')).toEqual([0.92, 0.96, 0.2, 0.9, 0.9]);
    const r = assessQuality({
      visibilities: requiredVisibilities(lm, 'right'),
      inFrame: true,
      trunkTilt: trunkTilt(lm, { side: 'right' }),
      angle: shoulderFlexion(lm, 'right'),
    });
    expect(r.quality).toBe('bad');
    expect(r.reasons).toEqual(['low_visibility', 'angle_unknown']);
  });
  it('반대쪽이 0.5~0.7 사이로 흐릿하게 보여 중점 선을 쓰면 caution', () => {
    const lm = pose({
      rightShoulder: { x: 0.5, y: 0.4, visibility: 0.92 },
      rightHip: { x: 0.5, y: 0.7, visibility: 0.94 },
      rightElbow: { x: 0.7, y: 0.4, visibility: 0.96 },
      leftShoulder: { x: 0.52, y: 0.4, visibility: 0.6 },
      leftHip: { x: 0.52, y: 0.7, visibility: 0.6 },
    });
    expect(
      assessQuality({
        visibilities: requiredVisibilities(lm, 'right'),
        inFrame: true,
        trunkTilt: trunkTilt(lm, { side: 'right' }),
      }).quality,
    ).toBe('caution');
  });
  it('점이 없으면 NaN이 들어가 bad가 된다', () => {
    const v = requiredVisibilities([], 'right');
    expect(v).toHaveLength(3);
    expect(v.every((x) => Number.isNaN(x))).toBe(true);
    expect(assessQuality({ ...ok, visibilities: v }).quality).toBe('bad');
  });
  it('visibility 기준 옵션을 몸통 선 선택에도 쓴다', () => {
    // 기준을 0.05로 낮추면 옆모습의 가려진 점도 쓸 수 있어 중점 선이 되고 반대쪽 점이 들어간다
    expect(requiredVisibilities(sideView, 'right', { minVisibility: 0.05 })).toEqual([
      0.92, 0.96, 0.94, 0.1, 0.2,
    ]);
  });
});
