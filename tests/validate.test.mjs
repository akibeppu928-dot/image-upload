import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_BYTES, extOf, validateMeta, sniff } from '../lib/validate.mjs';

test('jpg・png・webp は通す', () => {
  assert.equal(validateMeta({ name: 'a.jpg', size: 1000, type: 'image/jpeg' }).ok, true);
  assert.equal(validateMeta({ name: 'a.PNG', size: 1000, type: 'image/png' }).ok, true);
  assert.equal(validateMeta({ name: 'a.webp', size: 1000, type: 'image/webp' }).ok, true);
  assert.equal(validateMeta({ name: 'a.jpeg', size: 1000, type: 'image/jpeg' }).ext, 'jpg');
});

test('5MB以上は弾く(ちょうど5MBも弾く)', () => {
  assert.equal(validateMeta({ name: 'a.jpg', size: MAX_BYTES, type: 'image/jpeg' }).ok, false);
  assert.equal(validateMeta({ name: 'a.jpg', size: MAX_BYTES + 1, type: 'image/jpeg' }).ok, false);
  assert.equal(validateMeta({ name: 'a.jpg', size: MAX_BYTES - 1, type: 'image/jpeg' }).ok, true);
});

test('対応外の拡張子は弾く', () => {
  for (const name of ['a.gif', 'a.svg', 'a.pdf', 'a.exe', 'noext', 'a.jpg.exe']) {
    assert.equal(validateMeta({ name, size: 1000, type: '' }).ok, false, name);
  }
});

test('拡張子とMIMEタイプが食い違うものは弾く', () => {
  assert.equal(validateMeta({ name: 'a.png', size: 1000, type: 'image/jpeg' }).ok, false);
});

test('空ファイルは弾く', () => {
  assert.equal(validateMeta({ name: 'a.png', size: 0, type: 'image/png' }).ok, false);
});

test('拡張子の取り出し', () => {
  assert.equal(extOf('My.Photo.JPEG'), 'jpg');
  assert.equal(extOf('x'), '');
});

test('中身の先頭バイトで形式を見分ける', () => {
  assert.equal(sniff(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), 'jpg');
  assert.equal(sniff(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])), 'png');
  const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
  assert.equal(sniff(webp), 'webp');
  assert.equal(sniff(new TextEncoder().encode('<?php echo 1;')), null);
  assert.equal(sniff(new Uint8Array([])), null);
});
