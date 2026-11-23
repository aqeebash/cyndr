import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  categoriesSchema,
  flagsSchema,
  managersSchema,
  packsSchema,
  parseData,
  tasksSchema,
} from '../src/data/schema';
import { validateDataset } from '../src/data/validation';

const rootDir = fileURLToPath(new URL('..', import.meta.url));

function readJson(label: string): unknown {
  const raw: unknown = JSON.parse(readFileSync(path.join(rootDir, label), 'utf8'));
  return raw;
}

function main(): void {
  const packs = parseData(readJson('data/packs.json'), packsSchema, 'data/packs.json');
  const managers = parseData(readJson('data/managers.json'), managersSchema, 'data/managers.json');
  const categories = parseData(
    readJson('data/categories.json'),
    categoriesSchema,
    'data/categories.json',
  );
  const taskFiles = readdirSync(path.join(rootDir, 'data/tasks'))
    .filter((file) => file.endsWith('.json'))
    .sort();
  const tasks = taskFiles.flatMap((file) => {
    const label = `data/tasks/${file}`;
    return parseData(readJson(label), tasksSchema, label);
  });

  const flagFiles = readdirSync(path.join(rootDir, 'data/flags'))
    .filter((file) => file.endsWith('.json'))
    .sort();
  const flags = flagFiles.flatMap((file) => {
    const label = `data/flags/${file}`;
    return parseData(readJson(label), flagsSchema, label);
  });

  const errors = validateDataset(managers, categories, tasks, packs, flags);

  if (errors.length > 0) {
    console.error(`Data validation failed with ${errors.length} error(s):`);
    for (const error of errors) {
      console.error(`  - ${error}`);
    }
    process.exitCode = 1;
    return;
  }

  console.log(
    `Data validation passed: ${packs.length} packs, ${managers.length} managers, ${categories.length} categories, ${tasks.length} tasks, ${flags.length} flags.`,
  );
}

try {
  main();
} catch (error) {
  console.error(
    `Data validation failed: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 1;
}
