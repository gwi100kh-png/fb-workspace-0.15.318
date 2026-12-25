import assert from 'node:assert/strict';
import test from 'node:test';
import {canvasWebglNoiseScript} from '../src/canvas-noise.mjs';

test('profile noise is stable, unique, and does not touch a visible page canvas', () => {
  const a = canvasWebglNoiseScript('MacIntel', 'profile-a');
  const b = canvasWebglNoiseScript('MacIntel', 'profile-b');
  assert.equal(a, canvasWebglNoiseScript('MacIntel', 'profile-a'));
  assert.notEqual(a, b);
  assert.match(a, /typ host/);
  assert.match(a, /readPixels/);
  assert.match(a, /enumerateDevices/);
  assert.match(a, /isConnected/);
  new Function(a);
});
