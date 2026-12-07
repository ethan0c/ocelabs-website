import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultInput } from './pricing';
import { diffInputs, switchKind } from './quote-diff';

test('diff names package, add-on and timeline changes, with what each costs', () => {
  const a = defaultInput('website');
  const b = { ...defaultInput('brand'), qty: { booking: 1, copy: 2 }, rush: 'fast' };
  const d = diffInputs(a, b);
  assert.deepEqual(d.map((c) => c.sign), ['~', '~', '+', '+', '~']);
  assert.equal(d[0].amount, 5000);
  assert.match(d[3].text, /Online booking/);
  assert.equal(d[3].amount, 500);
  assert.match(d[2].text, /Copywriting ×2/);
});

test('no changes, no lines', () => {
  assert.deepEqual(diffInputs(defaultInput('website'), defaultInput('website')), []);
});

test('switching package drops what it does not offer and keeps hand-set pages', () => {
  const start = { ...defaultInput('website'), qty: { localseo: 1, contentplan: 1, booking: 1 }, pages: 8 };
  const r = switchKind(start, 'starter');
  assert.deepEqual(r.dropped, ['Keyword research and content plan']);
  assert.equal(r.input.qty.booking, 1);
  assert.equal(r.input.pages, 8);
  assert.equal(switchKind(defaultInput('website'), 'brand').input.pages, 10);
});
