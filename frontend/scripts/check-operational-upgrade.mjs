import assert from 'node:assert/strict';
import { businessGreeting, businessDate } from '../src/lib/business-time.ts';
import { fetchAllPages } from '../src/lib/pagination.ts';
import { invalidateProductDomain } from '../src/lib/product-domain.ts';

let passed = 0;
for (const [india, expected] of [['00:00','Good evening'], ['04:59','Good evening'], ['05:00','Good morning'],
  ['11:59','Good morning'], ['12:00','Good afternoon'], ['16:59','Good afternoon'], ['17:00','Good evening'], ['23:59','Good evening']]) {
  assert.equal(businessGreeting(new Date(`2026-11-22T${india}:00+05:30`)), expected); passed++;
}
assert.match(businessDate(new Date('2026-11-22T18:31:00Z')), /23/); passed++;
assert.match(businessDate(new Date('2026-11-22T18:29:00Z')), /22/); passed++;
for (const count of [0, 1, 100, 101, 231, 501]) {
  const rows = Array.from({ length: count }, (_, i) => ({ id: String(i) })), calls = [];
  const result = await fetchAllPages(async page => { calls.push(page); return { items: rows.slice((page-1)*100, page*100), pages: Math.ceil(count/100), page, page_size: 100, total: count }; });
  assert.deepEqual(result, rows); assert.equal(calls.length, Math.max(1, Math.ceil(count/100))); passed += 2;
}
const legacy = [{ id: 'legacy' }]; assert.deepEqual(await fetchAllPages(async () => legacy), legacy); passed++;
const invalidated = [];
await invalidateProductDomain({ invalidateQueries: async ({ queryKey }) => invalidated.push(queryKey[0]) });
for (const root of ['products','product','product-master','product-stock-summary','inventory','dashboard','shop-products','pos-search','reports','report','employee']) {
  assert.ok(invalidated.includes(root), `Missing cache domain ${root}`); passed++;
}
console.log(`operational_frontend_checks_passed=${passed}`);
