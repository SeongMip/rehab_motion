// 기기 정보 기록: 측정마다 어떤 기기·브라우저·카메라로 쟀는지 contract의 DeviceInfo로 남긴다.
// 기획서 15장 "기종별 성능 차이 → 측정마다 기기 정보 기록".
// 화면에서 navigator.userAgent, navigator.maxTouchPoints, MediaStreamTrack.getSettings() 값을 꺼내 넘긴다.
// 이 함수는 브라우저 API를 직접 부르지 않는 순수 함수다. 영상은 받지 않는다.

import type { DeviceInfo } from '../contract';

/** MediaStreamTrack.getSettings()에서 쓰는 값만 */
export interface CameraSettings {
  facingMode?: string;
  width?: number;
  height?: number;
  frameRate?: number;
}

export interface DeviceInput {
  userAgent: string;
  /** navigator.maxTouchPoints. iPadOS는 userAgent가 Mac과 같아서 이 값으로 구분한다 */
  maxTouchPoints?: number;
  camera: CameraSettings;
  /** 실제로 자세 추정을 돌린 초당 프레임 수. 있으면 camera.frameRate보다 우선한다 */
  measuredFps?: number;
}

function positive(n: number | undefined): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0;
}

function isIPadOSDesktopMode(ua: string, touch: number | undefined): boolean {
  return /Macintosh/.test(ua) && (touch ?? 0) > 1;
}

export function detectFormFactor(ua: string, maxTouchPoints?: number): DeviceInfo['formFactor'] {
  if (/iPhone|iPod/.test(ua)) return 'phone';
  if (/iPad/.test(ua) || isIPadOSDesktopMode(ua, maxTouchPoints)) return 'tablet';
  if (/Android/.test(ua)) return /Mobile/.test(ua) ? 'phone' : 'tablet';
  return 'pc_webcam';
}

export function detectOS(ua: string, maxTouchPoints?: number): string {
  const ios = ua.match(/(iPhone|iPad|iPod).*? OS (\d+)[_.](\d+)/);
  if (ios) return `${ios[1] === 'iPad' ? 'iPadOS' : 'iOS'} ${ios[2]}.${ios[3]}`;
  if (isIPadOSDesktopMode(ua, maxTouchPoints)) return 'iPadOS';
  const android = ua.match(/Android (\d+(?:\.\d+)?)/);
  if (android) return `Android ${android[1]}`;
  if (/Android/.test(ua)) return 'Android';
  if (/Windows NT/.test(ua)) return 'Windows';
  if (/CrOS/.test(ua)) return 'ChromeOS';
  if (/Mac OS X|Macintosh/.test(ua)) return 'macOS';
  if (/Linux/.test(ua)) return 'Linux';
  return 'unknown';
}

/** 순서가 중요하다: 앱 내 브라우저와 파생 브라우저를 Chrome·Safari보다 먼저 본다 */
const BROWSERS: Array<[name: string, re: RegExp]> = [
  ['KakaoTalk', /KAKAOTALK(?:[ /](\d+))?/],
  ['Naver', /NAVER\((?:inapp|higgs)/],
  ['Samsung Internet', /SamsungBrowser\/(\d+)/],
  ['Edge', /Edg(?:e|A|iOS)?\/(\d+)/],
  ['Chrome', /CriOS\/(\d+)/],
  ['Firefox', /(?:FxiOS|Firefox)\/(\d+)/],
  ['Chrome', /Chrome\/(\d+)/],
  ['Safari', /Version\/(\d+)[.\d]* .*Safari/],
];

export function detectBrowser(ua: string): string {
  for (const [name, re] of BROWSERS) {
    const m = ua.match(re);
    if (m) return m[1] ? `${name} ${m[1]}` : name;
  }
  return 'unknown';
}

/**
 * 카메라 방향. 'environment'(후면)만 후면으로 보고, 값이 없거나 다른 값이면 'user'(전면)로 둔다.
 * PC 웹캠은 facingMode를 주지 않는 경우가 많아서다.
 */
export function detectFacing(facingMode: string | undefined): DeviceInfo['facing'] {
  return facingMode === 'environment' ? 'environment' : 'user';
}

/** 측정 결과에 붙일 기기 정보. 값을 모르면 width·height·fps는 0 */
export function buildDeviceInfo(input: DeviceInput): DeviceInfo {
  const { userAgent: ua, maxTouchPoints, camera } = input;
  const fps = positive(input.measuredFps)
    ? input.measuredFps
    : positive(camera.frameRate)
      ? camera.frameRate
      : 0;
  return {
    formFactor: detectFormFactor(ua, maxTouchPoints),
    os: detectOS(ua, maxTouchPoints),
    browser: detectBrowser(ua),
    facing: detectFacing(camera.facingMode),
    width: positive(camera.width) ? Math.round(camera.width) : 0,
    height: positive(camera.height) ? Math.round(camera.height) : 0,
    fps: Math.round(fps * 10) / 10,
  };
}
