/** Detects resource-constrained in-app browsers (LINE, Instagram, Facebook, WeChat) */
export function isInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Line\/|FBAN|FBAV|Instagram|MicroMessenger/i.test(navigator.userAgent);
}
