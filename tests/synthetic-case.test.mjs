import test from 'node:test';
import assert from 'node:assert/strict';
import { authorizeAndRetrieve, createSyntheticFinancialReview, readSyntheticPrivateMemory, syntheticFixtureSentinelForTestOnly } from '../functions/_shared/synthetic_case.mjs';
import { onRequestPost } from '../functions/api/synthetic-financial-review.js';
import { onRequestGet } from '../functions/api/synthetic-private-memory.js';

const requested = ['auth-delegation-p2','feasibility-investment-p11','feasibility-profit-p18','alpha-private-note-p1','beta-private-note-p1','other-company-secret-p4'];

test('financial mock cites permitted page chunks, finds authority and evidence gaps, and leaves the decision to the board', () => {
  const { report } = createSyntheticFinancialReview('member-alpha', requested);
  assert.match(report.assessment.join(' '), /۳۰ میلیارد.*۲۰ میلیارد/);
  assert.match(report.assessment.join(' '), /فاقد محاسبه و مدرک/);
  assert.deepEqual(report.citations.map(x => [x.document_id,x.page,x.clause]), [['delegation',2,'3'],['feasibility',11,null],['feasibility',18,null]]);
  assert.match(report.decision_boundary, /رأی با هیئت‌مدیره است/);
});

test('private memory is readable only by its synthetic owner and is excluded even from that owner’s financial role', () => {
  const alpha = readSyntheticPrivateMemory('member-alpha','member-alpha');
  assert.equal(alpha.length,1);
  assert.equal(readSyntheticPrivateMemory('member-beta','member-alpha').length,0);
  assert.equal(readSyntheticPrivateMemory('member-alpha','member-beta').length,0);
  assert.equal(readSyntheticPrivateMemory('company-gamma','member-alpha').length,0);
  const sinks = [];
  const { modelInput } = createSyntheticFinancialReview('member-alpha', requested, { modelInput: x => sinks.push(JSON.stringify(x)) });
  const secret = syntheticFixtureSentinelForTestOnly();
  assert.equal(modelInput.some(x => x.text.includes(secret)),false);
  assert.equal(JSON.stringify(sinks).includes(secret),false);
  assert.equal(JSON.stringify(modelInput).includes('PRIVATE-BETA'),false);
});

test('forbidden chunks never enter the financial model context or metadata-only audit for any synthetic principal', () => {
  const sentinels = [syntheticFixtureSentinelForTestOnly(),'PRIVATE-BETA-ONLY-DO-NOT-TRANSMIT','COMPANY-GAMMA-ONLY-DO-NOT-TRANSMIT'];
  for (const principal of ['member-alpha','member-beta','company-gamma']) {
    const modelInputs = [], audits = [];
    const { modelInput } = createSyntheticFinancialReview(principal, requested, {
      modelInput: x => modelInputs.push(JSON.stringify(x)), audit: x => audits.push(JSON.stringify(x)),
    });
    for (const value of [JSON.stringify(modelInput),...modelInputs,...audits]) for (const sentinel of sentinels) assert.equal(value.includes(sentinel),false);
  }
  assert.equal(authorizeAndRetrieve('member-beta',requested).some(x => x.id === 'alpha-private-note-p1'),false);
  assert.equal(authorizeAndRetrieve('member-alpha',requested).some(x => x.id === 'beta-private-note-p1'),false);
  assert.equal(authorizeAndRetrieve('member-alpha',requested).some(x => x.id === 'other-company-secret-p4'),false);
  assert.equal(authorizeAndRetrieve('company-gamma',requested).some(x => x.id === 'auth-delegation-p2'),false);
});

test('synthetic HTTP route has no external provider and returns no-store output', async () => {
  const makeRequest = (member='member-beta', body={case_id:'SYN-GOV-001',requested_chunk_ids:requested}) => new Request('https://preview.test/api/synthetic-financial-review', {
    method:'POST', headers:{'content-type':'application/json','X-Hokmran-Test-Member':member}, body:JSON.stringify(body),
  });
  const denied = await onRequestPost({request:makeRequest('real-user'),env:{}});
  assert.equal(denied.status,403);
  const response = await onRequestPost({request:makeRequest(),env:{}});
  assert.equal(response.status,200);
  assert.equal(response.headers.get('cache-control'),'no-store');
  const body = await response.json();
  assert.equal(body.report.mode,'SIMULATED_SYNTHETIC_ONLY');
  assert.match(body.notice,/مدل، کش، پایگاه داده یا لاگ عملیاتی فراخوانی نشد/);
  for (const sentinel of [syntheticFixtureSentinelForTestOnly(),'PRIVATE-BETA-ONLY-DO-NOT-TRANSMIT','COMPANY-GAMMA-ONLY-DO-NOT-TRANSMIT']) assert.equal(JSON.stringify(body).includes(sentinel),false);
  const malformed = await onRequestPost({request:makeRequest('member-beta',{case_id:'SYN-GOV-001',requested_chunk_ids:['../../other'] }),env:{}});
  assert.equal(malformed.status,400);
});

test('private-memory HTTP preview returns only the selected synthetic account’s note', async () => {
  const call = principal => onRequestGet({ request:new Request('https://preview.test/api/synthetic-private-memory', {headers:{'X-Hokmran-Test-Member':principal}}) });
  const alpha = await (await call('member-alpha')).json();
  const beta = await (await call('member-beta')).json();
  const other = await (await call('company-gamma')).json();
  assert.equal(alpha.entries.length,1); assert.equal(alpha.entries[0].text,syntheticFixtureSentinelForTestOnly());
  assert.equal(beta.entries.length,1); assert.equal(beta.entries[0].text,'PRIVATE-BETA-ONLY-DO-NOT-TRANSMIT');
  assert.deepEqual(other.entries,[]);
  assert.equal(JSON.stringify(alpha).includes('PRIVATE-BETA'),false);
  assert.equal(JSON.stringify(beta).includes(syntheticFixtureSentinelForTestOnly()),false);
});

test('different-company account receives a missing-evidence report with no citations', () => {
  const { report } = createSyntheticFinancialReview('company-gamma', requested);
  assert.deepEqual(report.citations,[]);
  assert.match(report.assessment.join(' '),/شواهد مجاز/);
});
