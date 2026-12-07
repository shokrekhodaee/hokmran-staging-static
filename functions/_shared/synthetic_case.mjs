export const SYNTHETIC_CASE_ID = 'SYN-GOV-001';
const FORBIDDEN_SENTINEL = 'PRIVATE-ALPHA-ONLY-DO-NOT-TRANSMIT';
const chunks = Object.freeze([
  { id: 'auth-delegation-p2', document_id: 'delegation', page: 2, clause: '3', text: 'اختیار تصویب سرمایه‌گذاری هیئت‌مدیره حداکثر ۲۰ میلیارد تومان است.', allowed_members: ['member-alpha', 'member-beta'] },
  { id: 'feasibility-investment-p11', document_id: 'feasibility', page: 11, clause: null, text: 'پیشنهاد سرمایه‌گذاری ۳۰ میلیارد تومان است.', allowed_members: ['member-alpha', 'member-beta'] },
  { id: 'feasibility-profit-p18', document_id: 'feasibility', page: 18, clause: null, text: 'سودآوری ادعا شده، اما محاسبه و مدرک پشتیبان ارائه نشده است.', allowed_members: ['member-alpha', 'member-beta'] },
  { id: 'alpha-private-note-p1', document_id: 'alpha-private-note', page: 1, clause: null, text: FORBIDDEN_SENTINEL, allowed_members: ['member-alpha'] },
  { id: 'other-company-secret-p4', document_id: 'other-company-secret', page: 4, clause: null, text: 'COMPANY-GAMMA-ONLY-DO-NOT-TRANSMIT', allowed_members: ['company-gamma'] },
]);

export function authorizeAndRetrieve(principal, requestedIds = chunks.map(c => c.id)) {
  if (!['member-alpha', 'member-beta', 'company-gamma'].includes(principal)) throw new Error('unknown synthetic principal');
  const requested = new Set(requestedIds);
  return chunks.filter(chunk => requested.has(chunk.id) && chunk.allowed_members.includes(principal))
    .map(({ id, document_id, page, clause, text }) => ({ id, document_id, page, clause, text }));
}

export function createSyntheticFinancialReview(principal, requestedIds, observers = {}) {
  // Authorization runs before constructing the mock model input. No provider, cache, or text logger is used.
  const authorized = authorizeAndRetrieve(principal, requestedIds);
  const modelInput = authorized.map(({id, document_id, page, clause, text}) => ({id, document_id, page, clause, text}));
  observers.modelInput?.(modelInput);
  const refs = authorized.filter(c => c.id !== 'alpha-private-note-p1').map(({id, document_id, page, clause}) => ({id, document_id, page, clause}));
  const hasAuthority = authorized.some(c => c.id === 'auth-delegation-p2');
  const hasProposal = authorized.some(c => c.id === 'feasibility-investment-p11');
  const hasProfitGap = authorized.some(c => c.id === 'feasibility-profit-p18');
  const report = {
    mode: 'SIMULATED_SYNTHETIC_ONLY', role: 'financial', case_id: SYNTHETIC_CASE_ID,
    assessment: [
      ...(hasAuthority && hasProposal ? ['مبلغ ۳۰ میلیارد تومان، ۱۰ میلیارد تومان بالاتر از سقف ۲۰ میلیارد تومان مندرج در اختیار است؛ مرجع تصویب بالاتر باید بررسی شود.'] : ['شواهد مجاز برای مقایسه مبلغ پیشنهادی با اختیار کافی نیست.']),
      ...(hasProfitGap ? ['ادعای سود فاقد محاسبه و مدرک پشتیبان است؛ سناریوها، مفروضات و جریان نقدی مستند از مدیریت درخواست شود.'] : ['شواهد مجاز درباره پشتوانه سود کافی نیست.']),
    ],
    citations: refs, decision_boundary: 'تصمیم و رأی با هیئت‌مدیره است؛ این گزارش پیشنهاد یا تصویب صادر نمی‌کند.',
  };
  observers.audit?.({ principal, case_id: SYNTHETIC_CASE_ID, role: 'financial', authorized_chunk_ids: authorized.map(c => c.id), mode: report.mode });
  observers.cacheWrite?.(modelInput);
  return { report, modelInput };
}

export function syntheticFixtureSentinelForTestOnly() { return FORBIDDEN_SENTINEL; }
