import { describe, expect, it } from 'vitest';
import { computeNativeLayout, isShortScreen } from '../uniapp/lib/viewport';

describe('uni-app viewport', () => {
  it('reserves space for the status bar, capsule and home indicator', () => {
    expect(computeNativeLayout({
      windowWidth: 390, windowHeight: 844, statusBarHeight: 47,
      safeArea: { left: 0, right: 390, bottom: 810 },
    }, { left: 302, top: 53, height: 32 })).toEqual({
      top: 47, left: 0, right: 0, bottom: 34, capsuleRight: 96, capsuleHeight: 44, height: 844,
    });
  });

  it('recomputes the horizontal insets and capsule space after rotation', () => {
    expect(computeNativeLayout({
      windowWidth: 844, windowHeight: 390,
      safeArea: { left: 47, right: 797, bottom: 369 },
    }, { left: 704, top: 6, height: 32 })).toEqual({
      top: 0, left: 47, right: 47, bottom: 21, capsuleRight: 101, capsuleHeight: 44, height: 390,
    });
  });

  it('does not reserve space already outside the window', () => {
    expect(computeNativeLayout({
      windowWidth: 320, windowHeight: 440, screenWidth: 768, screenTop: 24, statusBarHeight: 24,
      safeArea: { left: 24, right: 744, bottom: 600 },
    }, { left: 232, top: 31, height: 34 })).toEqual({
      top: 0, left: 0, right: 0, bottom: 0, capsuleRight: 96, capsuleHeight: 48, height: 440,
    });
  });

  it('ignores a stale safe area or an empty capsule rectangle', () => {
    expect(computeNativeLayout({
      windowWidth: 280, windowHeight: 653, statusBarHeight: 20, safeArea: { bottom: 0 },
    }, { left: 0, top: 0, height: 0 })).toEqual({
      top: 20, left: 0, right: 0, bottom: 0, capsuleRight: 92, capsuleHeight: 44, height: 653,
    });
    expect(computeNativeLayout({
      windowWidth: 844, windowHeight: 390, safeArea: { left: 0, right: 390, bottom: 810 },
    }, { left: 302, top: 53, height: 32 })).toMatchObject({
      right: 0, bottom: 0, capsuleRight: 92, capsuleHeight: 44,
    });
  });

  it('docks mode actions at the short-screen boundary', () => {
    expect([0, 480, 700, 701].map(isShortScreen)).toEqual([false, true, true, false]);
  });
});
