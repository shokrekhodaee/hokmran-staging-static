import { createSyntheticFinancialReview } from '../_shared/synthetic_case.mjs';
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
function equal(a, b) { if (typeof a !== 'string' || typeof b !== 'string') return false; let d = a.length ^ b.length; for (let i=0; i<Math.max(a.length,b.length); i++) d |= (a.charCodeAt(i)||0) ^ (b.charCodeAt(i)||0); return d === 0; }
export async function onRequestPost({ request, env }) {
  if (!env.TEST_ACCESS_CODE) return json({ error: 'محیط آزمون تنظیم نشده است.' }, 503);
  if (!equal(request.headers.get('X-Hokmran-Test-Code'), env.TEST_ACCESS_CODE)) return json({ error: 'دسترسی آزمون مجاز نیست.' }, 403);
  const principal = request.headers.get('X-Hokmran-Test-Member');
  if (!['member-alpha', 'member-beta', 'company-gamma'].includes(principal)) return json({ error: 'هویت ساختگی معتبر نیست.' }, 403);
  let body; try { body = await request.json(); } catch { return json({ error: 'قالب درخواست نامعتبر است.' }, 400); }
  if (body?.case_id !== 'SYN-GOV-001' || !Array.isArray(body?.requested_chunk_ids) || body.requested_chunk_ids.some(id => typeof id !== 'string')) return json({ error: 'پرونده یا قطعات درخواستی معتبر نیستند.' }, 400);
  try {
    const { report } = createSyntheticFinancialReview(principal, body.requested_chunk_ids);
    return json({ report, notice: 'شبیه‌سازی قطعی با داده ساختگی؛ مدل AvalAI یا موتور زنده حکمران فراخوانی نشد.' });
  } catch { return json({ error: 'درخواست در آزمون شبیه‌سازی رد شد.' }, 403); }
}
