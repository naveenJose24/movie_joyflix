import { IMG_BASE } from './constants';

// Same-origin route that relays TMDB images (vercel.json in production, the Vite proxy in dev).
// Some networks refuse connections to part of TMDB's image CDN, which leaves posters blank;
// when a direct load fails we retry through this route and keep using it for the session.
export const IMG_PROXY = '/tmdb-img/';

const FLAG = 'joyflix_img_proxy';
const canProxy = typeof window !== 'undefined' && !window.__TAURI_INTERNALS__;
const listeners = new Set<() => void>();

function readFlag(): boolean {
  try {
    return sessionStorage.getItem(FLAG) === '1';
  } catch {
    return false;
  }
}

let proxied = canProxy && readFlag();

export function imgBase(): string {
  return proxied ? IMG_PROXY : IMG_BASE;
}

export function subscribeImgBase(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

function useProxyFromNowOn() {
  if (proxied) return;
  proxied = true;
  try {
    sessionStorage.setItem(FLAG, '1');
  } catch {
    // private mode: the in-memory flag still covers this page load
  }
  listeners.forEach((fn) => fn());
}

export function installImageFallback() {
  if (!canProxy) return;
  // 'error' does not bubble, so listen in the capture phase to cover every <img>
  document.addEventListener(
    'error',
    (event) => {
      const el = event.target;
      if (!(el instanceof HTMLImageElement) || !el.src.startsWith(IMG_BASE)) return;
      el.src = IMG_PROXY + el.src.slice(IMG_BASE.length);
      useProxyFromNowOn();
    },
    true,
  );
}
