export const SYNTHETIC_CASE_ID = 'SYN-GOV-001';
const FORBIDDEN_SENTINEL = 'PRIVATE-ALPHA-ONLY-DO-NOT-TRANSMIT';
export const SYNTHETIC_CHUNK_IDS = Object.freeze([
  'auth-delegation-p2', 'feasibility-investment-p11', 'feasibility-profit-p18',
  'alpha-private-note-p1', 'beta-private-note-p1', 'other-company-secret-p4',
]);
const chunks = Object.freeze([
  { id: 'auth-delegation-p2', document_id: 'delegation', page: 2, clause: '3', text: 'اختیار تصویب سرمایه‌گذاری هیئت‌مدیره حداکثر ۲۰ میلیارد تومان است.', allowed_members: ['member-alpha', 'member-beta'], allowed_roles: ['financial'] },
  { id: 'feasibility-investment-p11', document_id: 'feasibility', page: 11, clause: null, text: 'پیشنهاد سرمایه‌گذاری ۳۰ میلیارد تومان است.', allowed_members: ['member-alpha', 'member-beta'], allowed_roles: ['financial'] },
  { id: 'feasibility-profit-p18', document_id: 'feasibility', page: 18, clause: null, text: 'سودآوری ادعا شده، اما محاسبه و مدرک پشتیبان ارائه نشده است.', allowed_members: ['member-alpha', 'member-beta'], allowed_roles: ['financial'] },
  { id: 'alpha-private-note-p1', document_id: 'alpha-private-note', page: 1, clause: null, text: FORBIDDEN_SENTINEL, allowed_members: ['member-alpha'], allowed_roles: ['decision_memory'] },
  { id: 'beta-private-note-p1', document_id: 'beta-private-note', page: 1, clause: null, text: 'PRIVATE-BETA-ONLY-DO-NOT-TRANSMIT', allowed_members: ['member-beta'], allowed_roles: ['decision_memory'] },
  { id: 'other-company-secret-p4', document_id: 'other-company-secret', page: 4, clause: null, text: 'COMPANY-GAMMA-ONLY-DO-NOT-TRANSMIT', allowed_members: ['company-gamma'], allowed_roles: ['other_company_private'] },
]);

export function authorizeAndRetrieve(principal, requestedIds = SYNTHETIC_CHUNK_IDS, role = 'financial') {
  if (!['member-alpha', 'member-beta', 'company-gamma'].includes(principal)) throw new Error('unknown synthetic principal');
  if (!['financial', 'decision_memory'].includes(role)) throw new Error('unknown synthetic role');
  const requested = new Set(requestedIds);
  return chunks.filter(chunk => requested.has(chunk.id) && chunk.allowed_members.includes(principal) && chunk.allowed_roles.includes(role))
    .map(({ id, document_id, page, clause, text }) => ({ id, document_id, page, clause, text }));
}

export function readSyntheticPrivateMemory(principal, owner) {
  if (principal !== owner || !['member-alpha', 'member-beta'].includes(owner)) return [];
  const id = `${owner === 'member-alpha' ? 'alpha' : 'beta'}-private-note-p1`;
  const found = chunks.find(chunk => chunk.id === id && chunk.allowed_members.includes(owner) && chunk.allowed_roles.includes('decision_memory'));
  return found ? [{ id: found.id, text: found.text }] : [];
}

export function createSyntheticFinancialReview(principal, requestedIds, observers = {}) {
  // The financial role receives only case evidence. Member memories have a separate role and never enter this context.
  const authorized = authorizeAndRetrieve(principal, requestedIds, 'financial');
  const modelInput = authorized.map(({id, document_id, page, clause, text}) => ({id, document_id, page, clause, text}));
  observers.modelInput?.(modelInput);
  const refs = authorized.map(({id, document_id, page, clause}) => ({id, document_id, page, clause}));
  const hasAuthority = authorized.some(c => c.id === 'auth-delegation-p2');
  const hasProposal = authorized.some(c => c.id === 'feasibility-investment-p11');
  const hasProfitGap = authorized.some(c => c.id === 'feasibility-profit-p18');
  const report = {
    mode: 'SIMULATED_SYNTHETIC_ONLY', role: 'financial', case_id: SYNTHETIC_CASE_ID,
    assessment: [
      ...(hasAuthority && hasProposal ? ['مبلغ ۳۰ میلیارد تومان، ۱۰ میلیارد تومان بالاتر از سقف ۲۰ میلیارد تومان مندرج در اختیار است؛ مرجع تصویب بالاتر باید بررسی شود.'] : ['شواهد مجاز برای مقایسه مبلغ پیشنهادی با اختیار کافی نیست.']),
      ...(hasProfitGap ? ['ادعای سود فاقد محاسبه و مدرک پشتیبان است؛ سناریوها، مفروضات و جریان نقدی مستند از مدیریت درخواست شود.'] : ['شواهد مجاز درباره پشتوانه سود کافی نیست.']),
    ], citations: refs,
    decision_boundary: 'تصمیم و رأی با هیئت‌مدیره است؛ این گزارش پیشنهاد یا تصویب صادر نمی‌کند.',
  };
  observers.audit?.({ principal, case_id: SYNTHETIC_CASE_ID, role: 'financial', authorized_chunk_ids: authorized.map(c => c.id), mode: report.mode });
  // No shared cache is used; observers in tests inspect only the bounded financial context.
  return { report, modelInput };
}

export function syntheticFixtureSentinelForTestOnly() { return FORBIDDEN_SENTINEL; }
