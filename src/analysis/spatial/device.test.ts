import { describe, expect, it } from 'vitest';
import {
  buildDeviceInfo,
  detectBrowser,
  detectFacing,
  detectFormFactor,
  detectOS,
} from './device';

// 시험용으로 손으로 쓴 userAgent 문자열. 형식만 실제 브라우저를 따른다.
const UA = {
  iphoneSafari:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1',
  iphoneChrome:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.6099.119 Mobile/15E148 Safari/604.1',
  iphoneKakao:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KAKAOTALK 10.4.5',
  ipadSafari:
    'Mozilla/5.0 (iPad; CPU OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1',
  macSafari:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15',
  androidChrome:
    'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
  androidSamsung:
    'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/23.0 Chrome/115.0.0.0 Mobile Safari/537.36',
  androidNaver:
    'Mozilla/5.0 (Linux; Android 13; SM-G991N Build/TP1A.220624.014; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/119.0.6045.163 Mobile Safari/537.36 NAVER(inapp; search; 2000; 12.1.2)',
  androidTablet:
    'Mozilla/5.0 (Linux; Android 13; SM-X710N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  windowsChrome:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  windowsEdge:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.2210.91',
  windowsFirefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0',
  linuxFirefox: 'Mozilla/5.0 (X11; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0',
};

describe('detectFormFactor', () => {
  it('iPhone은 phone', () => {
    expect(detectFormFactor(UA.iphoneSafari)).toBe('phone');
  });
  it('iPad는 tablet', () => {
    expect(detectFormFactor(UA.ipadSafari)).toBe('tablet');
  });
  it('Mac처럼 보이지만 터치가 되면 iPadOS(tablet)', () => {
    expect(detectFormFactor(UA.macSafari, 5)).toBe('tablet');
  });
  it('터치 없는 Mac은 pc_webcam', () => {
    expect(detectFormFactor(UA.macSafari, 0)).toBe('pc_webcam');
    expect(detectFormFactor(UA.macSafari)).toBe('pc_webcam');
  });
  it('Android에 Mobile이 있으면 phone, 없으면 tablet', () => {
    expect(detectFormFactor(UA.androidChrome)).toBe('phone');
    expect(detectFormFactor(UA.androidTablet)).toBe('tablet');
  });
  it('Windows·Linux는 pc_webcam', () => {
    expect(detectFormFactor(UA.windowsChrome)).toBe('pc_webcam');
    expect(detectFormFactor(UA.linuxFirefox)).toBe('pc_webcam');
  });
  it('빈 문자열은 pc_webcam', () => {
    expect(detectFormFactor('')).toBe('pc_webcam');
  });
});

describe('detectOS', () => {
  it('iPhone은 iOS 버전까지', () => {
    expect(detectOS(UA.iphoneSafari)).toBe('iOS 17.2');
  });
  it('iPad는 iPadOS 버전까지', () => {
    expect(detectOS(UA.ipadSafari)).toBe('iPadOS 16.6');
  });
  it('터치되는 Mac 표기는 iPadOS (버전 모름)', () => {
    expect(detectOS(UA.macSafari, 5)).toBe('iPadOS');
  });
  it('Mac은 macOS', () => {
    expect(detectOS(UA.macSafari)).toBe('macOS');
  });
  it('Android 버전', () => {
    expect(detectOS(UA.androidSamsung)).toBe('Android 14');
    expect(detectOS(UA.androidChrome)).toBe('Android 10');
  });
  it('Windows, Linux', () => {
    expect(detectOS(UA.windowsChrome)).toBe('Windows');
    expect(detectOS(UA.linuxFirefox)).toBe('Linux');
  });
  it('알 수 없으면 unknown', () => {
    expect(detectOS('')).toBe('unknown');
  });
});

describe('detectBrowser', () => {
  it('iPhone Safari', () => {
    expect(detectBrowser(UA.iphoneSafari)).toBe('Safari 17');
  });
  it('iPhone Chrome은 Safari가 아니라 Chrome', () => {
    expect(detectBrowser(UA.iphoneChrome)).toBe('Chrome 120');
  });
  it('카카오톡 앱 내 브라우저', () => {
    expect(detectBrowser(UA.iphoneKakao)).toBe('KakaoTalk 10');
  });
  it('네이버 앱 내 브라우저는 Chrome보다 먼저', () => {
    expect(detectBrowser(UA.androidNaver)).toBe('Naver');
  });
  it('삼성 인터넷은 Chrome보다 먼저', () => {
    expect(detectBrowser(UA.androidSamsung)).toBe('Samsung Internet 23');
  });
  it('Edge는 Chrome보다 먼저', () => {
    expect(detectBrowser(UA.windowsEdge)).toBe('Edge 120');
  });
  it('Chrome, Firefox', () => {
    expect(detectBrowser(UA.windowsChrome)).toBe('Chrome 120');
    expect(detectBrowser(UA.windowsFirefox)).toBe('Firefox 121');
  });
  it('Mac Safari', () => {
    expect(detectBrowser(UA.macSafari)).toBe('Safari 17');
  });
  it('알 수 없으면 unknown', () => {
    expect(detectBrowser('')).toBe('unknown');
  });
});

describe('detectFacing', () => {
  it('environment는 후면', () => {
    expect(detectFacing('environment')).toBe('environment');
  });
  it('user는 전면', () => {
    expect(detectFacing('user')).toBe('user');
  });
  it('값이 없거나 다른 값이면 전면으로 둔다', () => {
    expect(detectFacing(undefined)).toBe('user');
    expect(detectFacing('left')).toBe('user');
  });
});

describe('buildDeviceInfo', () => {
  it('폰 전면 카메라', () => {
    expect(
      buildDeviceInfo({
        userAgent: UA.iphoneSafari,
        maxTouchPoints: 5,
        camera: { facingMode: 'user', width: 720, height: 1280, frameRate: 30 },
      }),
    ).toEqual({
      formFactor: 'phone',
      os: 'iOS 17.2',
      browser: 'Safari 17',
      facing: 'user',
      width: 720,
      height: 1280,
      fps: 30,
    });
  });
  it('실측 fps가 있으면 그 값을 쓰고 소수 첫째 자리로 반올림', () => {
    const d = buildDeviceInfo({
      userAgent: UA.androidSamsung,
      camera: { facingMode: 'environment', width: 1280, height: 720, frameRate: 30 },
      measuredFps: 14.26,
    });
    expect(d.fps).toBe(14.3);
    expect(d.facing).toBe('environment');
  });
  it('실측 fps가 0이나 NaN이면 카메라 설정 값', () => {
    expect(buildDeviceInfo({ userAgent: '', camera: { frameRate: 24 }, measuredFps: 0 }).fps).toBe(24);
    expect(buildDeviceInfo({ userAgent: '', camera: { frameRate: 24 }, measuredFps: NaN }).fps).toBe(24);
  });
  it('PC 웹캠: facingMode가 없으면 전면, 크기·fps를 모르면 0', () => {
    expect(buildDeviceInfo({ userAgent: UA.windowsChrome, camera: {} })).toEqual({
      formFactor: 'pc_webcam',
      os: 'Windows',
      browser: 'Chrome 120',
      facing: 'user',
      width: 0,
      height: 0,
      fps: 0,
    });
  });
  it('크기는 정수로 반올림', () => {
    const d = buildDeviceInfo({ userAgent: '', camera: { width: 639.6, height: 480.2 } });
    expect([d.width, d.height]).toEqual([640, 480]);
  });
});
