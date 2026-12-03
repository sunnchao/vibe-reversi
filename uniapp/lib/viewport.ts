export interface WindowMetrics {
  statusBarHeight?: number;
  windowWidth: number;
  windowHeight: number;
  screenTop?: number;
  screenWidth?: number;
  safeArea?: { left?: number; right?: number; bottom: number };
}

export interface CapsuleMetrics {
  left?: number;
  top?: number;
  height?: number;
}

export interface NativeLayout {
  top: number;
  left: number;
  right: number;
  bottom: number;
  capsuleRight: number;
  capsuleHeight: number;
  height: number;
}

export const SHORT_SCREEN_HEIGHT = 700;
const DEFAULT_CAPSULE_RIGHT = 92;
const DEFAULT_HEADER_HEIGHT = 44;
const MAX_SAFE_INSET = 64;

function measuredInset(value: number) {
  return value > 0 && value <= MAX_SAFE_INSET ? value : 0;
}

export function isShortScreen(height: number) {
  return height > 0 && height <= SHORT_SCREEN_HEIGHT;
}

export function computeNativeLayout(system: WindowMetrics, capsule: CapsuleMetrics = {}): NativeLayout {
  const { windowWidth: width, windowHeight: height, screenTop = 0, statusBarHeight = 0, safeArea } = system;
  const windowBottom = screenTop + height;
  const top = Math.max(0, statusBarHeight - screenTop);
  const bottom = measuredInset(windowBottom - (safeArea?.bottom || windowBottom));
  const fullWidth = width === (system.screenWidth ?? width);
  const left = fullWidth ? measuredInset(safeArea?.left ?? 0) : 0;
  const right = fullWidth ? measuredInset(width - (safeArea?.right || width)) : 0;
  const { left: capsuleLeft = 0, height: capsuleHeight = 0, top: capsuleTop = statusBarHeight } = capsule;
  const capsuleInset = width - right - capsuleLeft;
  const hasCapsule = capsuleLeft > width / 2 && capsuleInset > 0 && capsuleHeight > 0;
  const capsuleGap = Math.max(0, capsuleTop - Math.max(screenTop, statusBarHeight));

  return {
    top,
    left,
    right,
    bottom,
    capsuleRight: hasCapsule ? Math.max(72, capsuleInset + 8) : DEFAULT_CAPSULE_RIGHT,
    capsuleHeight: hasCapsule ? Math.max(DEFAULT_HEADER_HEIGHT, capsuleHeight + capsuleGap * 2) : DEFAULT_HEADER_HEIGHT,
    height,
  };
}
