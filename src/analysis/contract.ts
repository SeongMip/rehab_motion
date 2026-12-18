// A(공간 분석)와 B(시간 분석)를 잇는 약속. 초안이며 1주차에 둘이 합의해 확정한다.
// 이 파일은 Claude가 수정할 수 없다. 바꿀 때는 docs/proposals/에 제안서를 쓰고 사람이 고친다.

export type Motion = 'shoulder_flexion' | 'shoulder_abduction';
export type MoveMode = 'assisted' | 'active'; // 보조 / 능동
export type Quality = 'good' | 'caution' | 'bad'; // 양호 / 주의 / 불량
export type Verdict = 'reached' | 'borderline' | 'not_reached'; // 도달 / 경계 / 미도달

/** A가 프레임마다 내보내고 B가 받는 값 */
export interface PoseFrame {
  t: number; // 프레임 시각(ms)
  angle: number | null; // 어깨 각도(°). 품질 검사에서 버린 프레임은 null
  quality: Quality;
  trunkTilt: number; // 몸통이 수직에서 기운 각도(°)
  inFrame: boolean; // 어깨·엉덩이·팔꿈치가 모두 화면 안에 있는지
}

/** 촬영 준비 점검 결과 (A) */
export interface SetupCheck {
  ok: boolean;
  issues: Array<'out_of_frame' | 'wrong_direction' | 'too_dark' | 'trunk_tilt'>;
}

/** 1회 측정 결과 (B) */
export interface Trial {
  angle: number; // 유지 구간 중앙값
  holdMs: number; // 실제 유지 시간
  quality: Quality;
}

/** 기기 정보 (A) */
export interface DeviceInfo {
  formFactor: 'phone' | 'tablet' | 'pc_webcam';
  os: string;
  browser: string;
  facing: 'user' | 'environment';
  width: number;
  height: number;
  fps: number;
}

/** 서버에 저장하는 측정 결과 (B가 만들고 B가 저장). 영상·사진은 없음 */
export interface MeasurementResult {
  motion: Motion;
  mode: MoveMode;
  trials: Trial[]; // 3회
  finalAngle: number; // 3회 중앙값
  target: number;
  tolerance: number; // 허용오차 E
  verdict: Verdict;
  quality: Quality;
  limitExceeded: boolean; // 제한 각도 초과 여부
  measuredAt: string; // ISO 시각
  device: DeviceInfo;
}
