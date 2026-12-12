export const metrics = [
  { label: 'Total Tests', value: '1,248', change: '+34 wk', icon: 'checklist' },
  { label: 'Pass Rate', value: '94.2%', change: '+1.8%', icon: 'pass' },
  { label: 'Failed', value: '18', change: '-4 today', icon: 'failed' },
  { label: 'Avg Duration', value: '1m 42s', change: '-12s', icon: 'duration' },
] as const;

export const passRate = [
  { day: 'Nov 12', rate: 88.5 }, { day: 'Nov 14', rate: 90.5 },
  { day: 'Nov 16', rate: 89.5 }, { day: 'Nov 18', rate: 92 },
  { day: 'Nov 20', rate: 91.5 }, { day: 'Nov 22', rate: 93.5 },
  { day: 'Nov 24', rate: 87.5 }, { day: 'Nov 26', rate: 91 },
  { day: 'Nov 28', rate: 93 }, { day: 'Nov 30', rate: 94 },
  { day: 'Dec 02', rate: 93.2 }, { day: 'Dec 04', rate: 95.2 },
  { day: 'Dec 06', rate: 94.8 }, { day: 'Dec 08', rate: 96 },
  { day: 'Dec 11', rate: 94.2 },
];

export const recentRuns = [
  { id: '#4812', name: 'Checkout & Promo', detail: 'Staging · Chromium · 13/14 passed · 2m ago', status: 'Failed' },
  { id: '#4811', name: 'Auth & SSO Session', detail: 'Staging · WebKit · 22/22 passed · 18m ago', status: 'Passed' },
  { id: '#4810', name: 'Catalog Search & Filters', detail: 'Production · Chromium · 38/38 passed · 1h ago', status: 'Passed' },
  { id: '#4809', name: 'Payment Gateway Webhooks', detail: 'Staging · Firefox · 15/16 passed · 2h ago', status: 'Flaky' },
] as const;

export const flakyTests = [
  { id: 'TC-104 Apply Expired Coupon', suite: 'Checkout', rate: '24.0%', outcomes: 'PFPFPFPPFP', retries: '1.6' },
  { id: 'TC-219 OAuth Token Refresh', suite: 'Auth', rate: '14.5%', outcomes: 'PPFPFPPPPP', retries: '1.2' },
  { id: 'TC-308 Stripe 3DS Modal', suite: 'Payments', rate: '11.0%', outcomes: 'PPPPFPPPPP', retries: '0.9' },
  { id: 'TC-087 Faceted Price Slider', suite: 'Search', rate: '6.2%', outcomes: 'PPPPPPFPPP', retries: '0.4' },
] as const;
