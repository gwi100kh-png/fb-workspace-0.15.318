// Switch only the ordinary Facebook website. Business tools, external hosts,
// mail tabs and URLs containing credentials must never be redirected.
const desktopHost = 'www.facebook.com';
const mobileHost = 'm.facebook.com';
const hosts = new Set(['facebook.com', desktopHost, mobileHost]);

export function facebookPage(value) {
  let url;
  try { url = new URL(value); } catch { return null; }
  if (url.protocol !== 'https:' || !hosts.has(url.hostname) ||
      url.port || url.username || url.password) return null;
  return url;
}

export function facebookViewURL(value, mobile) {
  const url = facebookPage(value);
  if (!url) return value;
  const host = mobile ? mobileHost : desktopHost;
  if (!mobile && url.hostname === 'facebook.com') return value;
  if (url.hostname === host) return value;
  url.hostname = host;
  return url.href;
}

export function restoredUserAgent(preferred, sessionUA) {
  const usable = value => typeof value === 'string' && value.length >= 10 && !value.includes('iPhone');
  if (usable(preferred)) return preferred;
  return usable(sessionUA) ? sessionUA : '';
}

export function facebookHome(mobile) {
  return 'https://' + (mobile ? mobileHost : desktopHost) + '/';
}
