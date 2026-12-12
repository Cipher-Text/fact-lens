import { argon2, randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * Password hashing (ADR-046, docs/plans/auth-in-app.md, step A3). Argon2id from Node's own crypto module, with the
 * OWASP parameters: 19 MiB of memory, two passes, one lane. The stored form records its own parameters, so they can be
 * raised later without breaking existing passwords: `argon2id$v=19$m=<KiB>,t=<passes>,p=<lanes>$<salt>$<hash>`.
 */

const PARAMS = { memory: 19456, passes: 2, parallelism: 1 } as const;
const SALT_BYTES = 16;
const HASH_BYTES = 32;

function derive(password: string, salt: Buffer, params: { memory: number; passes: number; parallelism: number }, length: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    argon2('argon2id', {
      message: Buffer.from(password, 'utf8'),
      nonce: salt,
      parallelism: params.parallelism,
      passes: params.passes,
      memory: params.memory,
      tagLength: length,
    }, (error, hash) => (error ? reject(error) : resolve(hash)));
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const hash = await derive(password, salt, PARAMS, HASH_BYTES);
  return `argon2id$v=19$m=${PARAMS.memory},t=${PARAMS.passes},p=${PARAMS.parallelism}$${salt.toString('base64')}$${hash.toString('base64')}`;
}

/** Checks a password against a stored hash in constant time. A malformed stored value is a failed check, never an error. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 5 || parts[0] !== 'argon2id' || parts[1] !== 'v=19') return false;
  const params = /^m=(\d+),t=(\d+),p=(\d+)$/.exec(parts[2] ?? '');
  if (!params) return false;
  const memory = Number(params[1]);
  const passes = Number(params[2]);
  const parallelism = Number(params[3]);
  const salt = Buffer.from(parts[3] ?? '', 'base64');
  const expected = Buffer.from(parts[4] ?? '', 'base64');
  if (expected.length === 0 || salt.length === 0) return false;
  const actual = await derive(password, salt, { memory, passes, parallelism }, expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/**
 * A hash checked when no account matches the address, so a failed sign-in takes as long whether or not the account
 * exists. The password it stands for is random and never used.
 */
let dummy: Promise<string> | null = null;
export function verifyAgainstDummy(password: string): Promise<boolean> {
  dummy ??= hashPassword(randomBytes(24).toString('base64'));
  return dummy.then((stored) => verifyPassword(password, stored)).then(() => false);
}

/**
 * Passwords so common that a stolen list would open them first, and the usual ways of dressing one up. A short
 * built-in list, not a full breach corpus. The check is wider than an exact match: it ignores case, undoes the common
 * letter swaps (p4ssw0rd), ignores digits and symbols added at either end (password1234!), and refuses a password that
 * is one repeated chunk, a run along the alphabet or a keyboard row. A long passphrase of ordinary words passes.
 */
const COMMON = [
  'password', 'passw0rd', 'qwerty', 'letmein', 'welcome', 'admin', 'administrator', 'iloveyou', 'abc123', 'monkey', 'dragon',
  'football', 'baseball', 'basketball', 'changeme', 'secret', 'trustno1', 'sunshine', 'master', 'login', 'princess', 'starwars',
  'whatever', 'freedom', 'hello', 'qwertyuiop', 'zaq12wsx', 'bangladesh', 'dhaka', 'factlens', 'newsroom', 'editor', 'reporter',
  'journalist', 'publish', 'default', 'guest', 'user', 'test', 'testing', 'root', 'toor', 'pass', 'passcode', 'letmein1',
  'superman', 'batman', 'michael', 'shadow', 'jordan', 'hunter', 'ranger', 'buster', 'soccer', 'hockey', 'killer', 'george',
  'charlie', 'andrew', 'thomas', 'summer', 'winter', 'spring', 'autumn', 'internet', 'computer', 'cricket', 'iloveu', 'google',
  'facebook', 'whatsapp', 'liverpool', 'chelsea', 'arsenal', 'barcelona', 'madrid', 'mustang', 'harley', 'yankees', 'cowboys',
  'asdfghjkl', 'zxcvbnm', '1q2w3e4r', '1qaz2wsx', 'q1w2e3r4', 'passw0rd', 'p455w0rd', 'abcd1234', 'asdf1234', 'qwer1234',
  'iloveyou2', 'princess1', 'monkey123', 'dragon123', 'master123', 'welcome123', 'admin1234', 'letmein123',
];

const SWAPS: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '@': 'a', '$': 's', '!': 'i' };
/** Lower case, common swaps undone, and digits and symbols at the ends removed: `P@ssw0rd2024!` becomes `password`. */
const stem = (value: string): string =>
  value.toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g, '').replace(/[0134578@$!]/g, (c) => SWAPS[c] ?? c).replace(/^[^a-z]+|[^a-z]+$/g, '');

const COMMON_EXACT = new Set(COMMON.map((c) => c.toLowerCase()));
const COMMON_STEMS = new Set(COMMON.map(stem).filter((c) => c.length >= 4));
/** Runs that are guessed first: the alphabet, the digits and the three keyboard rows, forwards or backwards. */
const RUNS = ['abcdefghijklmnopqrstuvwxyz', '01234567890123456789', 'qwertyuiopasdfghjklzxcvbnm', 'qazwsxedcrfvtgbyhnujmikolp'];

export function isCommonPassword(password: string): boolean {
  const lower = password.toLowerCase();
  if (COMMON_EXACT.has(lower)) return true;
  const core = stem(password);
  if (core.length >= 4 && COMMON_STEMS.has(core)) return true;
  // One chunk repeated, such as aaaaaaaaaaaa or abcdabcdabcd.
  if (/^(.{1,6})\1+$/su.test(lower)) return true;
  const reversed = [...lower].reverse().join('');
  return RUNS.some((run) => run.includes(lower) || run.includes(reversed));
}
