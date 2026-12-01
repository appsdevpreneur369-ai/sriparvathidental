import Image from 'next/image';
import Link from 'next/link';
import { BookButton } from '@/components/booking/BookButton';
import { ArticleCard, DoctorCard, TreatmentCard } from '@/components/cards';
import { EnquiryForm } from '@/components/contact/EnquiryForm';
import { MapFacade } from '@/components/contact/MapFacade';
import { PhotoMosaic } from '@/components/gallery/PhotoMosaic';
import { ClinicTour } from '@/components/home/ClinicTour';
import { HeroShowcase } from '@/components/home/HeroShowcase';
import { NextSlotChip } from '@/components/home/NextSlotChip';
import { SymptomFinder } from '@/components/home/SymptomFinder';
import { TreatmentMarquee } from '@/components/home/TreatmentMarquee';
import { HeroHoursChip } from '@/components/sections/HeroHoursChip';
import { CountUp } from '@/components/ui/CountUp';
import { Icon, WhatsAppIcon } from '@/components/ui/Icon';
import { OpenStatus } from '@/components/ui/OpenStatus';
import { Accordion, DraftBadge, SectionHead } from '@/components/ui/primitives';
import { articles, categories, getImage, headDoctor, siteClinic, siteFaqs, siteHome, sitePages, sitePlan, siteTour, whatsappEnabled } from '@/lib/content';
import { dayRangeShort, formatSessions, groupDays } from '@/lib/hours';
import { channels, directionsHref, generalWhatsappHref, mapEmbedSrc } from '@/lib/links';
import { hasFeature, patientBenefits } from '@/lib/plan';
import { pageMetadata } from '@/lib/seo';
import { fill, fullAddress, VARS } from '@/lib/vars';
import { galleryPhotos, photo, symptoms, tourStops } from '@/lib/viewModels';

export const metadata = pageMetadata({ path: '/', title: sitePages.home.title, description: sitePages.home.description, absoluteTitle: true });

const MOSAIC = ['clinic-chair-wide', 'clinic-seating', 'clinic-art', 'clinic-chair-side', 'clinic-lounge', 'clinic-second-room'];

function Stars({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <span className="flex gap-0.5 text-cta" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 20 20" className={`${className} fill-current`}>
          <path d="M10 1.5l2.6 5.6 6.1.7-4.5 4.2 1.2 6L10 15l-5.4 3 1.2-6L1.3 7.8l6.1-.7z" />
        </svg>
      ))}
    </span>
  );
}

export default function HomePage() {
  const h = siteHome;
  const slides = h.hero.slides.map((s) => ({ ...photo(s.image), label: s.label }));
  const about = getImage(h.about.image);
  const hygiene = getImage(h.hygiene.image);
  const homeFaqs = siteFaqs.items.filter((f) => f.home);
  const [hoursChip, doctorChip, bookChip] = h.hero.chips;
  const google = siteClinic.google;
  const [featured, ...restCats] = categories;
  const [leadArticle, ...moreArticles] = articles;

  const quick = [
    { icon: 'calendar-check', label: 'Book a visit', sub: bookChip.sub ?? bookChip.text, book: true as const },
    channels.call && { icon: 'phone', label: 'Call the clinic', sub: channels.call.display, href: channels.call.href },
    { icon: 'navigation', label: 'Get directions', sub: 'Pathur Road Cross', href: directionsHref, external: true },
    { icon: 'message-circle', label: 'Ask a question', sub: 'Send us a message', href: '#ask' },
  ].filter(Boolean) as { icon: string; label: string; sub: string; href?: string; external?: boolean; book?: true }[];

  return (
    <>
      {/* ---------- Hero: our own rooms, live availability ---------- */}
      <section className="on-dark relative isolate overflow-hidden bg-navy text-onDark xl:-mt-[88px] xl:pt-[88px]">
        <div aria-hidden="true" className="bg-waves pointer-events-none absolute inset-0 -z-10" />
        <div aria-hidden="true" className="pointer-events-none absolute -left-32 top-1/4 -z-10 hidden h-[30rem] w-[30rem] animate-aurora rounded-full bg-primary/30 blur-3xl lg:block" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 -z-10 hidden h-[26rem] w-[26rem] animate-aurora rounded-full bg-mint/15 blur-3xl [animation-delay:-7s] lg:block" />
        <div className="container-site grid gap-y-8 pb-32 pt-6 sm:pt-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-x-16 lg:gap-y-4 lg:pb-36 lg:pt-16">
          {/* Phones: photo, then words, then live chips. Desktop: words beside the photo and chips. */}
          <div className="order-2 lg:order-none lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-center">
            <p className="eyebrow eyebrow-dark animate-fade-up">
              {h.hero.badge} <DraftBadge status={h.status} onDark />
            </p>
            <h1 className="mt-6 !text-onDark">
              <span className="block">{h.hero.titleLine1}</span>
              <span className="italic-accent gradient-accent block pb-1">{h.hero.titleLine2}</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-onDarkMuted">{h.hero.lead}</p>
            <div className="mt-8 flex animate-fade-up flex-wrap gap-3 [animation-delay:240ms]">
              <BookButton className="btn-cta !min-h-[54px] !px-7 !text-base">
                <Icon name="calendar-check" /> {h.hero.primaryCta}
              </BookButton>
              {channels.call ? (
                <a href={channels.call.href} className="btn-dark-ghost !min-h-[54px]">
                  <Icon name="phone" className="h-4 w-4" /> Call {channels.call.display}
                </a>
              ) : (
                <Link href={h.hero.secondaryCta.href} className="btn-dark-ghost !min-h-[54px]">
                  {h.hero.secondaryCta.label} <Icon name="arrow-right" className="h-4 w-4" />
                </Link>
              )}
            </div>
            <ul className="mt-8 flex animate-fade-up flex-wrap gap-2.5 [animation-delay:320ms]">
              {h.hero.checks.map((c) => (
                <li key={c} className="glass-dark inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-onDark">
                  <Icon name="badge-check" className="h-4 w-4 text-cta" /> {c}
                </li>
              ))}
            </ul>
            <div className="mt-7 flex animate-fade-up items-center gap-4 [animation-delay:400ms]">
              <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-cta font-heading text-lg font-semibold text-ctaInk">
                {headDoctor.initials}
              </span>
              <p className="leading-tight">
                <span className="block font-heading text-lg font-semibold text-onDark">{doctorChip.text}</span>
                <span className="text-sm text-onDarkMuted">{doctorChip.sub}</span>
              </p>
            </div>
          </div>

          <div className="relative order-1 mx-auto w-full max-w-[460px] animate-zoom-in lg:order-none lg:col-start-2 lg:row-start-1 lg:mr-0">
            <div className="relative">
              <div aria-hidden="true" className="absolute -right-3 -top-3 h-full w-full rounded-blob border-2 border-cta/60" />
              <div className="tilt relative aspect-[16/11] overflow-hidden rounded-blob bg-navySoft shadow-2xl sm:aspect-[4/3] lg:aspect-[7/8]" data-tilt="5">
                <HeroShowcase slides={slides} />
                <p className="pointer-events-none absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-navy/70 px-3 py-1.5 text-xs font-bold text-onDark backdrop-blur">
                  <Icon name="camera" className="h-3.5 w-3.5 text-cta" /> Our clinic
                </p>
              </div>
            </div>
            {google && (
              <a href={google.url} target="_blank" rel="noopener noreferrer" className="absolute -left-1 top-3 flex animate-drift items-center gap-3 rounded-2xl bg-surface px-3 py-2 text-text shadow-lift sm:-left-10 lg:top-14 lg:px-4 lg:py-3">
                <span className="font-heading text-3xl font-semibold text-navy">{VARS.googleRating}</span>
                <span className="leading-tight">
                  <Stars />
                  <span className="block text-xs font-semibold text-textSecondary">
                    {google.reviewCount} Google reviews<span className="sr-only">, rated {VARS.googleRating} out of 5, checked {VARS.googleChecked}</span>
                  </span>
                </span>
              </a>
            )}
          </div>

          <div className="relative z-10 order-3 mx-auto flex w-full max-w-[460px] flex-col gap-3 sm:flex-row lg:order-none lg:col-start-2 lg:row-start-2 lg:mr-0">
            <p className="flex min-h-[64px] flex-1 items-center gap-3 rounded-2xl bg-surface px-3.5 py-2 text-text shadow-lift">
              <span className="icon-tile !h-10 !w-10 !rounded-xl">
                <Icon name={hoursChip.icon} className="h-5 w-5" />
              </span>
              <span className="text-sm font-semibold leading-snug">
                <HeroHoursChip hours={siteClinic.hours.days} timeZone={siteClinic.timezone} fallback={fill(hoursChip.text)} />
              </span>
            </p>
            <NextSlotChip className="flex min-h-[64px] flex-1 animate-zoom-in items-center gap-3 rounded-2xl bg-surface px-3.5 py-2 shadow-lift transition-transform hover:-translate-y-1" />
          </div>
        </div>
        <svg aria-hidden="true" viewBox="0 0 1440 80" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-px h-14 w-full text-background sm:h-20">
          <path fill="currentColor" d="M0 80V40c240 32 480 40 720 24S1200 8 1440 32v48z" />
        </svg>
      </section>

      {/* ---------- Quick actions (overlap the hero) ---------- */}
      <section aria-label="Quick actions" className="container-site relative z-10 -mt-20">
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {quick.map((q) => {
            const inner = (
              <>
                <span className="icon-tile transition-all duration-300 group-hover:-rotate-6 group-hover:scale-110 group-hover:bg-primary group-hover:text-onDark">
                  <Icon name={q.icon} className="h-6 w-6" />
                </span>
                <span className="min-w-0 text-left">
                  <span className="block font-heading text-[1.05rem] font-semibold text-text">{q.label}</span>
                  <span className="block text-sm text-textSecondary">{q.sub}</span>
                </span>
                <Icon name="arrow-up-right" className="ml-auto hidden h-5 w-5 shrink-0 text-primary opacity-0 transition-all duration-300 group-hover:opacity-100 xl:block" />
              </>
            );
            const cls = 'spotlight group card flex h-full w-full flex-col items-start gap-3 p-4 shadow-lift transition-all duration-300 hover:-translate-y-1.5 hover:border-primary sm:flex-row sm:items-center sm:p-5';
            return (
              <li key={q.label}>
                {q.book ? (
                  <BookButton className={cls}>{inner}</BookButton>
                ) : (
                  <a href={q.href} className={cls} data-spotlight {...(q.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                    {inner}
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* ---------- At a glance ---------- */}
      <section aria-label="Clinic at a glance" className="container-site pt-6">
        <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-[1.75rem] border border-border bg-border shadow-soft lg:grid-cols-4">
          {h.stats.items.map((s) => (
            <li key={s.label} className="group flex flex-col gap-1 bg-surface p-5 transition-colors hover:bg-mintSoft sm:p-7">
              <span className="flex items-center gap-2 text-primary">
                <Icon name={s.icon} className="h-5 w-5 transition-transform duration-300 group-hover:scale-125" />
                <span className="text-xs font-bold uppercase tracking-[0.14em]">{s.label}</span>
              </span>
              <span className="font-heading text-[2.1rem] font-semibold leading-none text-navy sm:text-[2.6rem]">
                <CountUp value={fill(s.value)} />
              </span>
              <span className="text-sm text-textSecondary">{fill(s.sub)}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- How can we help? ---------- */}
      <section className="cv-auto section" aria-labelledby="symptoms">
        <div className="container-site">
          <SectionHead eyebrow={h.symptoms.eyebrow} title={h.symptoms.title} lead={h.symptoms.lead} id="symptoms" center />
          <SymptomFinder items={symptoms()} callHref={channels.call?.href ?? null} callDisplay={channels.call?.display ?? null} />
        </div>
      </section>

      {/* ---------- Step inside ---------- */}
      <section className="cv-auto on-dark section relative overflow-hidden bg-navy text-onDark" aria-labelledby="tour">
        <div aria-hidden="true" className="bg-waves pointer-events-none absolute inset-0" />
        <div className="container-site relative">
          <SectionHead eyebrow={siteTour.eyebrow} title={siteTour.title} lead={siteTour.lead} id="tour" center onDark />
          <ClinicTour stops={tourStops()} />
        </div>
      </section>

      {/* ---------- Treatments (marquee + bento) ---------- */}
      <section className="cv-auto section bg-surfaceAlt" aria-labelledby="treatments">
        <div className="container-site">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHead eyebrow={h.treatments.eyebrow} title={h.treatments.title} lead={fill(h.treatments.lead ?? '')} id="treatments" />
            <Link href="/treatments" className="btn-ghost mb-10 sm:mb-14">
              All {categories.length} treatments <Icon name="arrow-right" className="h-4 w-4" />
            </Link>
          </div>
          <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            <li className="md:col-span-2 lg:row-span-2">
              <TreatmentCard c={featured} layout="feature" className="h-full" />
            </li>
            {restCats.slice(0, 4).map((c) => (
              <li key={c.slug}>
                <TreatmentCard c={c} />
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-10">
          <TreatmentMarquee />
        </div>
      </section>

      {/* ---------- Welcome ---------- */}
      <section className="cv-auto section" aria-labelledby="about">
        <div className="container-site grid items-center gap-14 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="reveal relative order-2 lg:order-1">
            <div className="tilt group relative" data-tilt="6">
              <div className="relative overflow-hidden rounded-[2rem] shadow-lift">
                <Image src={about.src} alt={about.alt} width={about.width} height={about.height} sizes="(min-width:1024px) 45vw, 100vw" className="aspect-[5/4] w-full object-cover transition-transform duration-700 group-hover:scale-105" style={{ objectPosition: about.objectPosition }} />
              </div>
              <div className="absolute -bottom-6 -right-2 rounded-[1.5rem] bg-navy px-6 py-5 text-onDark shadow-lift sm:right-8">
                <span className="block font-heading text-4xl font-semibold text-cta">{fill(h.about.badgeValue)}</span>
                <span className="block text-sm font-semibold text-onDarkMuted">{h.about.badgeLabel}</span>
              </div>
            </div>
          </div>
          <div className="order-1 lg:order-2">
            <p className="eyebrow">{h.about.eyebrow}</p>
            <h2 id="about" className="mt-4 text-balance">
              {h.about.title}
            </h2>
            {h.about.paragraphs.map((p) => (
              <p key={p.slice(0, 24)} className="mt-5 text-textSecondary">
                {p}
              </p>
            ))}
            <ul className="mt-7 grid gap-3">
              {h.about.points.map((p) => (
                <li key={p} className="reveal flex items-center gap-3 rounded-2xl bg-mintSoft px-4 py-3 font-semibold transition-transform hover:translate-x-1">
                  <Icon name="badge-check" className="h-5 w-5 shrink-0 text-primary" /> {p}
                </li>
              ))}
            </ul>
            <Link href={h.about.cta.href} className="btn-ghost mt-8">
              {h.about.cta.label} <Icon name="arrow-right" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- Hygiene ---------- */}
      <section className="cv-auto section !pt-4" aria-labelledby="hygiene">
        <div className="container-site">
          <div className="grid overflow-hidden rounded-[2rem] border border-border bg-surface shadow-lift lg:grid-cols-[0.8fr_1.2fr]">
            <div className="group relative min-h-[360px] overflow-hidden lg:min-h-[520px]">
              <Image src={hygiene.src} alt={hygiene.alt} fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-110" style={{ objectPosition: hygiene.objectPosition }} />
              <span className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-navy/80 px-4 py-2 text-sm font-bold text-onDark backdrop-blur">
                <Icon name="camera" className="h-4 w-4 text-cta" /> Photographed at our clinic
              </span>
            </div>
            <div className="p-6 sm:p-10">
              <p className="eyebrow">{h.hygiene.eyebrow}</p>
              <h2 id="hygiene" className="mt-4 text-balance">
                {h.hygiene.title} <DraftBadge status={h.status} />
              </h2>
              <p className="lead mt-4">{h.hygiene.lead}</p>
              <ul className="mt-8 grid gap-3">
                {h.hygiene.points.map((p) => (
                  <li key={p.title} data-spotlight className="reveal spotlight group flex gap-4 rounded-2xl border border-border p-4 transition-all duration-300 hover:border-primary hover:shadow-soft">
                    <span className="icon-tile transition-all duration-300 group-hover:bg-primary group-hover:text-onDark">
                      <Icon name={p.icon} className="h-6 w-6" />
                    </span>
                    <span>
                      <span className="block font-heading text-lg font-semibold">{p.title}</span>
                      <span className="block text-[0.95rem] text-textSecondary">{p.text}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Doctor ---------- */}
      <section className="cv-auto section !pt-4" aria-labelledby="doctors">
        <div className="container-site">
          <SectionHead eyebrow={h.doctors.eyebrow} title={h.doctors.title} lead={fill(h.doctors.lead ?? '')} id="doctors" />
          <DoctorCard d={headDoctor} />
        </div>
      </section>

      {/* ---------- Why us ---------- */}
      <section className="cv-auto section !pt-0" aria-labelledby="why">
        <div className="container-site grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <SectionHead eyebrow={h.why.eyebrow} title={h.why.title} id="why" />
            <BookButton className="btn-cta -mt-4">
              <Icon name="calendar-check" className="h-4 w-4" /> Book a check-up
            </BookButton>
          </div>
          <ol className="grid gap-4 sm:grid-cols-2">
            {h.why.points.map((p, i) => (
              <li key={p.title} data-spotlight className="reveal spotlight group rounded-[1.5rem] border border-border bg-surface p-6 transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/40 hover:shadow-lift" style={{ transitionDelay: `${(i % 2) * 90}ms` }}>
                <div className="flex items-center justify-between">
                  <span className="icon-tile transition-all duration-300 group-hover:-rotate-6 group-hover:scale-110 group-hover:bg-primary group-hover:text-onDark">
                    <Icon name={p.icon} className="h-6 w-6" />
                  </span>
                  <span aria-hidden="true" className="font-heading text-3xl text-border transition-colors group-hover:text-primary">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="mt-5">{p.title}</h3>
                <p className="mt-2 text-[0.95rem] text-textSecondary">{fill(p.text)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- What patients mention (Google) + share feedback ---------- */}
      {google && (
        <section className="on-dark relative overflow-hidden bg-navy py-16 text-onDark sm:py-20" aria-labelledby="reviews">
          <div aria-hidden="true" className="bg-waves pointer-events-none absolute inset-0" />
          <div className="container-site relative grid items-center gap-10 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <div className="flex items-center gap-5">
                <span className="font-heading text-7xl font-semibold leading-none text-cta">
                  <CountUp value={VARS.googleRating} />
                </span>
                <span>
                  <Stars className="h-5 w-5" />
                  <span className="mt-1 block text-sm text-onDarkMuted">
                    {google.reviewCount} reviews on Google · checked {VARS.googleChecked}
                  </span>
                </span>
              </div>
              <h2 id="reviews" className="mt-6 text-2xl !text-onDark sm:text-3xl">
                What patients mention most
              </h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {google.reviewTopics.map((t) => (
                  <li key={t} className="glass-dark rounded-full px-4 py-1.5 text-sm font-semibold text-onDark transition-transform hover:-translate-y-0.5">
                    {t}
                  </li>
                ))}
              </ul>
              <a href={google.url} target="_blank" rel="noopener noreferrer" className="btn-dark-ghost mt-8">
                Read the reviews <Icon name="arrow-up-right" className="h-4 w-4" />
              </a>
            </div>
            {hasFeature(sitePlan, 'reviewRequests') && (
              <div data-tilt="5" className="tilt rounded-[2rem] bg-surface p-7 text-text shadow-lift">
                <span className="icon-tile">
                  <Icon name="star" className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-2xl">{h.review.title}</h3>
                <p className="mt-2 text-textSecondary">{h.review.lead}</p>
                <a href={google.url} target="_blank" rel="noopener noreferrer" className="btn-cta mt-5">
                  <Icon name="star" className="h-4 w-4" /> {h.review.button}
                </a>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ---------- How it works ---------- */}
      <section className="cv-auto section" aria-labelledby="steps">
        <div className="container-site">
          <SectionHead eyebrow={h.steps.eyebrow} title={h.steps.title} id="steps" center />
          <ol className="relative grid gap-8 md:grid-cols-4 md:gap-6">
            <span aria-hidden="true" className="absolute left-0 right-0 top-7 hidden h-0.5 bg-gradient-to-r from-mint via-primary to-cta md:block" />
            {h.steps.items.map((s, i) => (
              <li key={s.title} className="reveal group relative flex gap-4 md:block md:text-center" style={{ transitionDelay: `${i * 110}ms` }}>
                <span className="relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-4 border-background bg-primary text-onDark shadow-soft transition-all duration-300 group-hover:scale-110 group-hover:bg-cta group-hover:text-ctaInk md:mx-auto">
                  <Icon name={s.icon} className="h-6 w-6" />
                </span>
                <div>
                  <p className="mt-1 text-xs font-bold uppercase tracking-[0.16em] text-primary md:mt-5">Step {i + 1}</p>
                  <h3 className="mt-1">{s.title}</h3>
                  <p className="mt-2 text-[0.95rem] text-textSecondary">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-14 grid items-center gap-6 rounded-[1.75rem] border border-border bg-mintSoft p-6 sm:p-8 lg:grid-cols-[1fr_auto]">
            <ul className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
              {patientBenefits(sitePlan, whatsappEnabled).map((b) => (
                <li key={b} className="flex items-start gap-2.5 text-[0.95rem] font-medium">
                  <Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-primary" strokeWidth={3} /> {b}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-3">
              <BookButton className="btn-cta whitespace-nowrap">
                <Icon name="calendar-check" /> Book Appointment
              </BookButton>
              {generalWhatsappHref && (
                <a href={generalWhatsappHref} target="_blank" rel="noopener noreferrer" className="btn-whatsapp whitespace-nowrap">
                  <WhatsAppIcon /> WhatsApp us
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Photo mosaic ---------- */}
      <section className="cv-auto section bg-surfaceAlt" aria-labelledby="gallery">
        <div className="container-site">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHead eyebrow={h.gallery.eyebrow} title={h.gallery.title} lead={h.gallery.lead} id="gallery" />
            <Link href="/gallery" className="btn-ghost mb-10 sm:mb-14">
              View gallery <Icon name="arrow-right" className="h-4 w-4" />
            </Link>
          </div>
          <PhotoMosaic photos={galleryPhotos(MOSAIC)} />
        </div>
      </section>

      {/* ---------- Ask + FAQs ---------- */}
      <section id="ask" className="cv-auto section scroll-mt-24" aria-labelledby="ask-title">
        <div className="container-site grid gap-12 lg:grid-cols-2">
          <div>
            <SectionHead eyebrow={h.enquiry.eyebrow} title={h.enquiry.title} lead={h.enquiry.lead} id="ask-title" />
            <div className="-mt-4">
              <EnquiryForm topics={['Appointment', 'Fees', 'Treatment advice']} />
            </div>
          </div>
          <div>
            <SectionHead eyebrow={h.faq.eyebrow} title={h.faq.title} />
            <div className="-mt-4">
              <Accordion items={homeFaqs.map((f) => ({ q: fill(f.q), a: fill(f.a) }))} name="home-faq" />
              <Link href="/faqs" className="mt-5 inline-flex min-h-[44px] items-center gap-1 font-bold text-primary hover:underline">
                More questions <Icon name="arrow-right" className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Education ---------- */}
      <section className="cv-auto section !pt-0" aria-labelledby="education">
        <div className="container-site">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHead eyebrow={h.education.eyebrow} title={h.education.title} lead={h.education.lead} id="education" />
            <Link href="/patient-education" className="btn-ghost mb-10 sm:mb-14">
              All guides <Icon name="arrow-right" className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-3">{leadArticle && <ArticleCard a={leadArticle.meta} big />}</div>
            {moreArticles.slice(0, 3).map((a) => (
              <ArticleCard key={a.meta.slug} a={a.meta} />
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Visit ---------- */}
      <section className="cv-auto section bg-surfaceAlt" aria-labelledby="visit">
        <div className="container-site">
          <SectionHead eyebrow={h.visit.eyebrow} title={h.visit.title} lead={h.visit.lead} id="visit" />
          <div className="grid overflow-hidden rounded-[2rem] border border-border bg-surface shadow-soft lg:grid-cols-[1fr_1.2fr]">
            <div className="flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
                <span className="font-heading text-lg">Clinic timings</span>
                <span className="rounded-full bg-mintSoft px-3 py-1 text-sm">
                  <OpenStatus hours={siteClinic.hours.days} timeZone={siteClinic.timezone} />
                </span>
              </div>
              <dl className="divide-y divide-border px-6">
                {groupDays(siteClinic.hours.days).map((g) => (
                  <div key={g.days[0]} className="flex flex-wrap justify-between gap-2 py-3.5">
                    <dt className="font-semibold">{dayRangeShort(g.days)}</dt>
                    <dd className="text-textSecondary sm:text-right">{g.sessions.length ? formatSessions(g.sessions) : 'Closed'}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-auto border-t border-border bg-surfaceAlt px-6 py-5">
                <p className="flex gap-3">
                  <Icon name="map-pin" className="mt-1 h-5 w-5 shrink-0 text-primary" />
                  <span>{fullAddress}</span>
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <a href={directionsHref} target="_blank" rel="noopener noreferrer" className="btn-ghost">
                    <Icon name="navigation" className="h-4 w-4" /> Directions
                  </a>
                  {channels.call && (
                    <a href={channels.call.href} className="btn-primary">
                      <Icon name="phone" className="h-4 w-4" /> {channels.call.display}
                    </a>
                  )}
                </div>
              </div>
            </div>
            <div className="border-t border-border p-4 lg:border-l lg:border-t-0">
              <MapFacade src={mapEmbedSrc} title={`Map: ${siteClinic.name.value}`} label="Show the map" />
            </div>
          </div>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="cv-auto container-site py-16 sm:py-20">
        <div className="reveal relative overflow-hidden rounded-[2rem] bg-cta px-6 py-14 text-center text-ctaInk sm:px-12">
          <div aria-hidden="true" className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 animate-aurora rounded-full bg-onDark/25" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 -right-10 h-64 w-64 animate-aurora rounded-full bg-ctaHover [animation-delay:-7s]" />
          <h2 className="relative !text-ctaInk">{h.cta.title}</h2>
          <p className="relative mx-auto mt-3 max-w-lg text-lg font-medium">{h.cta.lead}</p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <BookButton className="btn bg-navy text-onDark hover:-translate-y-0.5 hover:bg-navySoft">
              <Icon name="calendar-check" /> {h.cta.button}
            </BookButton>
            {channels.call && (
              <a href={channels.call.href} className="btn border-2 border-ctaInk/40 hover:bg-ctaInk/10">
                <Icon name="phone" className="h-4 w-4" /> {channels.call.display}
              </a>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
