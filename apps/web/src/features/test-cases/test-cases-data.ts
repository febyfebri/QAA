export type CaseItem = {
  id: string; name: string; description: string; type: 'UI' | 'API'; suite: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low'; status: 'Ready' | 'Draft' | 'Deprecated';
  tags: string[]; result: 'Passed' | 'Failed' | 'Flaky' | 'Not run'; lastRun: string; duration: string;
  owner: string; initials: string;
};

export const testCases: CaseItem[] = [
  { id: 'TC-1024', name: 'Checkout with saved Visa & 3DS', description: 'Completes 3DS challenge modal and asserts order confirmation', type: 'UI', suite: 'Core E-Commerce', priority: 'Critical', status: 'Ready', tags: ['@checkout', '@payments', '@smoke'], result: 'Failed', lastRun: '12m ago', duration: '1.42s', owner: 'Sarah Kim', initials: 'SK' },
  { id: 'TC-1025', name: 'POST /v2/cart/apply-promo', description: 'Verifies 20% discount calculation and expired code 422 response', type: 'API', suite: 'API Contracts', priority: 'High', status: 'Ready', tags: ['@api', '@checkout'], result: 'Passed', lastRun: '18m ago', duration: '0.34s', owner: 'Marcus Chen', initials: 'MC' },
  { id: 'TC-1026', name: 'OAuth2 SSO redirect & session', description: 'Validates PKCE callback token exchange and cookie persistence', type: 'UI', suite: 'Auth & Onboarding', priority: 'Critical', status: 'Ready', tags: ['@auth', '@smoke', '@regression'], result: 'Flaky', lastRun: '41m ago', duration: '3.18s', owner: 'Elena Rostova', initials: 'ER' },
  { id: 'TC-1027', name: 'Stripe webhook signature verify', description: 'Rejects tampered HMAC payloads and processes payment_intent.succeeded', type: 'API', suite: 'API Contracts', priority: 'High', status: 'Ready', tags: ['@api', '@payments'], result: 'Passed', lastRun: '1h ago', duration: '0.21s', owner: 'Marcus Chen', initials: 'MC' },
  { id: 'TC-1028', name: 'Guest checkout address autocomplete', description: 'Selects address suggestion and populates postal code', type: 'UI', suite: 'Core E-Commerce', priority: 'Medium', status: 'Draft', tags: ['@checkout', '@regression'], result: 'Not run', lastRun: '—', duration: '—', owner: 'David Park', initials: 'DP' },
  { id: 'TC-1029', name: 'Legacy v1 login banner check', description: 'Captures full-page screenshot diff on deprecated /v1/login route', type: 'UI', suite: 'Visual Regression', priority: 'Low', status: 'Deprecated', tags: ['@auth', '@regression'], result: 'Passed', lastRun: '3d ago', duration: '2.05s', owner: 'Sarah Kim', initials: 'SK' },
];

export const caseSuites = [...new Set(testCases.map(({ suite }) => suite))];
export const caseTags = [...new Set(testCases.flatMap(({ tags }) => tags))];
export const caseOwners = [...new Set(testCases.map(({ initials, owner }) => `${initials}|${owner}`))];
