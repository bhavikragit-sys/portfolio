'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { submitContactForm, type ContactActionState } from '@/actions/contact';
import { SITE } from '@/data/site';
import { CONTACT_LIMITS } from '@/lib/validation/contact';
import { MOTION_EASE } from '@/lib/motion/tokens';
import { usePortfolioUi } from './ResumeContext';
import styles from './ContactForm.module.scss';

const INITIAL_STATE: ContactActionState = {
  status: 'idle',
  message: '',
};

const TOPIC_CHIPS = [
  'an internship',
  'a project',
  'an idea',
  'Java/DSA',
  'AI',
] as const;

const TOPIC_PLACEHOLDERS: Record<string, string> = {
  'an internship': 'Role, team, timeline, or link to the JD...',
  'a project': 'Share a quick brief, stack, or deadline...',
  'an idea': 'Tell me what you are sketching or want to validate...',
  'Java/DSA': 'Drop the problem link or topic...',
  AI: 'Share the workflow, model, or prototype you have in mind...',
};

// Envelope particle burst dots (shown ONLY during the success animation)
const ENVELOPE_DOTS = Array.from({ length: 24 }, (_, i) => {
  const angle = (i / 24) * Math.PI * 2;
  const radius = 58 + (i % 3) * 28;
  return {
    id: i,
    tx: Math.cos(angle) * radius,
    ty: Math.sin(angle) * radius * 0.72 - 36,
    red: i % 5 === 0,
    size: i % 4 === 0 ? 5 : 3,
    delay: (i % 6) * 0.03,
  };
});

function EnvelopeSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 88 60"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="4"
        width="84"
        height="52"
        rx="4"
        fill="#ece9e1"
        stroke="#080808"
        strokeWidth="2"
      />
      <path
        d="M4 6L44 34L84 6"
        stroke="#080808"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M4 54L33 28M84 54L55 28"
        stroke="#080808"
        strokeWidth="1.5"
        opacity="0.35"
      />
      <circle cx="44" cy="34" r="4.5" fill="#ff2b24" />
    </svg>
  );
}

function scrollFieldIntoView(el: HTMLElement) {
  window.setTimeout(() => {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, 220);
}

export function ContactForm() {
  const [state, formAction, isPending] = useActionState(
    submitContactForm,
    INITIAL_STATE
  );
  const { markPlaneSent } = usePortfolioUi();
  const prefersReducedMotion = useReducedMotion();

  const [name, setName] = useState('');
  const [topic, setTopic] = useState('');
  const [email, setEmail] = useState('');
  const [details, setDetails] = useState('');
  const [showDetails, setShowDetails] = useState(false);

  const [dismissedId, setDismissedId] = useState<number | null>(null);
  const [flying, setFlying] = useState(false);
  const sentIdRef = useRef<number | null>(null);

  const showSuccess =
    state.status === 'success' && state.submissionId !== dismissedId;

  useEffect(() => {
    if (
      state.status === 'success' &&
      state.submissionId &&
      sentIdRef.current !== state.submissionId
    ) {
      sentIdRef.current = state.submissionId;

      if (prefersReducedMotion) {
        markPlaneSent();
        return;
      }

      const tStart = window.setTimeout(() => setFlying(true), 0);
      const tLand = window.setTimeout(() => {
        setFlying(false);
        markPlaneSent();
      }, 980);
      return () => {
        window.clearTimeout(tStart);
        window.clearTimeout(tLand);
      };
    }
  }, [state.status, state.submissionId, markPlaneSent, prefersReducedMotion]);

  const handleSendAnother = () => {
    setName('');
    setTopic('');
    setEmail('');
    setDetails('');
    setShowDetails(false);
    setDismissedId(state.submissionId ?? null);
  };

  const nameError = state.fieldErrors?.name;
  const topicError = state.fieldErrors?.topic;
  const emailError = state.fieldErrors?.email;
  const detailsError = state.fieldErrors?.message;

  const hasErrors = Boolean(nameError || topicError || emailError || detailsError);

  return (
    <div className={styles.wrap}>
      <h3 className={styles.heading}>{SITE.contact.formHeading}</h3>

      {/* Envelope fold + particle burst — ONLY renders during success animation */}
      <AnimatePresence>
        {flying && !prefersReducedMotion && (
          <div className={styles.burstLayer} aria-hidden="true">
            <motion.div
              className={styles.flyingEnvelope}
              initial={{ scale: 1.05, y: 8, rotate: -4, opacity: 1 }}
              animate={{
                scale: [1.05, 0.92, 0.72, 0.48],
                y: [8, -28, -145, -240],
                x: [0, 12, 42, 92],
                rotate: [-4, 6, -12, -22],
                opacity: [1, 1, 0.95, 0],
              }}
              transition={{ duration: 0.96, ease: [0.22, 1, 0.36, 1] }}
            >
              <EnvelopeSvg />
            </motion.div>

            {ENVELOPE_DOTS.map((dot) => (
              <motion.span
                key={dot.id}
                className={styles.burstDot}
                style={{
                  width: dot.size,
                  height: dot.size,
                  background: dot.red ? '#ff2b24' : '#ece9e1',
                }}
                initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                animate={{
                  x: dot.tx,
                  y: dot.ty,
                  opacity: 0,
                  scale: 0.35,
                }}
                transition={{
                  duration: 0.78,
                  delay: dot.delay,
                  ease: [0.16, 1, 0.3, 1],
                }}
              />
            ))}
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {showSuccess ? (
          <motion.div
            key="sentence-sent"
            className={styles.successCard}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, rotateX: 50, scale: 0.94, transformPerspective: 1000 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, rotateX: 0, scale: 1 }
            }
            exit={{ opacity: 0, y: 8 }}
            transition={MOTION_EASE.springUi}
          >
            <div className={styles.successLeft}>
              <EnvelopeSvg className={styles.successEnvelope} />
              <div className={styles.successCopy}>
                <strong>Got it. I&apos;ll reply by email.</strong>
                <span>Thanks for writing — it&apos;s safely saved.</span>
              </div>
            </div>
            <button
              type="button"
              className={styles.againBtn}
              onClick={handleSendAnother}
            >
              Send another
            </button>
          </motion.div>
        ) : (
          <motion.form
            key="sentence-form"
            className={styles.form}
            action={formAction}
            noValidate
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, rotateX: -55, scale: 0.88, transformPerspective: 1000 }
            }
            transition={{ duration: prefersReducedMotion ? 0.12 : 0.28 }}
          >
            {/* Honeypot */}
            <div className={styles.honeypot} aria-hidden="true">
              <label htmlFor="contact-website">Website</label>
              <input
                id="contact-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
              />
            </div>

            {/* Fill-in-the-sentence */}
            <p className={styles.sentence}>
              <span className={styles.phrase}>Hi Bhavik, I&apos;m </span>
              <span className={styles.blankWrap}>
                <label htmlFor="contact-name" className="sr-only">
                  Your name
                </label>
                <span className={styles.sizer} aria-hidden="true">
                  {name || 'your name'}
                </span>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  required
                  autoComplete="name"
                  maxLength={CONTACT_LIMITS.nameMax}
                  placeholder="your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onFocus={(e) => scrollFieldIntoView(e.currentTarget)}
                  aria-invalid={Boolean(nameError)}
                  aria-describedby={nameError ? 'err-name' : undefined}
                  className={`${styles.blankInput} ${
                    nameError ? styles.blankInvalid : ''
                  }`}
                />
              </span>
              <span className={styles.phrase}> and I&apos;d like to talk about </span>
              <span className={styles.blankWrap}>
                <label htmlFor="contact-topic" className="sr-only">
                  Topic
                </label>
                <span className={styles.sizer} aria-hidden="true">
                  {topic || 'topic'}
                </span>
                <input
                  id="contact-topic"
                  name="topic"
                  type="text"
                  required
                  maxLength={CONTACT_LIMITS.topicMax}
                  placeholder="topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  onFocus={(e) => scrollFieldIntoView(e.currentTarget)}
                  aria-invalid={Boolean(topicError)}
                  aria-describedby={topicError ? 'err-topic' : undefined}
                  className={`${styles.blankInput} ${
                    topicError ? styles.blankInvalid : ''
                  }`}
                />
              </span>
              <span className={styles.punctDesktop}>. </span>
              <span className={styles.phrase}>Reach me at </span>
              <span className={styles.blankWrap}>
                <label htmlFor="contact-email" className="sr-only">
                  Your email
                </label>
                <span className={styles.sizer} aria-hidden="true">
                  {email || 'your email'}
                </span>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  maxLength={CONTACT_LIMITS.emailMax}
                  placeholder="your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onFocus={(e) => scrollFieldIntoView(e.currentTarget)}
                  aria-invalid={Boolean(emailError)}
                  aria-describedby={emailError ? 'err-email' : undefined}
                  className={`${styles.blankInput} ${
                    emailError ? styles.blankInvalid : ''
                  }`}
                />
              </span>
              <span className={styles.punctDesktop}>.</span>
            </p>

            {/* Word-based inline validation errors */}
            {hasErrors && (
              <div className={styles.errorList} role="alert" aria-live="polite">
                {nameError && <span id="err-name">Name: {nameError}</span>}
                {topicError && <span id="err-topic">Topic: {topicError}</span>}
                {emailError && <span id="err-email">Email: {emailError}</span>}
                {detailsError && (
                  <span id="err-details">Details: {detailsError}</span>
                )}
              </div>
            )}

            {/* Quick topic chips */}
            <div className={styles.chipRow} role="group" aria-label="Quick topic choices">
              {TOPIC_CHIPS.map((chip) => {
                const active = topic.trim().toLowerCase() === chip.toLowerCase();
                return (
                  <button
                    key={chip}
                    type="button"
                    aria-pressed={active}
                    className={`${styles.chip} ${active ? styles.chipActive : ''}`}
                    onClick={() => {
                      setTopic(chip);
                    }}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>

            {/* Optional details toggle & textarea */}
            <div className={styles.detailsSection}>
              <button
                type="button"
                className={styles.detailsToggle}
                aria-expanded={showDetails}
                aria-controls="contact-details-wrap"
                onClick={() => setShowDetails((prev) => !prev)}
              >
                {showDetails ? '− Hide details' : '+ Add more details'}
              </button>

              <AnimatePresence initial={false}>
                {showDetails && (
                  <motion.div
                    id="contact-details-wrap"
                    className={styles.detailsWrap}
                    initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                    transition={{ duration: prefersReducedMotion ? 0.08 : 0.22 }}
                  >
                    <label htmlFor="contact-message" className="sr-only">
                      More details (optional)
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      maxLength={CONTACT_LIMITS.messageMax}
                      placeholder={
                        TOPIC_PLACEHOLDERS[topic.trim()] ??
                        "Anything else you'd like to share (optional)..."
                      }
                      value={details}
                      onChange={(e) => setDetails(e.target.value)}
                      onFocus={(e) => scrollFieldIntoView(e.currentTarget)}
                      aria-invalid={Boolean(detailsError)}
                      className={styles.detailsInput}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
              {!showDetails && (
                <input type="hidden" name="message" value={details} />
              )}
            </div>

            {/* Submit & privacy note */}
            <div className={styles.actions}>
              <motion.button
                type="submit"
                className={styles.submit}
                disabled={isPending}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                transition={MOTION_EASE.springUi}
              >
                {isPending ? 'Sending...' : 'Send it'}
              </motion.button>
              <span className={styles.privacy}>{SITE.contact.privacyNote}</span>
            </div>

            {/* Server/network failure feedback with direct email backup */}
            {state.status === 'error' && state.message && !hasErrors && (
              <div
                role="status"
                aria-live="polite"
                className={styles.feedbackErr}
              >
                <span>{state.message} </span>
                <a
                  href={`mailto:${SITE.email}?subject=${encodeURIComponent(
                    topic ? `${topic} — from ${name || 'portfolio'}` : SITE.emailSubject
                  )}`}
                  className={styles.backupLink}
                >
                  {SITE.email}
                </a>
              </div>
            )}
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}