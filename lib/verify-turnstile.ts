const SITEVERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export type TurnstileResult = 'passed' | 'failed' | 'unavailable';

/** Only 'passed' may let a request through. */
export async function verifyTurnstile(token: string): Promise<TurnstileResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY;

  if (!secret) {
    console.error('TURNSTILE_SECRET_KEY is not set');
    return 'unavailable';
  }

  try {
    const response = await fetch(SITEVERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, response: token }),
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    const result = await response.json();

    if (result.success === true) return 'passed';

    console.warn('Turnstile rejected a token:', result['error-codes']);
    return 'failed';
  } catch (error) {
    console.error('Turnstile could not be reached:', error);
    return 'unavailable';
  }
}
