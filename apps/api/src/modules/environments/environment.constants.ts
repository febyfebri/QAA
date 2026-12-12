export const BROWSERS = ['Chromium', 'Firefox', 'WebKit'] as const;
export type Browser = (typeof BROWSERS)[number];

export const DEVICES = ['Desktop 1440', 'Tablet 768', 'Mobile 375'] as const;
export type Device = (typeof DEVICES)[number];

export const VARIABLE_TYPES = ['plain', 'secret'] as const;
export type VariableType = (typeof VARIABLE_TYPES)[number];

export const SECRET_MASK = '••••••••••••';
