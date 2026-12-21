import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { SECURITY_HEADERS } from '../scripts/headers.js';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('nginx sends the same security headers as scripts/headers.js', () => {
  const conf = read('nginx/security-headers.conf');
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    assert.ok(conf.includes(`add_header ${name} "${value}" always;`), name);
  }
});

test('Cloudflare sends the same security headers as scripts/headers.js', () => {
  const conf = read('public/_headers');
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    assert.ok(conf.includes(`  ${name}: ${value}\n`), name);
  }
});
