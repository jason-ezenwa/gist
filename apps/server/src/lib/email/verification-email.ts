import { APP_CONFIG } from '@gist/contracts';
import { renderActionEmail } from './email-layout';
import type { VerificationEmailInput } from './email.types';
import { greetingFor } from './greeting';
import { sendEmail } from './send-email';

const LEAD = `Confirm your email to finish signing up for ${APP_CONFIG.name}. Then tell us what you've been reading.`;

const NOTE = `If you didn't sign up for ${APP_CONFIG.name}, ignore this.`;

// Better Auth's emailVerification.sendVerificationEmail.
export async function sendVerificationEmail({
  user,
  url,
}: VerificationEmailInput): Promise<void> {
  const greeting = greetingFor(user.name);

  await sendEmail({
    to: user.email,
    subject: `Verify your ${APP_CONFIG.name} email`,
    html: renderActionEmail({
      title: 'Verify your email',
      preheader: LEAD,
      paragraphs: [greeting.html, LEAD],
      action: { label: 'Verify email', url },
      note: NOTE,
    }),
    text: `${greeting.text}\n\n${LEAD}\n\n${url}\n\n${NOTE}\n\n${APP_CONFIG.name}`,
  });
}
