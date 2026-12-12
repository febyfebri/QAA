import { decryptSecret, encryptSecret } from './secret-cipher';

const TEST_KEY = Buffer.alloc(32, 7).toString('base64');

describe('secret-cipher', () => {
  beforeEach(() => {
    process.env['SECRETS_ENCRYPTION_KEY'] = TEST_KEY;
  });

  it('round-trips a secret without storing the plaintext', () => {
    const encrypted = encryptSecret('s3cr3t-value');

    expect(encrypted).not.toContain('s3cr3t-value');
    expect(decryptSecret(encrypted)).toBe('s3cr3t-value');
  });

  it('produces different ciphertext for the same plaintext', () => {
    expect(encryptSecret('same-value')).not.toBe(encryptSecret('same-value'));
  });

  it('rejects tampered payloads', () => {
    const encrypted = encryptSecret('value');
    const tampered = `${encrypted.slice(0, -2)}AA`;

    expect(() => decryptSecret(tampered)).toThrow();
  });

  it('requires a 32-byte base64 key', () => {
    process.env['SECRETS_ENCRYPTION_KEY'] = Buffer.alloc(16, 1).toString('base64');

    expect(() => encryptSecret('value')).toThrow(
      'SECRETS_ENCRYPTION_KEY must be a base64-encoded 32-byte key',
    );
  });

  it('throws when the key is missing', () => {
    delete process.env['SECRETS_ENCRYPTION_KEY'];

    expect(() => encryptSecret('value')).toThrow(
      'SECRETS_ENCRYPTION_KEY is not set',
    );
  });
});
