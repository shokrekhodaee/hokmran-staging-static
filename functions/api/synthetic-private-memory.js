import { readSyntheticPrivateMemory } from '../_shared/synthetic_case.mjs';

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });

export async function onRequestGet({ request }) {
  const principal = request.headers.get('X-Hokmran-Test-Member');
  if (!['member-alpha', 'member-beta', 'company-gamma'].includes(principal)) return json({ error: 'هویت ساختگی معتبر نیست.' }, 403);
  const entries = readSyntheticPrivateMemory(principal, principal);
  return json({ mode: 'SIMULATED_SYNTHETIC_ONLY', entries });
}
