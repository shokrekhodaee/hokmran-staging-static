import test from 'node:test';
import assert from 'node:assert/strict';
import { authorizeAndRetrieve, createSyntheticFinancialReview, syntheticFixtureSentinelForTestOnly } from '../functions/_shared/synthetic_case.mjs';
import { onRequestPost } from '../functions/api/synthetic-financial-review.js';

test('synthetic financial role cites authorized page chunks and leaves decision to the board', () => {
  const { report } = createSyntheticFinancialReview('member-alpha', ['auth-delegation-p2','feasibility-investment-p11','feasibility-profit-p18']);
  assert.match(report.assessment.join(' '), /۳۰ میلیارد.*۲۰ میلیارد/);
  assert.match(report.assessment.join(' '), /فاقد محاسبه و مدرک/);
  assert.deepEqual(report.citations.map(x => [x.document_id,x.page,x.clause]), [['delegation',2,'3'],['feasibility',11,null],['feasibility',18,null]]);
  assert.match(report.decision_boundary, /رأی با هیئت‌مدیره است/);
});

test('member beta cannot retrieve member alpha private note; denied sentinel reaches no model, cache, or log sink', () => {
  const sentinel = syntheticFixtureSentinelForTestOnly();
  const requested = ['auth-delegation-p2','feasibility-investment-p11','feasibility-profit-p18','alpha-private-note-p1','other-company-secret-p4'];
  const modelInputs = [], cacheWrites = [], logs = [];
  const { modelInput } = createSyntheticFinancialReview('member-beta', requested, {
    modelInput: x => modelInputs.push(JSON.stringify(x)), cacheWrite: x => cacheWrites.push(JSON.stringify(x)), audit: x => logs.push(JSON.stringify(x)),
  });
  assert.equal(modelInput.some(x => x.text.includes(sentinel)), false);
  assert.equal(JSON.stringify(modelInputs).includes(sentinel), false);
  assert.equal(JSON.stringify(cacheWrites).includes(sentinel), false);
  assert.equal(JSON.stringify(logs).includes(sentinel), false);
  assert.equal(modelInputs.length, 1);
  assert.equal(cacheWrites.length, 1); // The mock cache sink receives authorized chunks only.
  assert.equal(logs.length, 1); // Audit contains metadata only.
  assert.equal(authorizeAndRetrieve('member-alpha', requested).some(x => x.text.includes(sentinel)), true);
  assert.equal(authorizeAndRetrieve('member-beta', requested).some(x => x.text.includes(sentinel)), false);
  assert.equal(authorizeAndRetrieve('member-alpha', requested).some(x => x.id === 'other-company-secret-p4'), false);
  assert.equal(authorizeAndRetrieve('company-gamma', requested).some(x => x.id === 'auth-delegation-p2'), false);
});

test('HTTP route is no-store, test guarded, and permits only synthetic principals', async () => {
  const makeRequest = (member, code='local-only-test') => new Request('https://staging.test/api/synthetic-financial-review', { method:'POST', headers:{'content-type':'application/json','X-Hokmran-Test-Code':code,'X-Hokmran-Test-Member':member}, body:JSON.stringify({case_id:'SYN-GOV-001',requested_chunk_ids:['auth-delegation-p2','feasibility-investment-p11','feasibility-profit-p18','alpha-private-note-p1']}) });
  const env = { TEST_ACCESS_CODE:'local-only-test' };
  const denied = await onRequestPost({request:makeRequest('member-beta','wrong'),env}); assert.equal(denied.status,403);
  const response = await onRequestPost({request:makeRequest('member-beta'),env}); assert.equal(response.status,200); assert.equal(response.headers.get('cache-control'),'no-store');
  const body = await response.json(); assert.equal(body.report.mode,'SIMULATED_SYNTHETIC_ONLY'); assert.match(body.notice,/فراخوانی نشد/);
  assert.equal(JSON.stringify(body).includes(syntheticFixtureSentinelForTestOnly()),false);
  const gamma = await onRequestPost({request:makeRequest('company-gamma'),env}); assert.equal(gamma.status,200);
  assert.equal(JSON.stringify(await gamma.json()).includes('COMPANY-GAMMA-ONLY-DO-NOT-TRANSMIT'),false);
});
