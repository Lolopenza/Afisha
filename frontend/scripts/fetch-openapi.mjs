// Снимает контракт с запущенного бэкенда в openapi.json; servers убирается, чтобы не шуметь в diff
import { writeFile } from 'node:fs/promises';

const target = process.env.API_TARGET ?? 'http://localhost:1616';
const response = await fetch(`${target}/v3/api-docs`);
if (!response.ok) {
  console.error(`GET ${target}/v3/api-docs -> ${response.status}`);
  process.exit(1);
}
const spec = await response.json();
delete spec.servers;
await writeFile(new URL('../openapi.json', import.meta.url), JSON.stringify(spec, null, 2) + '\n');
console.log(`openapi.json обновлён из ${target}`);
