import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Built by a factory in the app module, never by Nest's own resolution. */
const BUILT_BY_FACTORY = new Set(['health.service.ts']);

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : path.endsWith('.ts') && !path.endsWith('.test.ts') ? [path] : [];
  });

/**
 * `./run.sh` runs the API under tsx, which does not emit the type metadata Nest uses to guess a dependency from its
 * type. A controller or service whose constructor parameter has no `@Inject(...)` then gets `undefined`, and the
 * first request to it fails with "Cannot read properties of undefined" (the advertising page did exactly this).
 */
describe('Nest classes name their dependencies', () => {
  it('has an @Inject on every constructor parameter of a controller or injectable', () => {
    const missing: string[] = [];
    for (const file of walk(join(__dirname))) {
      const text = readFileSync(file, 'utf8');
      if (!/@(Controller|Injectable)\(/.test(text) || BUILT_BY_FACTORY.has(file.split('/').pop()!)) continue;
      for (const m of text.matchAll(/constructor\(([^)]*)\)/gs)) {
        for (const part of m[1]!.split(/,\s*(?=@|private|public|protected|readonly)/)) {
          if (/(private|public|protected)\s+readonly/.test(part) && !/@Inject\(/.test(part)) missing.push(`${file.replace(__dirname, 'src')}: ${part.trim().slice(0, 70)}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });
});
