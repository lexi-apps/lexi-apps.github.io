// Download page (/download/) — menu, dropdowns, and subtle visitor-OS highlight.
import { setupDropdowns, setupMenu } from '/dropdowns.js';

setupMenu();
setupDropdowns();

function detectVisitorOs() {
  const uad = navigator.userAgentData && navigator.userAgentData.platform
    ? String(navigator.userAgentData.platform).toLowerCase()
    : '';
  const ua = String(navigator.userAgent || '').toLowerCase();
  const plat = String(navigator.platform || '').toLowerCase();
  const hint = uad || plat;

  if (ua.includes('android') || hint.includes('android')) return 'android';
  if (ua.includes('iphone') || ua.includes('ipad') || ua.includes('ipod')) return null;
  if (hint.includes('win') || ua.includes('windows')) return 'windows';
  if (hint.includes('linux') || hint.includes('x11') || ua.includes('steamos') || (ua.includes('linux') && !ua.includes('android'))) {
    return 'linux';
  }
  return null;
}

const os = detectVisitorOs();
if (os) {
  document.querySelectorAll('[data-os-target="' + os + '"]').forEach((el) => {
    el.classList.add('is-yours');
    const badge = el.querySelector('[data-os-badge]');
    if (badge) badge.hidden = false;
  });
  document.querySelectorAll('[data-os-section="' + os + '"]').forEach((el) => {
    el.classList.add('is-yours');
    const badge = el.querySelector('[data-os-section-badge]');
    if (badge) badge.hidden = false;
  });
}
