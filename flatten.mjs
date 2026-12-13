// On Windows, Next's static export writes prefetch files into nested folders
// (__next.a/b/__PAGE__.txt) while the browser asks for __next.a.b.__PAGE__.txt.
import { readdirSync, renameSync, rmSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const path = join(dir, e.name);
    if (!e.name.startsWith('__next.')) { walk(path); continue; }
    for (const f of readdirSync(path, { recursive: true, withFileTypes: true })) {
      if (!f.isFile()) continue;
      const full = join(f.parentPath, f.name);
      renameSync(full, join(dir, e.name + '.' + relative(path, full).split(sep).join('.')));
    }
    rmSync(path, { recursive: true });
  }
}
walk('out');
