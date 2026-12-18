import { describe, expect, it } from 'vitest';
import {
  LANDMARK,
  angleAt,
  motionAngle,
  shoulderAbduction,
  shoulderFlexion,
  trunkTilt,
  trunkTiltDetail,
  type Landmark,
} from './angles';

// 손으로 만든 기하 케이스. 기대값은 좌표에서 직접 계산되는 값이다.

type Pts = Partial<Record<keyof typeof LANDMARK, Landmark>>;

function pose(pts: Pts): Array<Landmark | undefined> {
  const arr: Array<Landmark | undefined> = new Array(33).fill(undefined);
  for (const [name, p] of Object.entries(pts)) {
    arr[LANDMARK[name as keyof typeof LANDMARK]] = p;
  }
  return arr;
}

const V = 0.99;
const S = { x: 0.5, y: 0.4, visibility: V }; // 어깨
const H = { x: 0.5, y: 0.7, visibility: V }; // 엉덩이 (어깨 바로 아래)

/** 오른팔 위치만 바꾼 옆모습 */
function rightArm(elbow: Landmark): Array<Landmark | undefined> {
  return pose({ rightShoulder: S, rightHip: H, rightElbow: elbow });
}

describe('angleAt', () => {
  it('직각', () => {
    expect(angleAt({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 })).toBeCloseTo(90, 6);
  });
  it('길이가 0인 벡터는 null', () => {
    expect(angleAt({ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 })).toBeNull();
  });
});

describe('shoulderFlexion (옆모습)', () => {
  it('팔을 내리면 0°', () => {
    expect(shoulderFlexion(rightArm({ x: 0.5, y: 0.6, visibility: V }), 'right')).toBeCloseTo(0, 6);
  });
  it('팔을 앞으로 수평이면 90°', () => {
    expect(shoulderFlexion(rightArm({ x: 0.7, y: 0.4, visibility: V }), 'right')).toBeCloseTo(90, 6);
  });
  it('팔을 머리 위로 곧게 들면 180°', () => {
    expect(shoulderFlexion(rightArm({ x: 0.5, y: 0.2, visibility: V }), 'right')).toBeCloseTo(180, 6);
  });
  it('45° 방향', () => {
    expect(shoulderFlexion(rightArm({ x: 0.6, y: 0.5, visibility: V }), 'right')).toBeCloseTo(45, 6);
  });
  it('135° 방향', () => {
    expect(shoulderFlexion(rightArm({ x: 0.6, y: 0.3, visibility: V }), 'right')).toBeCloseTo(135, 6);
  });
  it('팔이 화면 왼쪽으로 가도(반대 방향 옆모습) 같은 각도', () => {
    expect(shoulderFlexion(rightArm({ x: 0.3, y: 0.4, visibility: V }), 'right')).toBeCloseTo(90, 6);
  });
  it('몸통이 기울어도 엉덩이-어깨 선 기준으로 잰다', () => {
    // 엉덩이를 오른쪽 아래 45°에 두고, 팔꿈치를 그 선과 직각으로 둔다
    const lm = pose({
      rightShoulder: { x: 0.5, y: 0.5, visibility: V },
      rightHip: { x: 0.6, y: 0.6, visibility: V },
      rightElbow: { x: 0.6, y: 0.4, visibility: V },
    });
    expect(shoulderFlexion(lm, 'right')).toBeCloseTo(90, 6);
  });
});

describe('좌우 팔', () => {
  const lm = pose({
    leftShoulder: { x: 0.6, y: 0.4, visibility: V },
    leftHip: { x: 0.6, y: 0.7, visibility: V },
    leftElbow: { x: 0.8, y: 0.4, visibility: V }, // 왼팔 90°
    rightShoulder: { x: 0.4, y: 0.4, visibility: V },
    rightHip: { x: 0.4, y: 0.7, visibility: V },
    rightElbow: { x: 0.4, y: 0.6, visibility: V }, // 오른팔 0°
  });
  it('왼팔은 왼쪽 점만 쓴다', () => {
    expect(shoulderAbduction(lm, 'left')).toBeCloseTo(90, 6);
  });
  it('오른팔은 오른쪽 점만 쓴다', () => {
    expect(shoulderAbduction(lm, 'right')).toBeCloseTo(0, 6);
  });
  it('반대쪽 점이 없어도 계산된다', () => {
    const onlyLeft = pose({
      leftShoulder: { x: 0.6, y: 0.4, visibility: V },
      leftHip: { x: 0.6, y: 0.7, visibility: V },
      leftElbow: { x: 0.6, y: 0.2, visibility: V },
    });
    expect(shoulderAbduction(onlyLeft, 'left')).toBeCloseTo(180, 6);
    expect(shoulderAbduction(onlyLeft, 'right')).toBeNull();
  });
});

describe('shoulderAbduction (정면)', () => {
  it('팔을 옆으로 수평이면 90°', () => {
    const lm = pose({
      rightShoulder: { x: 0.4, y: 0.4, visibility: V },
      rightHip: { x: 0.42, y: 0.7, visibility: V },
      rightElbow: { x: 0.2, y: 0.4, visibility: V },
    });
    // 엉덩이가 살짝 안쪽이라 정확히 90°가 아님: atan(0.02/0.3)만큼 큼
    const expected = 90 + (Math.atan(0.02 / 0.3) * 180) / Math.PI;
    expect(shoulderAbduction(lm, 'right')).toBeCloseTo(expected, 6);
  });
});

describe('motionAngle', () => {
  it('굽힘과 벌림 모두 같은 계산식', () => {
    const lm = rightArm({ x: 0.7, y: 0.4, visibility: V });
    expect(motionAngle('shoulder_flexion', lm, 'right')).toBeCloseTo(90, 6);
    expect(motionAngle('shoulder_abduction', lm, 'right')).toBeCloseTo(90, 6);
  });
});

describe('화면 비율', () => {
  it('정규화 좌표에서 45°로 보여도 가로가 넓으면 실제 각도가 달라진다', () => {
    // 정규화 좌표 (0.1, 0.1) 이동이 16:9 화면에서는 가로가 1.777...배 길다
    const lm = rightArm({ x: 0.6, y: 0.5, visibility: V });
    const aspect = 16 / 9;
    const expected = (Math.atan2(0.1 * aspect, 0.1) * 180) / Math.PI;
    expect(shoulderFlexion(lm, 'right', { aspectRatio: aspect })).toBeCloseTo(expected, 6);
  });
});

describe('null 처리', () => {
  it('팔꿈치가 없으면 null', () => {
    expect(shoulderFlexion(pose({ rightShoulder: S, rightHip: H }), 'right')).toBeNull();
  });
  it('빈 배열이면 null', () => {
    expect(shoulderFlexion([], 'right')).toBeNull();
    expect(trunkTilt([])).toBeNull();
  });
  it('visibility가 기준보다 낮으면 null', () => {
    expect(shoulderFlexion(rightArm({ x: 0.7, y: 0.4, visibility: 0.2 }), 'right')).toBeNull();
  });
  it('기준값을 바꾸면 그 기준으로 거른다', () => {
    const lm = rightArm({ x: 0.7, y: 0.4, visibility: 0.2 });
    expect(shoulderFlexion(lm, 'right', { minVisibility: 0.1 })).toBeCloseTo(90, 6);
  });
  it('visibility가 없으면 점을 쓴다', () => {
    const lm = pose({
      rightShoulder: { x: 0.5, y: 0.4 },
      rightHip: { x: 0.5, y: 0.7 },
      rightElbow: { x: 0.7, y: 0.4 },
    });
    expect(shoulderFlexion(lm, 'right')).toBeCloseTo(90, 6);
  });
  it('visibility가 NaN이면 null', () => {
    expect(shoulderFlexion(rightArm({ x: 0.7, y: 0.4, visibility: NaN }), 'right')).toBeNull();
  });
  it('좌표가 NaN이면 null', () => {
    expect(shoulderFlexion(rightArm({ x: NaN, y: 0.4, visibility: V }), 'right')).toBeNull();
  });
  it('팔꿈치가 어깨와 같은 위치면 null', () => {
    expect(shoulderFlexion(rightArm({ x: 0.5, y: 0.4, visibility: V }), 'right')).toBeNull();
  });
});

describe('trunkTilt', () => {
  const upright = {
    leftShoulder: { x: 0.6, y: 0.4, visibility: V },
    rightShoulder: { x: 0.4, y: 0.4, visibility: V },
    leftHip: { x: 0.58, y: 0.7, visibility: V },
    rightHip: { x: 0.42, y: 0.7, visibility: V },
  };
  it('똑바로 서면 0°', () => {
    expect(trunkTilt(pose(upright))).toBeCloseTo(0, 6);
  });
  it('어깨 중점이 오른쪽으로 0.3, 위로 0.3이면 45°', () => {
    const lm = pose({
      ...upright,
      leftShoulder: { x: 0.9, y: 0.4, visibility: V },
      rightShoulder: { x: 0.7, y: 0.4, visibility: V },
    });
    expect(trunkTilt(lm)).toBeCloseTo(45, 6);
  });
  it('왼쪽으로 기울어도 같은 크기', () => {
    const lm = pose({
      ...upright,
      leftShoulder: { x: 0.3, y: 0.4, visibility: V },
      rightShoulder: { x: 0.1, y: 0.4, visibility: V },
    });
    expect(trunkTilt(lm)).toBeCloseTo(45, 6);
  });
  it('작은 기울기: tan⁻¹(0.05/0.3)', () => {
    const lm = pose({
      ...upright,
      leftShoulder: { x: 0.65, y: 0.4, visibility: V },
      rightShoulder: { x: 0.45, y: 0.4, visibility: V },
    });
    expect(trunkTilt(lm)).toBeCloseTo((Math.atan(0.05 / 0.3) * 180) / Math.PI, 6);
  });
  it('옆모습처럼 좌우 점이 겹쳐도 계산된다', () => {
    const lm = pose({
      leftShoulder: S,
      rightShoulder: S,
      leftHip: H,
      rightHip: H,
    });
    expect(trunkTilt(lm)).toBeCloseTo(0, 6);
  });
  it('엉덩이 한 점이 낮은 신뢰도면 남은 쪽 선으로 계산', () => {
    const lm = pose({ ...upright, rightHip: { x: 0.42, y: 0.7, visibility: 0.1 } });
    // 왼쪽 선: 어깨 (0.6, 0.4), 엉덩이 (0.58, 0.7)
    expect(trunkTiltDetail(lm)).toEqual({
      tilt: expect.closeTo((Math.atan(0.02 / 0.3) * 180) / Math.PI, 6),
      line: 'left',
    });
  });
  it('어깨 한 점이 없으면 남은 쪽 선으로 계산', () => {
    const { leftShoulder: _omit, ...rest } = upright;
    expect(trunkTiltDetail(pose(rest))).toEqual({
      tilt: expect.closeTo((Math.atan(0.02 / 0.3) * 180) / Math.PI, 6),
      line: 'right',
    });
  });
  it('4점이 모두 보이면 중점 선을 쓴다', () => {
    expect(trunkTiltDetail(pose(upright), { side: 'right' })?.line).toBe('both');
  });
  it('네 점이 모두 없으면 null', () => {
    expect(trunkTiltDetail([])).toBeNull();
  });
});

describe('trunkTilt 옆모습 (반대쪽 가림)', () => {
  // 오른쪽 옆모습: 오른쪽 어깨·엉덩이는 보이고, 왼쪽은 몸에 가려 visibility가 낮다
  const hidden = 0.1;
  const rightVisible = {
    rightShoulder: { x: 0.55, y: 0.4, visibility: V },
    rightHip: { x: 0.5, y: 0.7, visibility: V },
  };
  const leftVisible = {
    leftShoulder: { x: 0.5, y: 0.4, visibility: V },
    leftHip: { x: 0.5, y: 0.7, visibility: V },
  };
  const rightTilt = (Math.atan(0.05 / 0.3) * 180) / Math.PI;

  it('반대쪽이 가려져도 측정 쪽 선으로 계산된다', () => {
    const lm = pose({
      ...rightVisible,
      leftShoulder: { x: 0.53, y: 0.4, visibility: hidden },
      leftHip: { x: 0.5, y: 0.7, visibility: hidden },
    });
    expect(trunkTiltDetail(lm, { side: 'right' })).toEqual({
      tilt: expect.closeTo(rightTilt, 6),
      line: 'right',
    });
    expect(trunkTilt(lm, { side: 'right' })).toBeCloseTo(rightTilt, 6);
  });
  it('측정 쪽만 보이면 측정 쪽 선', () => {
    expect(trunkTiltDetail(pose(rightVisible), { side: 'right' })?.line).toBe('right');
  });
  it('측정 반대쪽만 보이면 반대쪽 선으로라도 계산', () => {
    expect(trunkTiltDetail(pose(leftVisible), { side: 'right' })).toEqual({
      tilt: expect.closeTo(0, 6),
      line: 'left',
    });
  });
  it('side를 주지 않아도 보이는 쪽 선을 쓴다', () => {
    expect(trunkTiltDetail(pose(rightVisible))?.line).toBe('right');
  });
  it('어깨는 오른쪽만, 엉덩이는 왼쪽만 보이면 null (서로 다른 쪽 점은 잇지 않는다)', () => {
    const lm = pose({
      rightShoulder: rightVisible.rightShoulder,
      leftHip: leftVisible.leftHip,
    });
    expect(trunkTiltDetail(lm, { side: 'right' })).toBeNull();
    expect(trunkTilt(lm, { side: 'right' })).toBeNull();
  });
  it('어깨는 왼쪽만, 엉덩이는 오른쪽만 보여도 null', () => {
    const lm = pose({
      leftShoulder: leftVisible.leftShoulder,
      rightHip: rightVisible.rightHip,
      rightShoulder: { x: 0.55, y: 0.4, visibility: hidden },
      leftHip: { x: 0.5, y: 0.7, visibility: hidden },
    });
    expect(trunkTilt(lm, { side: 'left' })).toBeNull();
  });
  it('한쪽 선의 어깨와 엉덩이가 같은 위치면 null', () => {
    const lm = pose({
      rightShoulder: { x: 0.5, y: 0.5, visibility: V },
      rightHip: { x: 0.5, y: 0.5, visibility: V },
    });
    expect(trunkTilt(lm, { side: 'right' })).toBeNull();
  });
});
