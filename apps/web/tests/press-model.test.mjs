import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { movingPressParts } from '../src/lib/press-model.ts';

const loadPress = async () => {
  const bytes = await readFile(new URL('../public/kalora-press.glb', import.meta.url));
  return new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
};

test('Blender press selects the upper assembly after GLTFLoader sanitizes node names', async () => {
  const { scene } = await loadPress();
  const moving = movingPressParts(scene);
  assert.deepEqual(moving.map((part) => part.userData.name).sort(), ['Carrier.001', 'Heated platen.001']);
  const originalHeights = moving.map((part) => part.position.y);
  const sheet = scene.children.find((part) => part.userData.name === 'Recycled sheet');
  const sheetHeight = sheet.position.y;
  moving.forEach((part) => { part.position.y -= 280; });
  assert.deepEqual(moving.map((part) => part.position.y), originalHeights.map((height) => height - 280));
  assert.equal(sheet.position.y, sheetHeight);
});
