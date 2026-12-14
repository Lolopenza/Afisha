import { deepStrictEqual } from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

async function readSpec(path) {
  return JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
}

const actual = await readSpec('../../target/openapi.json');
// Как и в fetch-openapi.mjs, исключаем адрес тестового сервера.
delete actual.servers;
const snapshot = await readSpec('../openapi.json');

try {
  // Порядок ключей объектов и отступы JSON не влияют на сравнение.
  deepStrictEqual(snapshot, actual);
} catch (error) {
  console.error('Устарел frontend/openapi.json. Запустите текущий backend и выполните npm run api в frontend.');
  throw error;
}
