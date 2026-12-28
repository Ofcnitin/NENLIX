import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanCueText, toWebVTT, normalizeTimestamp, needsCleaning, decodeSubtitleBytes } from '../src/subtitles.js';

test('literal \\N and \\n escapes become real line breaks', () => {
  assert.equal(cleanCueText('Where are you going?\\NI will be back.'), 'Where are you going?\nI will be back.');
  assert.equal(cleanCueText('Hello\\nWorld'), 'Hello\nWorld');
  assert.equal(cleanCueText('Double escaped\\\\nline'), 'Double escaped\nline');
  assert.equal(cleanCueText('Mr.\\hSmith'), 'Mr. Smith');
});

test('real newlines, <br> and blank lines never leave an empty line inside a cue', () => {
  assert.equal(cleanCueText('one<br>two<br/>three'), 'one\ntwo\nthree');
  assert.equal(cleanCueText('one\\N\\Ntwo'), 'one\ntwo');
  assert.equal(cleanCueText('one\n\n\ntwo'), 'one\ntwo');
});

test('ASS override tags are removed, italics and bold survive', () => {
  assert.equal(cleanCueText('{\\an8}Top line'), 'Top line');
  assert.equal(cleanCueText('{\\i1}whisper{\\i0} normal'), '<i>whisper</i> normal');
  assert.equal(cleanCueText('{\\pos(10,20)\\fad(100,100)}Hi'), 'Hi');
});

test('clean text is left alone', () => {
  const t = 'Already fine\nSecond line <i>italic</i> & more';
  assert.equal(cleanCueText(t), t);
  assert.equal(needsCleaning(t), false);
  assert.equal(needsCleaning('bad\\Nline'), true);
});

test('timestamps normalise', () => {
  assert.equal(normalizeTimestamp('00:00:01,500'), '00:00:01.500');
  assert.equal(normalizeTimestamp('1:02:03.5'), '01:02:03.500');
  assert.equal(normalizeTimestamp('02:03,25'), '00:02:03.250');
  assert.equal(normalizeTimestamp('nope'), null);
});

test('SRT converts to WebVTT with real line breaks', () => {
  const srt = '\uFEFF1\r\n00:00:01,000 --> 00:00:03,500\r\nHello\\NThere\r\n\r\n2\r\n00:00:04,000 --> 00:00:05,000\r\n<font color="#fff">Second</font>\r\n';
  const vtt = toWebVTT(srt);
  assert.match(vtt, /^WEBVTT\n\n00:00:01\.000 --> 00:00:03\.500\nHello\nThere\n\n00:00:04\.000 --> 00:00:05\.000\nSecond\n$/);
});

test('ASS converts to sorted WebVTT, keeps commas in text, skips drawings and comments', () => {
  const ass = [
    '[Script Info]', 'Title: x', '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
    'Dialogue: 0,0:00:05.00,0:00:07.50,Default,,0,0,0,,Second, with comma\\Nand break',
    'Comment: 0,0:00:00.00,0:00:01.00,Default,,0,0,0,,ignore me',
    'Dialogue: 0,0:00:00.00,0:00:00.50,Default,,0,0,0,,{\\p1}m 0 0 l 10 10{\\p0}',
    'Dialogue: 0,0:00:01.00,0:00:02.00,Default,,0,0,0,,{\\an8}First'
  ].join('\n');
  const vtt = toWebVTT(ass);
  assert.equal(vtt, 'WEBVTT\n\n00:00:01.000 --> 00:00:02.000\nFirst\n\n00:00:05.000 --> 00:00:07.500\nSecond, with comma\nand break\n');
});

test('existing WebVTT keeps its cues and settings but loses literal escapes', () => {
  const src = 'WEBVTT\n\nNOTE keep me\n\nintro\n00:00:01.000 --> 00:00:02.000 line:80%\nTop\\Nbottom\n';
  const vtt = toWebVTT(src);
  assert.match(vtt, /NOTE keep me/);
  assert.match(vtt, /intro\n00:00:01\.000 --> 00:00:02\.000 line:80%\nTop\nbottom/);
  assert.doesNotMatch(vtt, /\\N/);
});

test('empty input yields a valid empty file', () => {
  assert.equal(toWebVTT(''), 'WEBVTT\n');
});

test('decodeSubtitleBytes handles UTF-8 and falls back for legacy bytes', () => {
  assert.equal(decodeSubtitleBytes(new TextEncoder().encode('こんにちは')), 'こんにちは');
  assert.equal(decodeSubtitleBytes(Uint8Array.from([0x63, 0x61, 0x66, 0xe9])), 'café');
});
