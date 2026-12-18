import { describe, expect, it } from 'vitest';
import { LANDMARK, type Landmark } from './angles';
import {
  EDGE_MARGIN,
  FRONT_VIEW_MIN_RATIO,
  MIN_BRIGHTNESS,
  SETUP_MAX_TRUNK_TILT,
  SIDE_VIEW_MAX_RATIO,
  checkSetup,
  expectedDirection,
  isInFrame,
  viewDirection,
  type SetupInput,
} from './setup';

// 손으로 만든 좌표. 경계값 시험이 부동소수 오차 없이 떨어지도록 2의 거듭제곱 분수를 쓴다.

type Name = keyof typeof LANDMARK;
type Pts = Partial<Record<Name, Landmark>>;

function pose(pts: Pts): Array<Landmark | undefined> {
  const arr: Array<Landmark | undefined> = new Array(33).fill(undefined);
  for (const [name, p] of Object.entries(pts)) arr[LANDMARK[name as Name]] = p;
  return arr;
}

const V = 0.99;
const HIDDEN = 0.1;

// 오른쪽 옆모습: 몸통 길이 0.5, 위팔 0.125, 팔은 내린 상태. 왼쪽은 몸에 가려짐
const sideView: Pts = {
  rightShoulder: { x: 0.5, y: 0.25, visibility: V },
  rightHip: { x: 0.5, y: 0.75, visibility: V },
  rightElbow: { x: 0.5, y: 0.375, visibility: V },
  leftShoulder: { x: 0.5, y: 0.25, visibility: HIDDEN },
  leftHip: { x: 0.5, y: 0.75, visibility: HIDDEN },
  leftElbow: { x: 0.5, y: 0.375, visibility: HIDDEN },
};

// 정면: 양 어깨 가로 거리 0.25, 몸통 길이 0.5 → 비율 0.5
const frontView: Pts = {
  rightShoulder: { x: 0.375, y: 0.25, visibility: V },
  leftShoulder: { x: 0.625, y: 0.25, visibility: V },
  rightHip: { x: 0.375, y: 0.75, visibility: V },
  leftHip: { x: 0.625, y: 0.75, visibility: V },
  rightElbow: { x: 0.375, y: 0.375, visibility: V },
  leftElbow: { x: 0.625, y: 0.375, visibility: V },
};

function input(pts: Pts, patch: Partial<SetupInput> = {}): SetupInput {
  return {
    landmarks: pose(pts),
    motion: 'shoulder_flexion',
    side: 'right',
    brightness: 128,
    ...patch,
  };
}

describe('ok = true', () => {
  it('굽힘 + 옆모습 + 밝음 + 똑바로', () => {
    expect(checkSetup(input(sideView))).toEqual({ ok: true, issues: [] });
  });
  it('벌림 + 정면 + 밝음 + 똑바로', () => {
    expect(checkSetup(input(frontView, { motion: 'shoulder_abduction' }))).toEqual({
      ok: true,
      issues: [],
    });
  });
  it('왼팔 측정도 같은 기준', () => {
    expect(checkSetup(input(frontView, { motion: 'shoulder_abduction', side: 'left' })).ok).toBe(
      true,
    );
  });
});

describe('out_of_frame', () => {
  it('측정 쪽 팔꿈치가 없으면', () => {
    const { rightElbow: _omit, ...rest } = sideView;
    expect(checkSetup(input(rest)).issues).toEqual(['out_of_frame']);
  });
  it('측정 쪽 엉덩이의 visibility가 낮으면', () => {
    const r = checkSetup(input({ ...sideView, rightHip: { x: 0.5, y: 0.75, visibility: 0.2 } }));
    expect(r.ok).toBe(false);
    expect(r.issues).toContain('out_of_frame');
  });
  it('측정 쪽 점이 안 보이면 방향은 판단하지 않는다 (wrong_direction을 내지 않음)', () => {
    const { rightShoulder: _omit, ...rest } = sideView;
    expect(checkSetup(input(rest)).issues).toEqual(['out_of_frame']);
  });
  it('반대쪽 팔꿈치는 보지 않는다', () => {
    expect(isInFrame(pose(sideView), 'right')).toBe(true);
  });
  it('가장자리 여백 경계: 정확히 여백 위치는 화면 안', () => {
    const lm = pose({ ...sideView, rightHip: { x: 0.5, y: 1 - EDGE_MARGIN, visibility: V } });
    expect(isInFrame(lm, 'right')).toBe(true);
  });
  it('가장자리 여백 경계: 여백보다 가장자리에 붙으면 화면 밖', () => {
    const lm = pose({ ...sideView, rightHip: { x: 0.5, y: 1 - EDGE_MARGIN + 0.001, visibility: V } });
    expect(isInFrame(lm, 'right')).toBe(false);
  });
  it('왼쪽 가장자리', () => {
    expect(isInFrame(pose({ ...sideView, rightElbow: { x: 0.01, y: 0.375, visibility: V } }), 'right')).toBe(
      false,
    );
  });
  it('좌표가 화면 밖(음수)이면', () => {
    expect(isInFrame(pose({ ...sideView, rightShoulder: { x: 0.5, y: -0.1, visibility: V } }), 'right')).toBe(
      false,
    );
  });
});

describe('out_of_frame: 팔을 머리 위로 들 여유', () => {
  // 여백 0으로 두고 경계만 본다. 어깨 y = 0.25
  const opts = { edgeMargin: 0 };
  it('어깨 위 여유가 위팔 길이와 같으면 통과', () => {
    const lm = pose({ ...sideView, rightElbow: { x: 0.5, y: 0.5, visibility: V } }); // 위팔 0.25
    expect(isInFrame(lm, 'right', opts)).toBe(true);
  });
  it('위팔이 여유보다 조금이라도 길면 화면 밖', () => {
    const lm = pose({ ...sideView, rightElbow: { x: 0.5, y: 0.5078125, visibility: V } }); // 위팔 0.2578125
    expect(isInFrame(lm, 'right', opts)).toBe(false);
  });
  it('기본 여백에서 어깨가 화면 위쪽에 너무 붙어 있으면 out_of_frame', () => {
    const r = checkSetup(
      input({
        ...sideView,
        rightShoulder: { x: 0.5, y: 0.125, visibility: V },
        rightElbow: { x: 0.5, y: 0.25, visibility: V }, // 위팔 0.125, 여유 0.125 - 0.125 = 0 < 여백
      }),
    );
    expect(r.issues).toContain('out_of_frame');
  });
  it('세로 화면 비율을 반영해 위팔 길이를 잰다', () => {
    // 팔을 옆으로 뻗은 상태: 정규화 가로 거리 0.125. 세로 화면(9:16)에서는 실제 길이가 짧아진다
    const lm = pose({ ...sideView, rightShoulder: { x: 0.5, y: 0.125, visibility: V }, rightElbow: { x: 0.625, y: 0.125, visibility: V } });
    expect(isInFrame(lm, 'right', { edgeMargin: 0 })).toBe(true); // 0.125 - 0.125 = 0
    expect(isInFrame(lm, 'right', { edgeMargin: 0.05, aspectRatio: 9 / 16 })).toBe(true); // 0.125 - 0.0703 ≥ 0.05
    expect(isInFrame(lm, 'right', { edgeMargin: 0.05 })).toBe(false); // 0.125 - 0.125 < 0.05
  });
});

describe('viewDirection: 옆모습/정면 판별', () => {
  it('반대쪽 어깨가 가려지면 옆모습', () => {
    expect(viewDirection(pose(sideView), 'right')).toBe('side');
  });
  it('양 어깨가 다 보여도 가로 거리가 짧으면 옆모습', () => {
    const lm = pose({ ...sideView, leftShoulder: { x: 0.5625, y: 0.25, visibility: V } }); // 비율 0.125
    expect(viewDirection(lm, 'right')).toBe('side');
  });
  it('옆모습 경계: 비율이 정확히 SIDE_VIEW_MAX_RATIO면 옆모습', () => {
    expect(SIDE_VIEW_MAX_RATIO).toBe(0.25);
    const lm = pose({ ...sideView, leftShoulder: { x: 0.625, y: 0.25, visibility: V } }); // 0.125 / 0.5
    expect(viewDirection(lm, 'right')).toBe('side');
  });
  it('옆모습 경계를 넘고 정면 경계 아래면 unclear', () => {
    const lm = pose({ ...sideView, leftShoulder: { x: 0.6875, y: 0.25, visibility: V } }); // 0.375
    expect(viewDirection(lm, 'right')).toBe('unclear');
  });
  it('정면 경계: 비율이 정확히 FRONT_VIEW_MIN_RATIO면 정면', () => {
    expect(FRONT_VIEW_MIN_RATIO).toBe(0.5);
    expect(viewDirection(pose(frontView), 'right')).toBe('front');
  });
  it('정면 경계 바로 아래는 unclear', () => {
    const lm = pose({ ...frontView, leftShoulder: { x: 0.62, y: 0.25, visibility: V } });
    expect(viewDirection(lm, 'right')).toBe('unclear');
  });
  it('어깨가 넓게 보이면 정면', () => {
    const lm = pose({ ...frontView, leftShoulder: { x: 0.75, y: 0.25, visibility: V } });
    expect(viewDirection(lm, 'right')).toBe('front');
  });
  it('측정 쪽 어깨나 엉덩이가 없으면 unclear', () => {
    const { rightHip: _omit, ...rest } = frontView;
    expect(viewDirection(pose(rest), 'right')).toBe('unclear');
  });
  it('동작별 기대 방향', () => {
    expect(expectedDirection('shoulder_flexion')).toBe('side');
    expect(expectedDirection('shoulder_abduction')).toBe('front');
  });
});

describe('wrong_direction', () => {
  it('굽힘인데 정면이면', () => {
    expect(checkSetup(input(frontView)).issues).toEqual(['wrong_direction']);
  });
  it('벌림인데 옆모습이면', () => {
    expect(checkSetup(input(sideView, { motion: 'shoulder_abduction' })).issues).toEqual([
      'wrong_direction',
    ]);
  });
  it('방향이 애매하면(unclear) 굽힘·벌림 모두 wrong_direction', () => {
    const pts = { ...sideView, leftShoulder: { x: 0.6875, y: 0.25, visibility: V } };
    expect(checkSetup(input(pts)).issues).toEqual(['wrong_direction']);
    expect(checkSetup(input(pts, { motion: 'shoulder_abduction' })).issues).toEqual([
      'wrong_direction',
    ]);
  });
});

describe('too_dark', () => {
  it('정확히 기준값이면 통과', () => {
    expect(MIN_BRIGHTNESS).toBe(50);
    expect(checkSetup(input(sideView, { brightness: MIN_BRIGHTNESS })).ok).toBe(true);
  });
  it('기준보다 낮으면 too_dark', () => {
    expect(checkSetup(input(sideView, { brightness: MIN_BRIGHTNESS - 0.1 }))).toEqual({
      ok: false,
      issues: ['too_dark'],
    });
  });
  it('밝기가 숫자가 아니면 too_dark', () => {
    expect(checkSetup(input(sideView, { brightness: NaN })).issues).toEqual(['too_dark']);
  });
});

describe('trunk_tilt', () => {
  // 오른쪽 선만 보이는 옆모습에서 엉덩이 위치로 기울기를 만든다. 몸통 세로 길이 0.5
  function tilted(deg: number): Pts {
    const dx = 0.5 * Math.tan((deg * Math.PI) / 180);
    return {
      ...sideView,
      rightHip: { x: 0.5 - dx, y: 0.75, visibility: V },
    };
  }
  it('기준은 CLAUDE.md 초기값 10°', () => {
    expect(SETUP_MAX_TRUNK_TILT).toBe(10);
  });
  it('10° 바로 아래는 통과', () => {
    expect(checkSetup(input(tilted(9.99))).ok).toBe(true);
  });
  it('10°를 넘으면 trunk_tilt', () => {
    expect(checkSetup(input(tilted(10.01)))).toEqual({ ok: false, issues: ['trunk_tilt'] });
  });
  it('정면에서도 양쪽 중점 선으로 판단한다', () => {
    const dx = 0.5 * Math.tan((15 * Math.PI) / 180);
    // 어깨를 옆으로 밀면 몸통 길이가 늘어 비율이 줄어드므로, 정면으로 판별되게 어깨 폭을 넓힌다
    const pts: Pts = {
      ...frontView,
      rightShoulder: { x: 0.375 + dx, y: 0.25, visibility: V },
      leftShoulder: { x: 0.75 + dx, y: 0.25, visibility: V },
      rightElbow: { x: 0.375 + dx, y: 0.375, visibility: V },
      leftElbow: { x: 0.75 + dx, y: 0.375, visibility: V },
    };
    expect(checkSetup(input(pts, { motion: 'shoulder_abduction' })).issues).toEqual(['trunk_tilt']);
  });
});

describe('여러 문제가 겹칠 때', () => {
  it('contract 정의 순서로 모두 돌려준다', () => {
    const dx = 0.5 * Math.tan((20 * Math.PI) / 180);
    const pts: Pts = {
      ...frontView,
      leftShoulder: { x: 0.75, y: 0.25, visibility: V }, // 정면으로 판별되게 어깨 폭을 넓힘
      rightHip: { x: 0.375 - dx, y: 0.75, visibility: V },
      leftHip: { x: 0.625 - dx, y: 0.75, visibility: V },
      rightElbow: { x: 0.375, y: 0.995, visibility: V }, // 아래 가장자리
    };
    expect(checkSetup(input(pts, { brightness: 10 }))).toEqual({
      ok: false,
      issues: ['out_of_frame', 'wrong_direction', 'too_dark', 'trunk_tilt'],
    });
  });
});
