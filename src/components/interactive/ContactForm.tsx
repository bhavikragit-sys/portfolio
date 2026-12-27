'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { submitContactForm, type ContactActionState } from '@/actions/contact';
import { SITE } from '@/data/site';
import { CONTACT_LIMITS } from '@/lib/validation/contact';
import { usePortfolioUi } from './ResumeContext';
import { useContactSend } from './ContactSendContext';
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

function CornerHandles() {
  return (
    <>
      <span className={`${styles.handle} ${styles.hTL}`} aria-hidden="true" />
      <span className={`${styles.handle} ${styles.hTR}`} aria-hidden="true" />
      <span className={`${styles.handle} ${styles.hBL}`} aria-hidden="true" />
      <span className={`${styles.handle} ${styles.hBR}`} aria-hidden="true" />
    </>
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
  const {
    submitBtnRef,
    phase,
    startPending,
    triggerSuccess,
    triggerFailure,
    resetSendState,
  } = useContactSend();
  const prefersReducedMotion = useReducedMotion();

  const [name, setName] = useState('');
  const [topic, setTopic] = useState('');
  const [email, setEmail] = useState('');
  const [details, setDetails] = useState('');
  const [showDetails, setShowDetails] = useState(false);

  const [dismissedId, setDismissedId] = useState<number | null>(null);
  const sentIdRef = useRef<number | null>(null);
  const failedStateRef = useRef<ContactActionState | null>(null);
  const wasPendingRef = useRef(false);

  const isAnimating = phase === 'flying';
  const showSuccess =
    state.status === 'success' &&
    state.submissionId !== dismissedId &&
    phase === 'delivered';

  // Launch looping paper plane while real send request is pending
  useEffect(() => {
    if (isPending && !wasPendingRef.current) {
      wasPendingRef.current = true;
      startPending();
    } else if (!isPending && wasPendingRef.current) {
      wasPendingRef.current = false;
    }
  }, [isPending, startPending]);

  useEffect(() => {
    if (
      state.status === 'success' &&
      state.submissionId &&
      sentIdRef.current !== state.submissionId
    ) {
      sentIdRef.current = state.submissionId;
      triggerSuccess(() => {
        markPlaneSent();
      });
    } else if (
      state.status === 'error' &&
      failedStateRef.current !== state
    ) {
      failedStateRef.current = state;
      triggerFailure();
    }
  }, [state, triggerSuccess, triggerFailure, markPlaneSent]);

  const handleSendAnother = () => {
    setName('');
    setTopic('');
    setEmail('');
    setDetails('');
    setShowDetails(false);
    setDismissedId(state.submissionId ?? null);
    resetSendState();
  };

  const nameError = state.fieldErrors?.name;
  const topicError = state.fieldErrors?.topic;
  const emailError = state.fieldErrors?.email;
  const detailsError = state.fieldErrors?.message;
  const hasErrors = Boolean(nameError || topicError || emailError || detailsError);

  return (
    <div className={styles.wrap}>
      <div className={styles.module}>
        <CornerHandles />
        <span className={styles.tab}>PING.MSG</span>

        <AnimatePresence mode="wait">
          {showSuccess ? (
            <motion.div
              key="ping-sent"
              className={styles.successState}
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
              role="status"
              aria-live="polite"
            >
              <div className={styles.statusRow}>
                <span className={styles.statusOk}>SENT · 200 OK</span>
                <span className={styles.statusSub}>Message saved safely.</span>
              </div>
              <p className={styles.successMsg}>
                Got it. I&apos;ll reply by email.
              </p>
              <div className={styles.bottomBar}>
                <button
                  type="button"
                  className={styles.againBtn}
                  onClick={handleSendAnother}
                >
                  SEND ANOTHER
                </button>
                <span className={styles.privacy}>{SITE.contact.privacyNote}</span>
              </div>
            </motion.div>
          ) : (
            <motion.form
              key="ping-form"
              className={`${styles.form} ${
                isPending || isAnimating ? styles.formSending : ''
              }`}
              action={formAction}
              onSubmit={(e) => {
                if (isPending || isAnimating) {
                  e.preventDefault();
                }
              }}
              noValidate
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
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

              {/* Fluid inline-wrap Mad-Libs sentence */}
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
                <span className={styles.punct}>. </span>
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
                <span className={styles.punct}>.</span>
              </p>

              {/* Inline validation errors */}
              {hasErrors && (
                <div className={styles.errorList} role="alert" aria-live="polite">
                  {nameError && <span id="err-name">NAME: {nameError}</span>}
                  {topicError && <span id="err-topic">TOPIC: {topicError}</span>}
                  {emailError && <span id="err-email">EMAIL: {emailError}</span>}
                  {detailsError && (
                    <span id="err-details">DETAILS: {detailsError}</span>
                  )}
                </div>
              )}

              {/* Sharp 0px-corner topic chips */}
              <div
                className={styles.chipRow}
                role="group"
                aria-label="Quick topic choices"
              >
                {TOPIC_CHIPS.map((chip) => {
                  const active = topic.trim().toLowerCase() === chip.toLowerCase();
                  return (
                    <button
                      key={chip}
                      type="button"
                      aria-pressed={active}
                      className={`${styles.chip} ${active ? styles.chipActive : ''}`}
                      onClick={() => setTopic(chip)}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>

              {/* Optional details drawer */}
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
                      transition={{ duration: prefersReducedMotion ? 0.08 : 0.2 }}
                    >
                      <label htmlFor="contact-message" className="sr-only">
                        More details (optional)
                      </label>
                      <textarea
                        id="contact-message"
                        name="message"
                        rows={3}
                        maxLength={CONTACT_LIMITS.messageMax}
                        placeholder={
                          TOPIC_PLACEHOLDERS[topic.trim()] ??
                          "Anything else you'd like to share (optional)..."
                        }
                        value={details}
                        onChange={(e) => {
                          setDetails(e.target.value);
                          const el = e.currentTarget;
                          el.style.height = 'auto';
                          el.style.height = `${Math.min(260, Math.max(92, el.scrollHeight))}px`;
                        }}
                        onKeyDown={(e) => {
                          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                            e.preventDefault();
                            e.currentTarget.form?.requestSubmit();
                          }
                        }}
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

              {/* Server/network failure feedback */}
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

              {/* Bottom action bar aligned cleanly inside module */}
              <div className={styles.bottomBar}>
                <button
                  ref={submitBtnRef}
                  type="submit"
                  className={styles.submit}
                  disabled={isPending || isAnimating}
                >
                  {isPending || isAnimating ? 'SENDING…' : 'SEND IT'}
                </button>
                <span className={styles.privacy}>{SITE.contact.privacyNote}</span>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
