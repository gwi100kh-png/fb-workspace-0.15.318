/**
 * Browser fingerprint presets with expanded variation.
 * Designed so profiles can look different even at scale (100–2000 profiles).
 */

/** @typedef {{id:string,label:string,userAgent:string,platform:string,languages:string[],timezone:string,acceptLanguage:string,secChUa:string,secChUaMobile:string,secChUaPlatform:string,secChUaFullVersionList?:string,secChUaArch?:string,secChUaBitness?:string,secChUaModel?:string,secChUaPlatformVersion?:string}} FingerprintPreset */

const TIMEZONES = [
  'America/New_York','America/Chicago','America/Denver','America/Los_Angeles',
  'America/Phoenix','America/Toronto','America/Vancouver','America/Sao_Paulo',
  'Europe/London','Europe/Berlin','Europe/Paris','Europe/Moscow','Europe/Madrid',
  'Europe/Rome','Europe/Amsterdam','Europe/Warsaw','Europe/Stockholm',
  'Asia/Tokyo','Asia/Shanghai','Asia/Singapore','Asia/Seoul','Asia/Dubai',
  'Asia/Kolkata','Australia/Sydney','Australia/Melbourne','Pacific/Auckland',
  'UTC'
];

const GEO_LANG_TZ = {
  AU: {langs:['en-AU','en'], accept:'en-AU,en;q=0.9', tz:'Australia/Sydney'},
  NZ: {langs:['en-NZ','en'], accept:'en-NZ,en;q=0.9', tz:'Pacific/Auckland'},
  US: {langs:['en-US','en'], accept:'en-US,en;q=0.9', tz:'America/New_York'},
  CA: {langs:['en-CA','en'], accept:'en-CA,en;q=0.9', tz:'America/Toronto'},
  GB: {langs:['en-GB','en'], accept:'en-GB,en;q=0.9', tz:'Europe/London'},
  IE: {langs:['en-IE','en'], accept:'en-IE,en;q=0.9', tz:'Europe/Dublin'},
  DE: {langs:['de-DE','de','en'], accept:'de-DE,de;q=0.9,en;q=0.8', tz:'Europe/Berlin'},
  AT: {langs:['de-AT','de','en'], accept:'de-AT,de;q=0.9,en;q=0.8', tz:'Europe/Vienna'},
  CH: {langs:['de-CH','de','en'], accept:'de-CH,de;q=0.9,en;q=0.8', tz:'Europe/Zurich'},
  FR: {langs:['fr-FR','fr','en'], accept:'fr-FR,fr;q=0.9,en;q=0.8', tz:'Europe/Paris'},
  ES: {langs:['es-ES','es','en'], accept:'es-ES,es;q=0.9,en;q=0.8', tz:'Europe/Madrid'},
  IT: {langs:['it-IT','it','en'], accept:'it-IT,it;q=0.9,en;q=0.8', tz:'Europe/Rome'},
  PT: {langs:['pt-PT','pt','en'], accept:'pt-PT,pt;q=0.9,en;q=0.8', tz:'Europe/Lisbon'},
  BR: {langs:['pt-BR','pt','en'], accept:'pt-BR,pt;q=0.9,en;q=0.8', tz:'America/Sao_Paulo'},
  NL: {langs:['nl-NL','nl','en'], accept:'nl-NL,nl;q=0.9,en;q=0.8', tz:'Europe/Amsterdam'},
  PL: {langs:['pl-PL','pl','en'], accept:'pl-PL,pl;q=0.9,en;q=0.8', tz:'Europe/Warsaw'},
  RU: {langs:['ru-RU','ru','en'], accept:'ru-RU,ru;q=0.9,en;q=0.8', tz:'Europe/Moscow'},
  UA: {langs:['uk-UA','uk','en'], accept:'uk-UA,uk;q=0.9,en;q=0.8', tz:'Europe/Kyiv'},
  JP: {langs:['ja-JP','ja','en'], accept:'ja-JP,ja;q=0.9,en;q=0.8', tz:'Asia/Tokyo'},
  KR: {langs:['ko-KR','ko','en'], accept:'ko-KR,ko;q=0.9,en;q=0.8', tz:'Asia/Seoul'},
  CN: {langs:['zh-CN','zh','en'], accept:'zh-CN,zh;q=0.9,en;q=0.8', tz:'Asia/Shanghai'},
  IN: {langs:['en-IN','en'], accept:'en-IN,en;q=0.9', tz:'Asia/Kolkata'},
  SG: {langs:['en-SG','en'], accept:'en-SG,en;q=0.9', tz:'Asia/Singapore'},
  AE: {langs:['en-AE','en','ar'], accept:'en-AE,en;q=0.9,ar;q=0.8', tz:'Asia/Dubai'},
  MX: {langs:['es-MX','es','en'], accept:'es-MX,es;q=0.9,en;q=0.8', tz:'America/Mexico_City'},
  AR: {langs:['es-AR','es','en'], accept:'es-AR,es;q=0.9,en;q=0.8', tz:'America/Argentina/Buenos_Aires'},
};

export function getGeoCodes() {
  return Object.keys(GEO_LANG_TZ);
}

export function getGeoDefaults(geo) {
  if (!geo || typeof geo !== 'string') return null;
  const code = geo.trim().toUpperCase();
  return GEO_LANG_TZ[code] || {langs:['en-US','en'], accept:'en-US,en;q=0.9', tz:'America/New_York'};
}


const LANGUAGE_SETS = [
  {langs:['en-US','en'], accept:'en-US,en;q=0.9'},
  {langs:['en-GB','en'], accept:'en-GB,en;q=0.9'},
  {langs:['en-US','en','es'], accept:'en-US,en;q=0.9,es;q=0.8'},
  {langs:['de-DE','de','en'], accept:'de-DE,de;q=0.9,en;q=0.8'},
  {langs:['fr-FR','fr','en'], accept:'fr-FR,fr;q=0.9,en;q=0.8'},
  {langs:['es-ES','es','en'], accept:'es-ES,es;q=0.9,en;q=0.8'},
  {langs:['pt-BR','pt','en'], accept:'pt-BR,pt;q=0.9,en;q=0.8'},
  {langs:['ru-RU','ru','en'], accept:'ru-RU,ru;q=0.9,en;q=0.8'},
  {langs:['ja-JP','ja','en'], accept:'ja-JP,ja;q=0.9,en;q=0.8'},
  {langs:['zh-CN','zh','en'], accept:'zh-CN,zh;q=0.9,en;q=0.8'},
];

function makePreset(id, label, ua, platform, langIdx, tz, secChUa, fullList, platformVersion) {
  const lang = LANGUAGE_SETS[langIdx % LANGUAGE_SETS.length];
  return {
    id,
    label,
    userAgent: ua,
    platform,
    languages: lang.langs,
    timezone: tz,
    acceptLanguage: lang.accept,
    secChUa,
    secChUaMobile: '?0',
    secChUaPlatform: platform === 'MacIntel' ? '"macOS"' : '"Windows"',
    secChUaFullVersionList: fullList,
    secChUaArch: '"x86"',
    secChUaBitness: '"64"',
    secChUaModel: '""',
    secChUaPlatformVersion: platformVersion,
  };
}

/** @type {FingerprintPreset[]} */
const PRESETS = [
  // Windows Chrome
  makePreset('win11-chrome-131','Windows 11 · Chrome 131',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Win32', 0, 'America/New_York',
    '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
    '"Google Chrome";v="131.0.6778.86", "Chromium";v="131.0.6778.86", "Not_A Brand";v="10.0.2.3"',
    '"15.0.0"'),
  makePreset('win10-chrome-130','Windows 10 · Chrome 130',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
    'Win32', 1, 'America/Chicago',
    '"Chromium";v="130", "Google Chrome";v="130", "Not?A_Brand";v="99"',
    '"Chromium";v="130.0.6723.117", "Google Chrome";v="130.0.6723.117", "Not?A_Brand";v="10.0.1.4"',
    '"10.0.0"'),
  makePreset('win11-chrome-129','Windows 11 · Chrome 129',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36',
    'Win32', 2, 'Europe/London',
    '"Google Chrome";v="129", "Not=A?Brand";v="8", "Chromium";v="129"',
    '"Google Chrome";v="129.0.6668.100", "Not=A?Brand";v="10.0.0.4", "Chromium";v="129.0.6668.100"',
    '"15.0.0"'),
  makePreset('win10-chrome-128','Windows 10 · Chrome 128',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
    'Win32', 3, 'Europe/Berlin',
    '"Chromium";v="128", "Not;A=Brand";v="24", "Google Chrome";v="128"',
    '"Chromium";v="128.0.6613.138", "Not;A=Brand";v="10.0.2.3", "Google Chrome";v="128.0.6613.138"',
    '"10.0.0"'),
  makePreset('win11-chrome-127','Windows 11 · Chrome 127',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/127.0.0.0 Safari/537.36',
    'Win32', 4, 'America/Los_Angeles',
    '"Not/A)Brand";v="8", "Chromium";v="127", "Google Chrome";v="127"',
    '"Not/A)Brand";v="8.0.0.0", "Chromium";v="127.0.6533.119", "Google Chrome";v="127.0.6533.119"',
    '"15.0.0"'),
  makePreset('win10-chrome-126','Windows 10 · Chrome 126',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    'Win32', 5, 'America/Denver',
    '"Not/A)Brand";v="8", "Chromium";v="126", "Google Chrome";v="126"',
    '"Not/A)Brand";v="8.0.0.0", "Chromium";v="126.0.6478.127", "Google Chrome";v="126.0.6478.127"',
    '"10.0.0"'),
  // macOS Chrome
  makePreset('macos-chrome-131','macOS · Chrome 131',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'MacIntel', 0, 'America/Los_Angeles',
    '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
    '"Google Chrome";v="131.0.6778.86", "Chromium";v="131.0.6778.86", "Not_A Brand";v="10.0.2.3"',
    '"14.7.1"'),
  makePreset('macos-chrome-130','macOS · Chrome 130',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
    'MacIntel', 1, 'America/Denver',
    '"Chromium";v="130", "Google Chrome";v="130", "Not?A_Brand";v="99"',
    '"Chromium";v="130.0.6723.117", "Google Chrome";v="130.0.6723.117", "Not?A_Brand";v="10.0.1.4"',
    '"14.6.0"'),
  makePreset('macos-chrome-129','macOS · Chrome 129',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36',
    'MacIntel', 6, 'Europe/Paris',
    '"Google Chrome";v="129", "Not=A?Brand";v="8", "Chromium";v="129"',
    '"Google Chrome";v="129.0.6668.100", "Not=A?Brand";v="10.0.0.4", "Chromium";v="129.0.6668.100"',
    '"14.5.0"'),
  makePreset('macos-chrome-128','macOS · Chrome 128',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
    'MacIntel', 7, 'Asia/Tokyo',
    '"Chromium";v="128", "Not;A=Brand";v="24", "Google Chrome";v="128"',
    '"Chromium";v="128.0.6613.138", "Not;A=Brand";v="10.0.2.3", "Google Chrome";v="128.0.6613.138"',
    '"14.4.1"'),
  // Edge
  makePreset('win11-edge-131','Windows 11 · Edge 131',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
    'Win32', 0, 'America/New_York',
    '"Microsoft Edge";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
    '"Microsoft Edge";v="131.0.2903.63", "Chromium";v="131.0.6778.86", "Not_A Brand";v="10.0.2.3"',
    '"15.0.0"'),
  makePreset('win10-edge-130','Windows 10 · Edge 130',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0',
    'Win32', 1, 'Europe/London',
    '"Chromium";v="130", "Microsoft Edge";v="130", "Not?A_Brand";v="99"',
    '"Chromium";v="130.0.6723.117", "Microsoft Edge";v="130.0.2849.56", "Not?A_Brand";v="10.0.1.4"',
    '"10.0.0"'),
  makePreset('win11-edge-129','Windows 11 · Edge 129',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36 Edg/129.0.0.0',
    'Win32', 3, 'America/Chicago',
    '"Microsoft Edge";v="129", "Not=A?Brand";v="8", "Chromium";v="129"',
    '"Microsoft Edge";v="129.0.2792.79", "Not=A?Brand";v="10.0.0.4", "Chromium";v="129.0.6668.100"',
    '"15.0.0"'),
  // Extra language variants
  makePreset('win11-chrome-131-de','Windows 11 · Chrome 131 · DE',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Win32', 3, 'Europe/Berlin',
    '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
    '"Google Chrome";v="131.0.6778.86", "Chromium";v="131.0.6778.86", "Not_A Brand";v="10.0.2.3"',
    '"15.0.0"'),
  makePreset('win10-chrome-130-fr','Windows 10 · Chrome 130 · FR',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
    'Win32', 4, 'Europe/Paris',
    '"Chromium";v="130", "Google Chrome";v="130", "Not?A_Brand";v="99"',
    '"Chromium";v="130.0.6723.117", "Google Chrome";v="130.0.6723.117", "Not?A_Brand";v="10.0.1.4"',
    '"10.0.0"'),
  makePreset('macos-chrome-131-jp','macOS · Chrome 131 · JP',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'MacIntel', 8, 'Asia/Tokyo',
    '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
    '"Google Chrome";v="131.0.6778.86", "Chromium";v="131.0.6778.86", "Not_A Brand";v="10.0.2.3"',
    '"14.7.1"'),
  makePreset('win11-chrome-129-ru','Windows 11 · Chrome 129 · RU',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36',
    'Win32', 7, 'Europe/Moscow',
    '"Google Chrome";v="129", "Not=A?Brand";v="8", "Chromium";v="129"',
    '"Google Chrome";v="129.0.6668.100", "Not=A?Brand";v="10.0.0.4", "Chromium";v="129.0.6668.100"',
    '"15.0.0"'),
  makePreset('win10-chrome-128-es','Windows 10 · Chrome 128 · ES',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
    'Win32', 5, 'Europe/Madrid',
    '"Chromium";v="128", "Not;A=Brand";v="24", "Google Chrome";v="128"',
    '"Chromium";v="128.0.6613.138", "Not;A=Brand";v="10.0.2.3", "Google Chrome";v="128.0.6613.138"',
    '"10.0.0"'),
];

const DEFAULT_PRESET_ID = 'macos-chrome-131';

export function nativeChrome(platform) {
  const node = typeof process !== 'undefined' ? process : null;
  const resolved = platform || (node?.platform === 'darwin' ? 'MacIntel' : 'Win32');
  const full = node?.versions?.chrome || '152.0.0.0';
  const major = full.split('.')[0];
  const mac = resolved === 'MacIntel';
  return {
    full,
    major,
    platform: mac ? 'MacIntel' : 'Win32',
    userAgent: mac
      ? `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${full} Safari/537.36`
      : `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${full} Safari/537.36`,
    secChUa: `"Google Chrome";v="${major}", "Chromium";v="${major}", "Not_A Brand";v="24"`,
    secChUaFullVersionList: `"Google Chrome";v="${full}", "Chromium";v="${full}", "Not_A Brand";v="24.0.0.0"`,
    secChUaPlatform: mac ? '"macOS"' : '"Windows"',
    secChUaPlatformVersion: mac ? '"14.0.0"' : '"15.0.0"',
    secChUaMobile: '?0',
    secChUaArch: '"x86"',
    secChUaBitness: '"64"',
    secChUaModel: '""',
  };
}

export function getPresets() {
  return PRESETS.filter(p => p.platform === 'MacIntel').map(p => ({ ...p }));
}

export function getPreset(id) {
  return PRESETS.find(p => p.id === id);
}

export function getDefaultPreset() {
  return getPreset(DEFAULT_PRESET_ID) || PRESETS[0];
}

export function getTimezones() {
  return TIMEZONES.slice();
}

/**
 * Build a complete fingerprint from a preset id + optional overrides.
 */
export function buildFingerprint(presetId, overrides = {}) {
  const requested = getPreset(presetId);
  const base = requested && requested.platform === 'MacIntel' ? requested : getDefaultPreset();
  const native = nativeChrome('MacIntel');
  const languages = Array.isArray(overrides.languages) && overrides.languages.length
    ? overrides.languages.filter(l => typeof l === 'string' && l.length > 0 && l.length <= 20).slice(0, 5)
    : base.languages;
  const timezone = (typeof overrides.timezone === 'string' && overrides.timezone.trim() && overrides.timezone.length <= 64)
    ? overrides.timezone.trim()
    : base.timezone;
  const acceptLanguage = (typeof overrides.acceptLanguage === 'string' && overrides.acceptLanguage.trim())
    ? overrides.acceptLanguage.trim().slice(0, 120)
    : base.acceptLanguage;

  const text = (value, fallback, max) => (typeof value === 'string' && value.length > 0 && value.length <= max ? value : fallback);
  return {
    preset: base.id,
    userAgent: text(overrides.userAgent, native.userAgent, 500),
    platform: native.platform,
    languages,
    timezone,
    acceptLanguage,
    secChUa: text(overrides.secChUa, native.secChUa, 300),
    secChUaMobile: text(overrides.secChUaMobile, native.secChUaMobile, 10),
    secChUaPlatform: text(overrides.secChUaPlatform, native.secChUaPlatform, 40),
    secChUaFullVersionList: text(overrides.secChUaFullVersionList, native.secChUaFullVersionList, 400),
    secChUaArch: text(overrides.secChUaArch, native.secChUaArch, 20),
    secChUaBitness: text(overrides.secChUaBitness, native.secChUaBitness, 10),
    secChUaModel: text(overrides.secChUaModel, native.secChUaModel, 40),
    secChUaPlatformVersion: text(overrides.secChUaPlatformVersion, native.secChUaPlatformVersion, 40),
    noiseSeed: text(overrides.noiseSeed, '', 80),
  };
}

/**
 * Generate a random fingerprint (random preset + random timezone).
 * Useful for bulk profile creation.
 */
export function randomFingerprint() {
  const presets = getPresets();
  const preset = presets[Math.floor(Math.random() * presets.length)];
  const tz = TIMEZONES[Math.floor(Math.random() * TIMEZONES.length)];
  return buildFingerprint(preset.id, { timezone: tz });
}

export function validFingerprint(value) {
  if (value === undefined || value === null) return true;
  if (!value || typeof value !== 'object') return false;
  const f = /** @type {Record<string,unknown>} */ (value);
  if (typeof f.preset !== 'string' || f.preset.length > 60) return false;
  if (typeof f.userAgent !== 'string' || f.userAgent.length < 10 || f.userAgent.length > 500) return false;
  if (typeof f.platform !== 'string' || f.platform.length > 40) return false;
  if (!Array.isArray(f.languages) || f.languages.length > 8) return false;
  if (typeof f.timezone !== 'string' || f.timezone.length === 0 || f.timezone.length > 64) return false;
  if (f.noiseSeed !== undefined && (typeof f.noiseSeed !== 'string' || f.noiseSeed.length < 1 || f.noiseSeed.length > 80)) return false;
  return true;
}

export function navigatorSpoofScript(fp) {
  const platform = JSON.stringify(fp.platform || 'Win32');
  const userAgent = JSON.stringify(fp.userAgent || '');
  const languages = JSON.stringify(Array.isArray(fp.languages) ? fp.languages : ['en-US', 'en']);
  const language = JSON.stringify((Array.isArray(fp.languages) && fp.languages[0]) || 'en-US');
  const timezone = JSON.stringify(fp.timezone || 'America/New_York');

  return `(function(){
  try {
    const platform = ${platform};
    const userAgent = ${userAgent};
    const languages = ${languages};
    const language = ${language};
    const timezone = ${timezone};

    const define = (obj, prop, value) => {
      try {
        Object.defineProperty(obj, prop, { get: () => value, configurable: true });
      } catch (_) {}
    };

    if (userAgent) {
      define(Navigator.prototype, 'userAgent', userAgent);
      define(navigator, 'userAgent', userAgent);
    }
    define(Navigator.prototype, 'platform', platform);
    define(Navigator.prototype, 'languages', languages);
    define(Navigator.prototype, 'language', language);
    define(navigator, 'platform', platform);
    define(navigator, 'languages', languages);
    define(navigator, 'language', language);

    const origResolved = Intl.DateTimeFormat.prototype.resolvedOptions;
    Intl.DateTimeFormat.prototype.resolvedOptions = function() {
      const opts = origResolved.call(this);
      try { opts.timeZone = timezone; } catch (_) {}
      return opts;
    };
  } catch (_) {}
})();`;
}

export function clientHintHeaders(fp) {
  const headers = {
    'Accept-Language': fp.acceptLanguage,
    'sec-ch-ua': fp.secChUa,
    'sec-ch-ua-mobile': fp.secChUaMobile,
    'sec-ch-ua-platform': fp.secChUaPlatform,
  };
  if (fp.secChUaFullVersionList) headers['sec-ch-ua-full-version-list'] = fp.secChUaFullVersionList;
  if (fp.secChUaArch) headers['sec-ch-ua-arch'] = fp.secChUaArch;
  if (fp.secChUaBitness) headers['sec-ch-ua-bitness'] = fp.secChUaBitness;
  if (fp.secChUaModel !== undefined) headers['sec-ch-ua-model'] = fp.secChUaModel;
  if (fp.secChUaPlatformVersion) headers['sec-ch-ua-platform-version'] = fp.secChUaPlatformVersion;
  return headers;
}

function freshSeed() {
  return 'm' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

// Reuse a mask this profile already has. Create one only if it has never had one.
export function chosenMask(profile) {
  const existing = profile && profile.fingerprint;
  if (existing && validFingerprint(existing) && typeof existing.userAgent === 'string' && existing.userAgent && typeof existing.platform === 'string' && existing.platform) {
    const noiseSeed = typeof existing.noiseSeed === 'string' && existing.noiseSeed ? existing.noiseSeed : ((profile && profile.id) || freshSeed());
    return { ...existing, noiseSeed, chosen: true };
  }
  return { ...browserMask(profile), chosen: true };
}

export function browserMask(profile) {
  const id = profile && typeof profile.id === 'string' ? profile.id : '';
  const existing = profile && profile.fingerprint;
  if (existing && validFingerprint(existing) && typeof existing.userAgent === 'string' && existing.userAgent && typeof existing.platform === 'string' && existing.platform) {
    const noiseSeed = typeof existing.noiseSeed === 'string' && existing.noiseSeed ? existing.noiseSeed : (id || freshSeed());
    return { ...existing, noiseSeed };
  }
  return buildFingerprint(getDefaultPreset().id, { noiseSeed: id || freshSeed() });
}

function cleanText(value, max) {
  return typeof value === 'string' && value.length > 0 && value.length <= max ? value : '';
}
function cleanNumber(value, min, max) {
  const n = Number(value);
  return Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 100) / 100 : 0;
}

// Read the computer that is exporting. No invented GPU and no canvas noise.
export function captureDevice(probe) {
  const native = nativeChrome('MacIntel');
  const source = probe && typeof probe === 'object' ? probe : {};
  const languages = Array.isArray(source.languages)
    ? source.languages.filter(item => typeof item === 'string' && item.length > 0 && item.length <= 20).slice(0, 8)
    : [];
  const usableLanguages = languages.length ? languages : ['en-US', 'en'];
  let timezone = cleanText(source.timezone, 64);
  if (!timezone) {
    try { timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { timezone = 'UTC'; }
  }
  const acceptLanguage = cleanText(source.acceptLanguage, 120)
    || usableLanguages.map((item, index) => index ? item + ';q=' + Math.max(0.1, 1 - index * 0.1).toFixed(1) : item).join(',');
  return {
    preset: 'captured-device',
    captured: true,
    userAgent: cleanText(source.userAgent, 500) || native.userAgent,
    platform: cleanText(source.platform, 40) || 'MacIntel',
    languages: usableLanguages,
    timezone,
    acceptLanguage,
    secChUa: cleanText(source.secChUa, 300) || native.secChUa,
    secChUaMobile: source.secChUaMobile === '?1' ? '?1' : '?0',
    secChUaPlatform: cleanText(source.secChUaPlatform, 40) || native.secChUaPlatform,
    secChUaFullVersionList: cleanText(source.secChUaFullVersionList, 400) || native.secChUaFullVersionList,
    secChUaArch: cleanText(source.secChUaArch, 20) || native.secChUaArch,
    secChUaBitness: cleanText(source.secChUaBitness, 10) || native.secChUaBitness,
    secChUaModel: cleanText(source.secChUaModel, 40) || native.secChUaModel,
    secChUaPlatformVersion: cleanText(source.secChUaPlatformVersion, 40) || native.secChUaPlatformVersion,
    hardwareConcurrency: cleanNumber(source.hardwareConcurrency, 1, 128),
    deviceMemory: cleanNumber(source.deviceMemory, 0.25, 128),
    maxTouchPoints: cleanNumber(source.maxTouchPoints, 0, 16),
    screenWidth: cleanNumber(source.screenWidth, 320, 10000),
    screenHeight: cleanNumber(source.screenHeight, 240, 10000),
    colorDepth: cleanNumber(source.colorDepth, 8, 48),
    pixelRatio: cleanNumber(source.pixelRatio, 0.5, 8),
    webglVendor: cleanText(source.webglVendor, 200),
    webglRenderer: cleanText(source.webglRenderer, 300),
  };
}

export const DEVICE_PROBE_SCRIPT = `(async()=>{
  const out={userAgent:navigator.userAgent,platform:navigator.platform,languages:navigator.languages?[...navigator.languages]:[],timezone:'',hardwareConcurrency:navigator.hardwareConcurrency||0,deviceMemory:navigator.deviceMemory||0,maxTouchPoints:navigator.maxTouchPoints||0,screenWidth:screen.width||0,screenHeight:screen.height||0,colorDepth:screen.colorDepth||0,pixelRatio:window.devicePixelRatio||0,webglVendor:'',webglRenderer:''};
  try{out.timezone=Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch(e){}
  try{
    const canvas=document.createElement('canvas');
    const gl=canvas.getContext('webgl')||canvas.getContext('experimental-webgl');
    const ext=gl&&gl.getExtension('WEBGL_debug_renderer_info');
    if(ext){out.webglVendor=String(gl.getParameter(ext.UNMASKED_VENDOR_WEBGL)||'');out.webglRenderer=String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)||'');}
  }catch(e){}
  try{
    const data=navigator.userAgentData;
    if(data){
      out.secChUaMobile=data.mobile?'?1':'?0';
      if(data.platform)out.secChUaPlatform='"'+data.platform+'"';
      if(Array.isArray(data.brands))out.secChUa=data.brands.map(item=>'"'+item.brand+'";v="'+item.version+'"').join(', ');
      if(data.getHighEntropyValues){
        const hints=await data.getHighEntropyValues(['architecture','bitness','model','platformVersion','fullVersionList']);
        if(Array.isArray(hints.fullVersionList))out.secChUaFullVersionList=hints.fullVersionList.map(item=>'"'+item.brand+'";v="'+item.version+'"').join(', ');
        if(hints.architecture)out.secChUaArch='"'+hints.architecture+'"';
        if(hints.bitness)out.secChUaBitness='"'+hints.bitness+'"';
        if(hints.model!==undefined)out.secChUaModel='"'+String(hints.model)+'"';
        if(hints.platformVersion)out.secChUaPlatformVersion='"'+hints.platformVersion+'"';
      }
    }
  }catch(e){}
  return out;
})()`;

// Replay the exported computer. Labels only: no canvas, audio or GPU noise.
export function deviceCopyScript(fp) {
  if (!fp || fp.captured !== true || !fp.userAgent) return '';
  const payload = {
    userAgent: fp.userAgent,
    platform: fp.platform || 'MacIntel',
    languages: Array.isArray(fp.languages) ? fp.languages : ['en-US', 'en'],
    timezone: fp.timezone || 'UTC',
    hardwareConcurrency: fp.hardwareConcurrency || 0,
    deviceMemory: fp.deviceMemory || 0,
    maxTouchPoints: fp.maxTouchPoints || 0,
    screenWidth: fp.screenWidth || 0,
    screenHeight: fp.screenHeight || 0,
    colorDepth: fp.colorDepth || 0,
    pixelRatio: fp.pixelRatio || 0,
    webglVendor: fp.webglVendor || '',
    webglRenderer: fp.webglRenderer || '',
  };
  return `(function(){
  try{
    const fp=${JSON.stringify(payload)};
    const define=(obj,prop,value)=>{try{Object.defineProperty(obj,prop,{get:()=>value,configurable:true});}catch(e){}};
    if(fp.userAgent){define(Navigator.prototype,'userAgent',fp.userAgent);define(navigator,'userAgent',fp.userAgent);}
    if(fp.platform){define(Navigator.prototype,'platform',fp.platform);define(navigator,'platform',fp.platform);}
    define(Navigator.prototype,'languages',fp.languages);
    define(Navigator.prototype,'language',fp.languages[0]||'en-US');
    define(navigator,'languages',fp.languages);
    define(navigator,'language',fp.languages[0]||'en-US');
    if(fp.hardwareConcurrency){define(Navigator.prototype,'hardwareConcurrency',fp.hardwareConcurrency);define(navigator,'hardwareConcurrency',fp.hardwareConcurrency);}
    if(fp.deviceMemory){define(Navigator.prototype,'deviceMemory',fp.deviceMemory);define(navigator,'deviceMemory',fp.deviceMemory);}
    define(Navigator.prototype,'maxTouchPoints',fp.maxTouchPoints||0);
    define(navigator,'maxTouchPoints',fp.maxTouchPoints||0);
    if(fp.screenWidth){define(screen,'width',fp.screenWidth);define(screen,'availWidth',fp.screenWidth);}
    if(fp.screenHeight){define(screen,'height',fp.screenHeight);define(screen,'availHeight',fp.screenHeight);}
    if(fp.colorDepth){define(screen,'colorDepth',fp.colorDepth);define(screen,'pixelDepth',fp.colorDepth);}
    if(fp.pixelRatio)define(window,'devicePixelRatio',fp.pixelRatio);
    const orig=Intl.DateTimeFormat.prototype.resolvedOptions;
    Intl.DateTimeFormat.prototype.resolvedOptions=function(){const opts=orig.call(this);try{opts.timeZone=fp.timezone;}catch(e){}return opts;};
    if(fp.webglVendor||fp.webglRenderer){
      const patch=proto=>{if(!proto||!proto.getParameter)return;const origGet=proto.getParameter;proto.getParameter=function(name){if(name===37445&&fp.webglVendor)return fp.webglVendor;if(name===37446&&fp.webglRenderer)return fp.webglRenderer;return origGet.apply(this,arguments);};};
      if(typeof WebGLRenderingContext!=='undefined')patch(WebGLRenderingContext.prototype);
      if(typeof WebGL2RenderingContext!=='undefined')patch(WebGL2RenderingContext.prototype);
    }
  }catch(e){}
})();`;
}
