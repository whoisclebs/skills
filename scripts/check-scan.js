import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export function checkScan(report, manifest) {
  const lockfile = report.Results?.find(result =>
    result.Type === 'npm' && result.Target === 'package-lock.json');
  const packages = new Set(lockfile?.Packages?.map(pkg => pkg.Name));
  if (!packages.size) throw new Error('Trivy did not report packages for package-lock.json');

  const direct = Object.keys({ ...manifest.dependencies, ...manifest.devDependencies });
  const missing = direct.filter(name => !packages.has(name));
  if (missing.length) throw new Error(`Trivy skipped dependencies: ${missing.join(', ')}`);
  return packages.size;
}

if (process.argv[1] === import.meta.filename) {
  const json = path => JSON.parse(readFileSync(path, 'utf8'));
  const count = checkScan(json(process.argv[2]), json(resolve(import.meta.dirname, '../package.json')));
  console.log(`Verified Trivy coverage of all direct dependencies among ${count} npm packages`);
}
