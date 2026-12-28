// Subtitle normalisation for Nami.
//
// Why this exists: providers hand back captions in whatever shape their site
// uses (SRT, ASS/SSA, WebVTT, sometimes JSON-escaped text). The backend proxy
// forwards those bytes unchanged and labels them text/vtt, so the browser's
// native <track> renderer printed line-break escapes such as "\N" and "\n" as
// visible characters, and could not parse SRT/ASS files at all. Everything
// here turns that input into clean WebVTT with real line breaks.

const BOM = /^\uFEFF/;

/** Decode subtitle bytes. UTF-8 first; fall back to Windows-1252 for legacy files. */
export function decodeSubtitleBytes(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  const utf8 = new TextDecoder('utf-8').decode(bytes);
  if (!utf8.includes('\uFFFD')) return utf8;
  try { return new TextDecoder('windows-1252').decode(bytes); } catch { return utf8; }
}

/**
 * Clean one cue's text: real line breaks, no ASS override tags, no stray markup.
 * Safe to run on text that is already clean.
 */
export function cleanCueText(input) {
  let t = String(input ?? '');
  // Literal escape sequences: ASS "\N" (hard break), "\n" (soft break), "\h" (hard space).
  // One or two backslashes, because JSON-in-JSON double-escapes ("\\n").
  t = t.replace(/\\{1,2}[Nn]/g, '\n').replace(/\\{1,2}h/g, ' ');
  // HTML-style breaks, as seen in SRT files and scraped JSON.
  t = t.replace(/<br\s*\/?>/gi, '\n');
  // ASS override blocks: keep italic/bold/underline, drop everything else ({\an8}, {\pos(..)}, {\fad(..)}, ...).
  t = t.replace(/\{[^}]*\}/g, block => {
    if (!block.includes('\\')) return '';
    let out = '';
    for (const m of block.matchAll(/\\([ibu])(\d?)(?![a-z])/gi)) {
      const tag = m[1].toLowerCase();
      out += m[2] === '0' ? `</${tag}>` : `<${tag}>`;
    }
    return out;
  });
  // Presentational wrappers that WebVTT ignores anyway.
  t = t.replace(/<\/?(?:font|span|div|p)\b[^>]*>/gi, '');
  t = t.replace(/&nbsp;/gi, ' ');
  // A blank line ends a cue in WebVTT, so never emit one inside a cue.
  return t
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map(line => line.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}

/** True when text still contains something cleanCueText would change. */
export function needsCleaning(text) {
  return /\\{1,2}[Nnh]|<br\s*\/?>|\{[^}]*\\[^}]*\}|<\/?(?:font|span|div|p)\b/i.test(String(text ?? ''));
}

function pad(n, width) { return String(n).padStart(width, '0'); }

/** "1:02:03,5" / "02:03.50" -> "01:02:03.500". Returns null when it is not a timestamp. */
export function normalizeTimestamp(raw) {
  const m = String(raw).trim().match(/^(?:(\d{1,3}):)?(\d{1,2}):(\d{1,2})(?:[.,](\d{1,3}))?$/);
  if (!m) return null;
  const ms = m[4] ? m[4].padEnd(3, '0') : '000';
  return `${pad(m[1] || 0, 2)}:${pad(m[2], 2)}:${pad(m[3], 2)}.${ms}`;
}

function assTimestamp(raw) {
  // ASS uses H:MM:SS.cc (centiseconds).
  const m = String(raw).trim().match(/^(\d+):(\d{1,2}):(\d{1,2})[.:](\d{1,3})$/);
  if (!m) return null;
  const frac = m[4].length === 2 ? m[4] + '0' : m[4].padEnd(3, '0');
  return `${pad(m[1], 2)}:${pad(m[2], 2)}:${pad(m[3], 2)}.${frac}`;
}

const toMs = ts => { const [h, m, rest] = ts.split(':'); const [s, ms] = rest.split('.'); return ((+h * 60 + +m) * 60 + +s) * 1000 + +ms; };

function fromAss(text) {
  const lines = text.split(/\r?\n/);
  let inEvents = false;
  let fmt = null;
  const cues = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (/^\[.+\]$/.test(line)) { inEvents = /^\[events\]$/i.test(line); continue; }
    if (!inEvents) continue;
    if (/^format\s*:/i.test(line)) {
      fmt = line.replace(/^format\s*:/i, '').split(',').map(s => s.trim().toLowerCase());
      continue;
    }
    if (!/^dialogue\s*:/i.test(line)) continue;
    const cols = fmt || ['layer', 'start', 'end', 'style', 'name', 'marginl', 'marginr', 'marginv', 'effect', 'text'];
    const body = line.replace(/^dialogue\s*:/i, '').trimStart();
    // Text is the last column and may itself contain commas.
    const parts = [];
    let rest = body;
    for (let i = 0; i < cols.length - 1; i++) {
      const at = rest.indexOf(',');
      if (at < 0) break;
      parts.push(rest.slice(0, at));
      rest = rest.slice(at + 1);
    }
    parts.push(rest);
    const get = name => parts[cols.indexOf(name)];
    const start = assTimestamp(get('start') || '');
    const end = assTimestamp(get('end') || '');
    const rawText = get('text') ?? '';
    if (!start || !end || /\{[^}]*\\p[1-9]/.test(rawText)) continue; // skip drawing commands
    const textOut = cleanCueText(rawText);
    if (textOut) cues.push({ start, end, text: textOut });
  }
  cues.sort((a, b) => toMs(a.start) - toMs(b.start));
  return cues.map(c => `${c.start} --> ${c.end}\n${c.text}`).join('\n\n');
}

function fromSrt(text) {
  const out = [];
  for (const block of text.split(/\n{2,}/)) {
    const lines = block.split('\n').filter((l, i, a) => !(i === 0 && /^\d+$/.test(l.trim()) && a.length > 1));
    const at = lines.findIndex(l => l.includes('-->'));
    if (at < 0) continue;
    const [a, b = ''] = lines[at].split('-->');
    const start = normalizeTimestamp(a);
    const end = normalizeTimestamp(b.trim().split(/\s+/)[0]);
    if (!start || !end) continue;
    const body = cleanCueText(lines.slice(at + 1).join('\n'));
    if (body) out.push(`${start} --> ${end}\n${body}`);
  }
  return out.join('\n\n');
}

function fromVtt(text) {
  const blocks = text.split(/\n{2,}/);
  const out = [];
  for (const [i, block] of blocks.entries()) {
    if (i === 0) { out.push(block.replace(/^WEBVTT[^\n]*/, 'WEBVTT')); continue; }
    if (/^(?:NOTE|STYLE|REGION)\b/.test(block)) { out.push(block); continue; }
    const lines = block.split('\n');
    const at = lines.findIndex(l => l.includes('-->'));
    if (at < 0) continue;
    const [a, rest = ''] = lines[at].split('-->');
    const [endRaw, ...settings] = rest.trim().split(/\s+/);
    const start = normalizeTimestamp(a);
    const end = normalizeTimestamp(endRaw);
    if (!start || !end) continue;
    const body = cleanCueText(lines.slice(at + 1).join('\n'));
    if (!body) continue;
    const id = at > 0 ? lines.slice(0, at).join(' ') + '\n' : '';
    out.push(`${id}${start} --> ${end}${settings.length ? ' ' + settings.join(' ') : ''}\n${body}`);
  }
  return out.join('\n\n');
}

/** Convert SRT, ASS/SSA or WebVTT text into clean WebVTT. */
export function toWebVTT(input) {
  const text = String(input ?? '').replace(BOM, '').replace(/\r\n?/g, '\n').trim();
  if (!text) return 'WEBVTT\n';
  if (/^WEBVTT/.test(text)) return fromVtt(text) + '\n';
  if (/^\s*\[(?:script info|v4\+? styles|events)\]/im.test(text) || /^dialogue\s*:/im.test(text)) {
    const cues = fromAss(text);
    return `WEBVTT\n\n${cues}\n`;
  }
  const cues = fromSrt(text);
  return `WEBVTT\n\n${cues}\n`;
}
