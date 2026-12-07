import { createSyntheticFinancialReview, SYNTHETIC_CASE_ID, SYNTHETIC_CHUNK_IDS } from '../_shared/synthetic_case.mjs';

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const principals = new Set(['member-alpha', 'member-beta', 'company-gamma']);

export async function onRequestPost({ request }) {
  const principal = request.headers.get('X-Hokmran-Test-Member');
  if (!principals.has(principal)) return json({ error: 'هویت ساختگی معتبر نیست.' }, 403);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'قالب درخواست نامعتبر است.' }, 400); }
  if (body?.case_id !== SYNTHETIC_CASE_ID || !Array.isArray(body?.requested_chunk_ids) || body.requested_chunk_ids.length > 10 || body.requested_chunk_ids.some(id => typeof id !== 'string' || !SYNTHETIC_CHUNK_IDS.includes(id))) {
    return json({ error: 'پرونده یا قطعات درخواستی معتبر نیستند.' }, 400);
  }
  try {
    const { report } = createSyntheticFinancialReview(principal, body.requested_chunk_ids);
    return json({ report, notice: 'شبیه‌سازی قطعی با داده ساختگی؛ هویت واقعی، OpenFGA، مخزن سند، مدل، کش، پایگاه داده یا لاگ عملیاتی فراخوانی نشد.' });
  } catch { return json({ error: 'درخواست در آزمون شبیه‌سازی رد شد.' }, 403); }
}
