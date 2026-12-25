import { useEffect, useRef, useState } from 'react';
import emailjs from '@emailjs/browser';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Send,
} from 'lucide-react';
import Reveal from './Reveal';
import { EMAIL } from '../data/constants';

if (typeof window !== 'undefined') {
  emailjs.init('l-V9MM0TrkHxURYX6');
}

const INITIAL_FORM = { name: '', email: '', message: '' };
const FIELD_NAMES = ['name', 'email', 'message'];

const SOCIALS = [
  { label: 'GitHub', href: 'https://github.com/Parmarprashant' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/prashant-parmar-0700373a1/' },
  { label: 'X', href: 'https://x.com/prashantparmxr' },
  { label: 'LeetCode', href: 'https://leetcode.com/u/parmarprashant/' },
  { label: 'YouTube', href: 'https://www.youtube.com/@prashantparmar9919' },
];

function validateField(name, value) {
  const trimmed = value.trim();

  if (name === 'name') {
    if (!trimmed) return 'Please enter your name.';
    if (trimmed.length < 2) return 'Name must be at least 2 characters.';
    return '';
  }

  if (name === 'email') {
    if (!trimmed) return 'Please enter your email address.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return 'Please enter a valid email address.';
    }
    return '';
  }

  if (name === 'message') {
    if (!trimmed) return 'Please enter a message.';
    if (trimmed.length < 10) return 'Message must be at least 10 characters.';
    return '';
  }

  return '';
}

const INPUT_BASE =
  'mt-2 w-full rounded-[12px] border bg-paper px-4 py-3 text-base text-ink placeholder:text-ink-soft transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ink/15';
const LABEL_BASE = 'block text-sm font-medium text-ink';

export default function Contact() {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const fieldRefs = useRef({});
  const copyTimerRef = useRef(null);

  useEffect(
    () => () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    },
    []
  );

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));

    if (errors[name] && !validateField(name, value)) {
      setErrors((previous) => {
        const next = { ...previous };
        delete next[name];
        return next;
      });
    }

    if (status.type === 'error') {
      setStatus({ type: '', message: '' });
    }
  };

  const handleBlur = (event) => {
    const { name, value } = event.target;
    if (!value.trim() && !errors[name]) return;

    const message = validateField(name, value);
    setErrors((previous) => {
      const next = { ...previous };
      if (message) next[name] = message;
      else delete next[name];
      return next;
    });
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    const nextErrors = {};
    FIELD_NAMES.forEach((field) => {
      const message = validateField(field, formData[field]);
      if (message) nextErrors[field] = message;
    });

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setStatus({
        type: 'error',
        message: 'Please fix the highlighted fields and try again.',
      });
      const firstInvalid = FIELD_NAMES.find((field) => nextErrors[field]);
      fieldRefs.current[firstInvalid]?.focus();
      return;
    }

    setErrors({});
    setStatus({ type: '', message: '' });
    setIsSubmitting(true);

    try {
      const response = await emailjs.send('service_k2twq3k', 'template_ktnrbo4', {
        to_email: EMAIL,
        from_name: formData.name.trim(),
        from_email: formData.email.trim(),
        message: formData.message.trim(),
      });

      if (response?.status === 200) {
        setStatus({
          type: 'success',
          message: "Message sent! I'll get back to you within 24 hours.",
        });
        setFormData(INITIAL_FORM);
        setErrors({});
      } else {
        setStatus({
          type: 'error',
          message: `Message could not be sent. Please email me directly at ${EMAIL}.`,
        });
      }
    } catch (error) {
      console.error('EmailJS Error:', error);
      setStatus({
        type: 'error',
        message: `Something went wrong. Please try again or email me directly at ${EMAIL}.`,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="contact" className="border-t border-line py-12 sm:py-14 lg:py-16">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
          <Reveal className="lg:col-span-5">
            <p className="eyebrow">Contact</p>
            <h2 className="mt-5 font-display text-5xl leading-[0.98] sm:text-6xl lg:text-7xl">
              Got something in mind?{' '}
              <span className="italic text-accent-text">Tell me.</span>
            </h2>

            <div className="mt-8">
              <p className="text-sm text-ink-soft">Email me at</p>
              <div className="mt-1 flex flex-wrap items-center gap-3">
                <a
                  href={`mailto:${EMAIL}`}
                  className="inline-flex min-h-11 items-center break-all font-display text-2xl leading-tight underline decoration-line-strong decoration-1 underline-offset-[6px] transition-colors duration-200 hover:text-accent-text sm:text-[1.7rem]"
                >
                  {EMAIL}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  aria-label={copied ? 'Email copied to clipboard' : 'Copy email address'}
                  title="Copy email"
                  className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line text-ink transition-colors duration-200 hover:bg-paper-2"
                >
                  {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                </button>
                <span role="status" aria-live="polite" className="sr-only">
                  {copied ? 'Email address copied to clipboard' : ''}
                </span>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-1 border-t border-line pt-5 text-[15px] font-medium">
              {SOCIALS.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 min-w-11 items-center gap-1 text-ink-soft transition-colors duration-200 hover:text-ink"
                >
                  {social.label}
                  <ArrowUpRight size={14} aria-hidden="true" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              ))}
            </div>

            <p className="mt-5 text-sm text-ink-soft">
              Based in Gandhinagar, Gujarat, India · Replies within 24 hours
            </p>
          </Reveal>

          <Reveal delay={0.08} className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-[24px] border border-line bg-paper-2 p-6 sm:p-8 lg:p-10"
            >
              <div className="space-y-5">
                {status.message ? (
                  <div
                    role={status.type === 'error' ? 'alert' : 'status'}
                    aria-live="polite"
                    className={`flex items-start gap-3 rounded-[12px] border px-4 py-3 text-sm font-medium ${
                      status.type === 'success'
                        ? 'border-success/40 bg-success/10 text-success'
                        : 'border-danger/40 bg-danger/10 text-danger'
                    }`}
                  >
                    {status.type === 'success' ? (
                      <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                    )}
                    <p>{status.message}</p>
                  </div>
                ) : null}

                <div>
                  <label htmlFor="contact-name" className={LABEL_BASE}>
                    Your name
                  </label>
                  <input
                    ref={(node) => {
                      fieldRefs.current.name = node;
                    }}
                    id="contact-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="Jane Doe"
                    aria-invalid={errors.name ? 'true' : undefined}
                    aria-describedby={errors.name ? 'contact-name-error' : undefined}
                    className={`${INPUT_BASE} ${
                      errors.name ? 'border-danger' : 'border-line focus:border-ink'
                    }`}
                  />
                  {errors.name ? (
                    <p
                      id="contact-name-error"
                      className="mt-2 flex items-center gap-1.5 text-[13px] font-medium text-danger"
                    >
                      <AlertCircle size={14} className="shrink-0" aria-hidden="true" />
                      {errors.name}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="contact-email" className={LABEL_BASE}>
                    Email address
                  </label>
                  <input
                    ref={(node) => {
                      fieldRefs.current.email = node;
                    }}
                    id="contact-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="jane@example.com"
                    aria-invalid={errors.email ? 'true' : undefined}
                    aria-describedby={errors.email ? 'contact-email-error' : undefined}
                    className={`${INPUT_BASE} ${
                      errors.email ? 'border-danger' : 'border-line focus:border-ink'
                    }`}
                  />
                  {errors.email ? (
                    <p
                      id="contact-email-error"
                      className="mt-2 flex items-center gap-1.5 text-[13px] font-medium text-danger"
                    >
                      <AlertCircle size={14} className="shrink-0" aria-hidden="true" />
                      {errors.email}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="contact-message" className={LABEL_BASE}>
                    Message
                  </label>
                  <textarea
                    ref={(node) => {
                      fieldRefs.current.message = node;
                    }}
                    id="contact-message"
                    name="message"
                    rows={5}
                    required
                    value={formData.message}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="Tell me about your project, idea or opportunity…"
                    aria-invalid={errors.message ? 'true' : undefined}
                    aria-describedby={
                      errors.message
                        ? 'contact-message-error contact-message-hint'
                        : 'contact-message-hint'
                    }
                    className={`${INPUT_BASE} resize-y ${
                      errors.message ? 'border-danger' : 'border-line focus:border-ink'
                    }`}
                  />
                  {errors.message ? (
                    <p
                      id="contact-message-error"
                      className="mt-2 flex items-center gap-1.5 text-[13px] font-medium text-danger"
                    >
                      <AlertCircle size={14} className="shrink-0" aria-hidden="true" />
                      {errors.message}
                    </p>
                  ) : null}
                  <p id="contact-message-hint" className="mt-2 text-[13px] text-ink-soft">
                    A couple of sentences is plenty — minimum 10 characters.
                  </p>
                </div>
              </div>

              <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn btn-accent min-h-[52px] w-full px-7 sm:w-auto"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={17} className="animate-spin" aria-hidden="true" />
                      Sending…
                    </>
                  ) : (
                    <>
                      Send message
                      <Send size={16} aria-hidden="true" />
                    </>
                  )}
                </button>
                <p className="text-center text-sm text-ink-soft sm:text-right">
                  Goes straight to my inbox via EmailJS.
                </p>
              </div>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
