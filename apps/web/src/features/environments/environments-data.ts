export type EnvVariable = {
  id: number;
  key: string;
  value: string;
  type: 'plain' | 'secret';
  scope: string;
};

export type EnvCredential = {
  id: number;
  role: string;
  username: string;
  lastUsed: string;
};

export type EnvironmentItem = {
  id: string;
  name: string;
  url: string;
  description: string;
  tag: string;
  status: 'Online' | 'Degraded' | 'Offline';
  statusText: string;
  checkedAt: string;
  stepTimeout: number;
  navTimeout: number;
  retries: number;
  variables: EnvVariable[];
  credentials: EnvCredential[];
  browsers: ('Chromium' | 'Firefox' | 'WebKit')[];
  devices: ('Desktop 1440' | 'Tablet 768' | 'Mobile 375')[];
  headless: boolean;
  setupHook: string;
  teardownHook: string;
};

const defaultVariables: EnvVariable[] = [
  { id: 1, key: 'API_BASE_URL', value: 'https://api.staging.acme.dev/v2', type: 'plain', scope: 'Global' },
  { id: 2, key: 'STRIPE_TEST_KEY', value: 'sk_test_51N9xK2L8vQp', type: 'secret', scope: 'Checkout' },
  { id: 3, key: 'OAUTH_CLIENT_SECRET', value: 'tf_sec_9982a4c1e0', type: 'secret', scope: 'Auth' },
  { id: 4, key: 'FEATURE_COUPON_V2', value: 'true', type: 'plain', scope: 'Global' },
];

const defaultCredentials: EnvCredential[] = [
  { id: 1, role: 'Standard Shopper', username: 'qa.shopper@acme.dev', lastUsed: '2m ago' },
  { id: 2, role: 'VIP Member', username: 'qa.vip@acme.dev', lastUsed: '18m ago' },
  { id: 3, role: 'Store Admin', username: 'qa.admin@acme.dev', lastUsed: '1h ago' },
];

const defaultSetup = `export async function setup({ request, baseURL }) {\n  await request.post(\`\${baseURL}/api/v2/qa/seed-cart\`, {\n    data: { coupon: 'SPRING2023', expired: true }\n  });\n}`;
const defaultTeardown = `export async function teardown({ request, baseURL }) {\n  await request.delete(\`\${baseURL}/api/v2/qa/cleanup-session\`);\n}`;

export const initialEnvironments: EnvironmentItem[] = [
  {
    id: 'local',
    name: 'Local',
    url: 'http://localhost:3000',
    description: 'Developer workstation instance with local Docker mock services.',
    tag: 'Isolated',
    status: 'Offline',
    statusText: 'Offline',
    checkedAt: 'Checked 12m ago',
    stepTimeout: 10000,
    navTimeout: 30000,
    retries: 0,
    variables: defaultVariables,
    credentials: defaultCredentials,
    browsers: ['Chromium'],
    devices: ['Desktop 1440'],
    headless: false,
    setupHook: defaultSetup,
    teardownHook: defaultTeardown,
  },
  {
    id: 'development',
    name: 'Development',
    url: 'https://dev.acme.internal',
    description: 'Continuous integration preview deployed from main branch commits.',
    tag: 'CI',
    status: 'Degraded',
    statusText: 'Degraded (480ms)',
    checkedAt: 'Checked 3m ago',
    stepTimeout: 15000,
    navTimeout: 30000,
    retries: 1,
    variables: defaultVariables,
    credentials: defaultCredentials,
    browsers: ['Chromium', 'Firefox'],
    devices: ['Desktop 1440', 'Tablet 768'],
    headless: true,
    setupHook: defaultSetup,
    teardownHook: defaultTeardown,
  },
  {
    id: 'staging',
    name: 'Staging',
    url: 'https://staging.acme.dev',
    description: 'Pre-production release verification environment mirroring Production data.',
    tag: 'Default',
    status: 'Online',
    statusText: 'Online (42ms)',
    checkedAt: 'Checked 1m ago',
    stepTimeout: 10000,
    navTimeout: 30000,
    retries: 2,
    variables: defaultVariables,
    credentials: defaultCredentials,
    browsers: ['Chromium', 'Firefox'],
    devices: ['Desktop 1440', 'Tablet 768'],
    headless: true,
    setupHook: defaultSetup,
    teardownHook: defaultTeardown,
  },
  {
    id: 'production',
    name: 'Production',
    url: 'https://shop.acme.com',
    description: 'Live customer storefront. Read-only smoke checks permitted.',
    tag: 'Protected',
    status: 'Online',
    statusText: 'Online (28ms)',
    checkedAt: 'Checked 45s ago',
    stepTimeout: 10000,
    navTimeout: 30000,
    retries: 2,
    variables: defaultVariables,
    credentials: defaultCredentials,
    browsers: ['Chromium', 'Firefox', 'WebKit'],
    devices: ['Desktop 1440'],
    headless: true,
    setupHook: defaultSetup,
    teardownHook: defaultTeardown,
  },
];
