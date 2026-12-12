export type CaseStatus = 'Passed' | 'Failed' | 'Flaky';

export type TestCase = {
  id: string;
  title: string;
  status: CaseStatus;
  tags: string[];
  owner: string;
  duration: string;
};

export type TestSuite = {
  id: string;
  name: string;
  count: number;
  schedule: string;
  owner: string;
  status: CaseStatus;
  initiallyOpen?: boolean;
  cases: TestCase[];
};

export const suites: TestSuite[] = [
  { id: 'checkout', name: 'Checkout & Promo', count: 14, schedule: '0 */4 * * *', owner: 'Sarah Kim', status: 'Failed', initiallyOpen: true, cases: [
    { id: 'TC-104', title: 'Apply Expired Coupon', status: 'Failed', tags: ['@checkout', '@regression'], owner: 'Sarah Kim', duration: '1.42s' },
    { id: 'TC-105', title: 'Apply Valid 20% Promo Code', status: 'Passed', tags: ['@checkout', '@smoke'], owner: 'Sarah Kim', duration: '1.18s' },
    { id: 'TC-106', title: 'Guest Checkout Express Shipping', status: 'Passed', tags: ['@checkout'], owner: 'Marcus Chen', duration: '2.04s' },
  ] },
  { id: 'auth', name: 'Auth & SSO Session', count: 22, schedule: '0 2 * * *', owner: 'Marcus Chen', status: 'Passed', initiallyOpen: true, cases: [
    { id: 'TC-218', title: 'SAML SSO Redirect & Callback', status: 'Passed', tags: ['@auth', '@smoke'], owner: 'Marcus Chen', duration: '940ms' },
    { id: 'TC-219', title: 'OAuth Token Refresh on Idle', status: 'Flaky', tags: ['@auth', '@regression'], owner: 'Marcus Chen', duration: '1.85s' },
  ] },
  { id: 'payments', name: 'Payment Gateway Webhooks', count: 16, schedule: '*/30 * * * *', owner: 'Elena Vance', status: 'Flaky', cases: [
    { id: 'TC-308', title: 'Stripe 3DS Modal', status: 'Flaky', tags: ['@payments', '@regression'], owner: 'Elena Vance', duration: '3.2s' },
  ] },
  { id: 'catalog', name: 'Catalog Search & Filters', count: 38, schedule: '0 6 * * 1-5', owner: 'Sarah Kim', status: 'Passed', cases: [
    { id: 'TC-087', title: 'Faceted Price Slider', status: 'Passed', tags: ['@catalog', '@regression'], owner: 'Sarah Kim', duration: '1.6s' },
  ] },
];

export const suiteTags = ['@checkout', '@auth', '@regression', '@smoke', '@payments', '@catalog'];
export const suiteOwners = [...new Set(suites.map(({ owner }) => owner))];
