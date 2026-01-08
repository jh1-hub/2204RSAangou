
/**
 * 教育用RSA実装 (16進数4文字版)
 * 注意: 暗号学的な安全性はありません。
 */

const PUBLIC_EXPONENT = 65537;

const isPrime = (num) => {
  if (num < 2) return false;
  for (let i = 2, s = Math.sqrt(num); i <= s; i++)
    if (num % i === 0) return false;
  return true;
};

const gcd = (a, b) => {
  return b === 0 ? a : gcd(b, a % b);
};

const modInverse = (e, phi) => {
  let [m0, y, x] = [phi, 0, 1];
  if (phi === 1) return 0;
  while (e > 1) {
    let q = Math.floor(e / phi);
    let t = phi;
    phi = e % phi;
    e = t;
    t = y;
    y = x - q * y;
    x = t;
  }
  if (x < 0) x += m0;
  return x;
};

const powerMod = (base, exp, mod) => {
  let res = 1;
  base = base % mod;
  while (exp > 0) {
    if (exp % 2 === 1) res = Number((BigInt(res) * BigInt(base)) % BigInt(mod));
    base = Number((BigInt(base) * BigInt(base)) % BigInt(mod));
    exp = Math.floor(exp / 2);
  }
  return res;
};

// 鍵ペア生成 (n < 65536 に収めるため素数範囲を制限)
export const generateRSAKeys = () => {
  const primes = [];
  // 101〜251の素数なら、最大積は 251 * 241 = 60491 で FFFF(65535) に収まる
  for (let i = 101; i <= 251; i++) {
    if (isPrime(i)) primes.push(i);
  }

  let p, q, n, phi, d, e;
  
  do {
    p = primes[Math.floor(Math.random() * primes.length)];
    q = primes[Math.floor(Math.random() * primes.length)];
    while (p === q) q = primes[Math.floor(Math.random() * primes.length)];
    
    n = p * q;
    phi = (p - 1) * (q - 1);
    e = (phi > PUBLIC_EXPONENT && gcd(PUBLIC_EXPONENT, phi) === 1) ? PUBLIC_EXPONENT : 3;
    
    if (gcd(e, phi) === 1) {
      d = modInverse(e, phi);
      break;
    }
  } while (true);

  return { n, d, p, q, phi, e };
};

export const toHex4 = (num) => {
  return num.toString(16).toUpperCase().padStart(4, '0');
};

export const fromHex = (hex) => {
  return parseInt(hex, 16);
};

export const encrypt = (text, nHex) => {
  const n = fromHex(nHex);
  const e = (n > PUBLIC_EXPONENT) ? PUBLIC_EXPONENT : 3;
  return Array.from(text).map(char => powerMod(char.charCodeAt(0), e, n));
};

export const decrypt = (cipher, nHex, dHex) => {
  const n = fromHex(nHex);
  const d = fromHex(dHex);
  return cipher.map(c => String.fromCharCode(powerMod(c, d, n))).join('');
};
