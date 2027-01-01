import { Resend } from 'resend';
import { i18n, type Locale } from '@/i18n.config';
import { CONTACT_LIMITS } from '@/lib/constants/contact';
import { getDictionary } from '@/lib/dictionary';
import { claimSend, releaseSend } from '@/lib/rate-limit';
import { verifyTurnstile } from '@/lib/verify-turnstile';
import { ConfirmationEmail } from '@/templates/confirmation-email';

const resend = new Resend(process.env.RESEND_API_KEY);

const LINE_BREAK = /[\r\n\u2028\u2029]/;
// A single bare address: no spaces, display names or lists
const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]+$/;

const isText = (value: unknown, max: number): value is string =>
  typeof value === 'string' && value.trim() !== '' && value.length <= max;

const fail = (error: string, status: number) =>
  Response.json({ error }, { status });

// Fixed wording only: see the note in ConfirmationEmail
async function sendConfirmation(to: string, requestedLang: unknown) {
  const { FROM_EMAIL, REPLY_TO } = process.env;
  const lang: Locale =
    i18n.locales.find((locale) => locale === requestedLang) ??
    i18n.defaultLocale;

  try {
    const { intl } = await getDictionary(lang);
    const { subject, message } = intl.page.contact.reply;

    const { error } = await resend.emails.send({
      from: `Rustam <${FROM_EMAIL}>`,
      to,
      reply_to: REPLY_TO || undefined,
      subject: `${subject
        .split('|')
        .map((part: string) => part.trim())
        .join(': ')} 🚀`,
      react: ConfirmationEmail({ lang, wording: message }),
      headers: { 'Auto-Submitted': 'auto-replied' }, // no out-of-office loops
    });

    if (error) throw error;
  } catch (error) {
    // The message itself was delivered, so the visitor still sees success
    console.error('Confirmation email failed:', error);
  }
}

export async function POST(req: Request) {
  const { FROM_EMAIL, BCC_EMAIL } = process.env;
  const body = await req.json().catch(() => null);
  const { name, email, message, token, lang } = body ?? {};

  if (!isText(name, CONTACT_LIMITS.name) || LINE_BREAK.test(name)) {
    return fail('Invalid name', 400);
  }

  if (!isText(email, CONTACT_LIMITS.email) || !EMAIL.test(email)) {
    return fail('Invalid email', 400);
  }

  if (!isText(message, CONTACT_LIMITS.message)) {
    return fail('Invalid message', 400);
  }

  if (!token || typeof token !== 'string') {
    return fail('Verification failed', 403);
  }

  const verification = await verifyTurnstile(token);

  if (verification === 'failed') {
    return fail('Verification failed', 403);
  }

  if (verification !== 'passed') {
    return fail('Verification is unavailable', 503);
  }

  if (!FROM_EMAIL || !BCC_EMAIL) {
    console.error('FROM_EMAIL or BCC_EMAIL is not set');
    return fail('Message could not be sent', 500);
  }

  // Claimed only now, so a typo or a failed captcha never locks a visitor out
  const ip = (req.headers.get('x-forwarded-for') ?? '127.0.0.1').split(',')[0];
  const remaining = claimSend(ip);

  if (remaining > 0) {
    return Response.json(
      { error: 'Too many requests. Please try again later', remaining },
      {
        status: 429,
        headers: { 'X-RateLimit-Remaining': remaining.toString() },
      }
    );
  }

  try {
    const { error } = await resend.emails.send({
      from: `Rustam <${FROM_EMAIL}>`,
      to: BCC_EMAIL, // the site owner
      reply_to: email,
      subject: `Contact form: ${name.trim()}`,
      text: [
        `Name: ${name.trim()}`,
        `Email: ${email}`,
        `Date: ${new Date().toUTCString()}`,
        '',
        message,
      ].join('\n'),
    });

    if (error) throw error;
  } catch (error) {
    releaseSend(ip);
    console.error('Resend failed:', error);
    return fail('Message could not be sent', 502);
  }

  await sendConfirmation(email, lang);

  return Response.json({ ok: true });
}
