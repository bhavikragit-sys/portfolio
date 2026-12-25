'use server';

import crypto from 'node:crypto';
import { headers } from 'next/headers';
import { Resend } from 'resend';
import { connectToDatabase } from '@/lib/db/mongoose';
import { MessageModel } from '@/lib/db/message.model';
import { RateLimitModel } from '@/lib/db/rate-limit.model';
import { contactSchema } from '@/lib/validation/contact';

export type ContactActionState = {
  status: 'idle' | 'success' | 'error';
  message: string;
  submissionId?: number;
  fieldErrors?: Partial<Record<'name' | 'topic' | 'email' | 'message', string>>;
  values?: {
    name: string;
    topic: string;
    email: string;
    message: string;
  };
};

const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

async function sendContactNotification(input: {
  name: string;
  topic: string;
  email: string;
  message: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return;

  const to = process.env.CONTACT_TO_EMAIL?.trim() || 'bhavikragit@gmail.com';
  const from =
    process.env.CONTACT_FROM_EMAIL?.trim() || 'Portfolio <onboarding@resend.dev>';
  const detailsText = input.message.trim() || '(no extra details)';

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from,
    to,
    replyTo: input.email,
    subject: `[Portfolio] ${input.topic} — ${input.name}`,
    text: [
      `New note from ${input.name} (${input.email})`,
      `Topic: ${input.topic}`,
      '',
      detailsText,
    ].join('\n'),
    html: `<div style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 13px; line-height: 1.6; color: #141414; max-width: 560px;">
  <p style="margin: 0 0 12px;"><strong>New note via PING.MSG</strong></p>
  <p style="margin: 0 0 4px;"><strong>From:</strong> ${escapeHtml(input.name)} &lt;${escapeHtml(input.email)}&gt;</p>
  <p style="margin: 0 0 12px;"><strong>Topic:</strong> ${escapeHtml(input.topic)}</p>
  <div style="border-left: 2px solid #ff2b24; padding-left: 12px; white-space: pre-wrap;">${escapeHtml(detailsText)}</div>
</div>`,
  });

  if (error) {
    console.error('Resend notification failed:', error);
  }
}

async function getHashedClientKey(): Promise<string> {
  const hdrs = await headers();
  const forwarded = hdrs.get('x-forwarded-for');
  const realIp = hdrs.get('x-real-ip');
  const rawIp = forwarded?.split(',')[0]?.trim() || realIp?.trim() || 'unknown';
  const bucket = Math.floor(Date.now() / RATE_LIMIT_WINDOW_MS);
  const hash = crypto.createHash('sha256').update(`${rawIp}:${bucket}`).digest('hex');
  return `contact:${hash}`;
}

async function consumeRateLimit(): Promise<boolean> {
  const key = await getHashedClientKey();
  const now = new Date();
  const expiresAt = new Date(
    (Math.floor(now.getTime() / RATE_LIMIT_WINDOW_MS) + 2) * RATE_LIMIT_WINDOW_MS
  );

  const doc = await RateLimitModel.findOneAndUpdate(
    { key },
    {
      $inc: { count: 1 },
      $setOnInsert: { expiresAt },
    },
    { upsert: true, returnDocument: 'after' }
  ).lean();

  return (doc?.count ?? 1) <= RATE_LIMIT_MAX;
}

export async function submitContactForm(
  _prevState: ContactActionState,
  formData: FormData
): Promise<ContactActionState> {
  const raw = {
    name: String(formData.get('name') ?? ''),
    topic: String(formData.get('topic') ?? ''),
    email: String(formData.get('email') ?? ''),
    message: String(formData.get('message') ?? ''),
    website: String(formData.get('website') ?? ''),
  };

  // Honeypot trap: silently report success without persisting spam
  if (raw.website.length > 0) {
    return {
      status: 'success',
      message: "Got it. I'll reply by email.",
      submissionId: Date.now(),
    };
  }

  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Partial<
      Record<'name' | 'topic' | 'email' | 'message', string>
    > = {};
    for (const issue of parsed.error.issues) {
      const path = issue.path[0];
      if (
        path === 'name' ||
        path === 'topic' ||
        path === 'email' ||
        path === 'message'
      ) {
        if (!fieldErrors[path]) fieldErrors[path] = issue.message;
      }
    }
    return {
      status: 'error',
      message: 'Please check the underlined blanks above.',
      submissionId: Date.now(),
      fieldErrors,
      values: {
        name: raw.name,
        topic: raw.topic,
        email: raw.email,
        message: raw.message,
      },
    };
  }

  try {
    await connectToDatabase();

    const allowed = await consumeRateLimit();
    if (!allowed) {
      return {
        status: 'error',
        message:
          'Too many notes sent recently. Please wait a few minutes or email me directly.',
        submissionId: Date.now(),
        values: {
          name: parsed.data.name,
          topic: parsed.data.topic,
          email: parsed.data.email,
          message: parsed.data.message,
        },
      };
    }

    await MessageModel.create({
      name: parsed.data.name,
      topic: parsed.data.topic,
      email: parsed.data.email,
      message: parsed.data.message,
    });

    // Fail-safe email notification — message is already saved in MongoDB
    try {
      await sendContactNotification({
        name: parsed.data.name,
        topic: parsed.data.topic,
        email: parsed.data.email,
        message: parsed.data.message,
      });
    } catch (mailErr) {
      console.error('Resend notification error:', mailErr);
    }

    return {
      status: 'success',
      message: "Got it. I'll reply by email.",
      submissionId: Date.now(),
    };
  } catch (err) {
    console.error('Contact form submission failed:', err);
    return {
      status: 'error',
      message:
        'Could not send right now. Your message is still here — please try again or email me directly.',
      submissionId: Date.now(),
      values: {
        name: parsed.data.name,
        topic: parsed.data.topic,
        email: parsed.data.email,
        message: parsed.data.message,
      },
    };
  }
}
