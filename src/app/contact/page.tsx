"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ProductImage } from "@/components/product-image";
import { images } from "@/lib/images";
import { cn } from "@/lib/utils";
import { useStoreSettings } from "@/hooks/use-store-settings";
import {
  Mail,
  MapPin,
  Phone,
  Clock,
  Instagram,
  ArrowUpRight,
  Send,
  Check,
  Loader2,
  Package,
  Ruler,
  RefreshCw,
  Sparkles,
  MessageCircle,
} from "lucide-react";

// Contact details come from Admin → Settings.
function useContact() {
  const s = useStoreSettings();
  return {
    email: s.contactEmail,
    phone: s.phone,
    whatsapp: s.whatsapp,
    instagram: s.instagram,
    address: s.address,
    // One line per row, e.g. "Mon–Fri 10am – 7pm"
    hours: s.hours.split("\n").map((l) => l.trim()).filter(Boolean),
    replyTime: s.replyTime,
  };
}

const TOPICS = [
  { value: "order", label: "My order", icon: Package },
  { value: "sizing", label: "Sizing & fit", icon: Ruler },
  { value: "returns", label: "Returns", icon: RefreshCw },
  { value: "styling", label: "Styling advice", icon: Sparkles },
  { value: "other", label: "Something else", icon: MessageCircle },
] as const;

type Topic = (typeof TOPICS)[number]["value"];

const QUICK_ANSWERS = [
  {
    q: "Where is my order?",
    a: "You'll receive a tracking link by email as soon as your order ships. Orders usually leave our atelier within 1–2 working days.",
  },
  {
    q: "How do I find my size?",
    a: "Every product page has a size guide with garment measurements. Between sizes? Choose the larger for a relaxed drape, or message us and we'll advise.",
  },
  {
    q: "What is your return policy?",
    a: "You have 30 days to return unworn pieces with their tags attached. Returns are free — just start one from your account or reply to your order email.",
  },
];

export default function ContactPage() {
  const CONTACT = useContact();
  return (
    <div className="pb-20">
      {/* Hero */}
      <section className="relative overflow-hidden bg-secondary/40">
        <div aria-hidden className="pointer-events-none absolute -left-24 top-0 h-80 w-80 rounded-full bg-primary/15 blur-[100px]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:px-8 lg:py-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="text-xs font-medium uppercase tracking-[0.3em] text-muted-foreground">We&apos;d love to hear from you</p>
            <h1 className="mt-4 font-serif text-5xl leading-[1.05] sm:text-6xl">
              Let&apos;s talk,
              <br />
              <span className="italic text-primary">beautifully.</span>
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground">
              Questions about sizing, an order, or a piece you love? Our team replies {CONTACT.replyTime}.
            </p>

            {/* Quick ways to reach us */}
            <div className="mt-8 grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
              <QuickContact icon={Mail} label="Email us" value={CONTACT.email} href={`mailto:${CONTACT.email}`} />
              <QuickContact icon={Phone} label="Call us" value={CONTACT.phone} href={`tel:${CONTACT.phone.replace(/\s/g, "")}`} />
              {CONTACT.whatsapp && (
                <QuickContact
                  icon={MessageCircle}
                  label="WhatsApp"
                  value={CONTACT.whatsapp}
                  href={`https://wa.me/${CONTACT.whatsapp.replace(/[^0-9]/g, "")}`}
                  external
                />
              )}
              <QuickContact
                icon={Instagram}
                label="Message us"
                value={`@${CONTACT.instagram}`}
                href={`https://instagram.com/${CONTACT.instagram}`}
                external
              />
            </div>
          </motion.div>

          <motion.div
            className="relative mx-auto hidden w-full max-w-sm lg:block"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          >
            <div aria-hidden className="absolute inset-0 translate-x-4 translate-y-4 rounded-t-[999px] rounded-b-[2.5rem] border border-primary/30" />
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px] rounded-b-[2.5rem] bg-muted shadow-[0_40px_80px_-40px_rgba(107,27,60,0.55)]">
              <ProductImage src={images.lifestyle[1] ?? images.lifestyle[0]} alt="Inside the YOUR CLOSET atelier" fill priority sizes="400px" className="object-cover" />
            </div>
            <div className="absolute -left-8 bottom-10 flex items-center gap-3 rounded-2xl border border-white/40 bg-background/80 px-4 py-3 shadow-xl backdrop-blur-xl">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
              </span>
              <div>
                <p className="text-sm font-medium">Our team is here</p>
                <p className="text-xs text-muted-foreground">Replies {CONTACT.replyTime}</p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Form + details */}
      <section className="mx-auto -mt-px grid max-w-7xl gap-8 px-4 pt-14 sm:px-6 lg:grid-cols-[1.4fr_1fr] lg:px-8">
        <React.Suspense fallback={<div className="h-[600px] animate-pulse rounded-[2rem] bg-secondary/40" />}>
          <ContactForm />
        </React.Suspense>

        <div className="space-y-6">
          <div className="rounded-[2rem] bg-card p-7 ring-1 ring-border/60">
            <h2 className="font-serif text-2xl">Visit the atelier</h2>
            <div className="mt-5 space-y-5 text-sm">
              <div className="flex gap-4">
                <IconTile icon={MapPin} />
                <div>
                  <p className="font-medium">Flagship store</p>
                  <p className="mt-0.5 text-muted-foreground">{CONTACT.address}</p>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(CONTACT.address)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Get directions <ArrowUpRight className="h-3 w-3" />
                  </a>
                </div>
              </div>
              <div className="flex gap-4">
                <IconTile icon={Clock} />
                <div className="flex-1">
                  <p className="font-medium">Opening hours</p>
                  <ul className="mt-1.5 space-y-1 text-muted-foreground">
                    {CONTACT.hours.map((line) => (
                      <li key={line} className={cn(/closed/i.test(line) && "text-muted-foreground/70")}>
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] bg-card p-7 ring-1 ring-border/60">
            <h2 className="font-serif text-2xl">Quick answers</h2>
            <Accordion type="single" collapsible className="mt-2">
              {QUICK_ANSWERS.map((item) => (
                <AccordionItem key={item.q} value={item.q} className="border-border/60">
                  <AccordionTrigger className="text-left text-sm font-medium hover:text-primary hover:no-underline">
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-sm leading-relaxed text-muted-foreground">{item.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
            <Link href="/faq" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              See all FAQs <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function ContactForm() {
  const CONTACT = useContact();
  // "Get help" on an order links here with ?order=<number>
  const orderParam = useSearchParams().get("order") ?? "";
  const [topic, setTopic] = React.useState<Topic>("order");
  const [pending, setPending] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [sentTo, setSentTo] = React.useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data: Record<string, FormDataEntryValue> = { ...Object.fromEntries(new FormData(form).entries()), topic };
    setPending(true);
    setErrors({});
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors(json.fieldErrors ?? { form: json.error ?? "Something went wrong. Please try again." });
        return;
      }
      setSentTo(String(data.email));
      form.reset();
    } catch {
      setErrors({ form: "We couldn't reach the server. Check your connection and try again." });
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-[2rem] bg-card p-6 shadow-[0_30px_60px_-40px_rgba(107,27,60,0.4)] ring-1 ring-border/60 sm:p-9">
      <AnimatePresence mode="wait" initial={false}>
        {sentTo ? (
          <motion.div
            key="sent"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="flex min-h-[520px] flex-col items-center justify-center text-center"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.1 }}
              className="flex h-20 w-20 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_16px_30px_-12px_rgba(107,27,60,0.6)]"
            >
              <Check className="h-9 w-9" strokeWidth={2.5} />
            </motion.div>
            <h2 className="mt-6 font-serif text-3xl">Message sent</h2>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">
              Thank you for writing to us. We&apos;ll reply to <span className="font-medium text-foreground">{sentTo}</span>{" "}
              {CONTACT.replyTime}.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button variant="outline" className="rounded-full px-6" onClick={() => setSentTo(null)}>
                Send another
              </Button>
              <Button asChild className="rounded-full px-6">
                <Link href="/shop">Continue shopping</Link>
              </Button>
            </div>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            onSubmit={onSubmit}
            noValidate
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            <div>
              <h2 className="font-serif text-3xl">Send us a message</h2>
              <p className="mt-1 text-sm text-muted-foreground">Fields marked * are required.</p>
            </div>

            <fieldset>
              <legend className="mb-3 text-sm font-medium">What can we help with?</legend>
              <div className="flex flex-wrap gap-2">
                {TOPICS.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setTopic(t.value)}
                    aria-pressed={topic === t.value}
                    className={cn(
                      "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm transition-all",
                      topic === t.value
                        ? "border-primary bg-primary text-primary-foreground shadow-[0_8px_20px_-10px_rgba(107,27,60,0.6)]"
                        : "border-border bg-background hover:border-primary/40 hover:text-primary"
                    )}
                  >
                    <t.icon className="h-4 w-4" />
                    {t.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Full name *" name="name" autoComplete="name" error={errors.name} />
              <Field label="Email *" name="email" type="email" autoComplete="email" error={errors.email} />
              <Field label="Phone" name="phone" type="tel" autoComplete="tel" placeholder="Optional" error={errors.phone} />
              <AnimatePresence initial={false}>
                {(topic === "order" || topic === "returns") && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25 }}
                  >
                    <Field label="Order number" name="orderRef" placeholder="e.g. YC-XXXX-123" defaultValue={orderParam} error={errors.orderRef} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Field label="Message *" name="message" textarea placeholder="Tell us how we can help…" error={errors.message} />

            {/* Honeypot for bots */}
            <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

            {errors.form && (
              <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {errors.form}
              </p>
            )}

            <div className="flex flex-col-reverse items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">We&apos;ll only use your details to reply to you.</p>
              <Button type="submit" size="lg" disabled={pending} className="group h-12 w-full rounded-full px-8 sm:w-auto">
                {pending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Sending…
                  </>
                ) : (
                  <>
                    Send message
                    <Send className="ml-2 h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </>
                )}
              </Button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}

function Field({
  label,
  name,
  error,
  textarea,
  ...props
}: {
  label: string;
  name: string;
  error?: string;
  textarea?: boolean;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = `contact-${name}`;
  const base = cn(
    "w-full rounded-xl border bg-background px-4 text-sm outline-none transition-all placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/10",
    error ? "border-destructive" : "border-border"
  );
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {textarea ? (
        <textarea
          id={id}
          name={name}
          rows={6}
          placeholder={props.placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(base, "resize-y py-3")}
        />
      ) : (
        <input
          id={id}
          name={name}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(base, "h-12")}
          {...props}
        />
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function QuickContact({
  icon: Icon,
  label,
  value,
  href,
  external,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  href: string;
  external?: boolean;
}) {
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer" : undefined}
      className="group flex flex-col gap-3 rounded-2xl bg-background/80 p-4 ring-1 ring-border/60 backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_-24px_rgba(107,27,60,0.5)] hover:ring-primary/30"
    >
      <div className="flex items-center justify-between">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
          <Icon className="h-4 w-4" />
        </span>
        <ArrowUpRight className="h-4 w-4 text-muted-foreground transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium">{label}</p>
        <p className="truncate text-xs text-muted-foreground">{value}</p>
      </div>
    </a>
  );
}

function IconTile({ icon: Icon }: { icon: React.ElementType }) {
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
      <Icon className="h-4 w-4" />
    </span>
  );
}
