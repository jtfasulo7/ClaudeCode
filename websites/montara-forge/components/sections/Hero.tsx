import { LeadForm } from "@/components/form/LeadForm";
import { CardIcon, PinIcon, ShieldIcon } from "@/components/icons";
import { SITE } from "@/lib/site";

/**
 * Hero + form. On mobile the form IS the hero: the headline, then the first
 * question — all inside the first viewport at 380px wide. On desktop the copy
 * sits left and the form card rides a black slab on the right.
 *
 * Copy is unchanged from the dark design on purpose (2026-11-30 design test):
 * only the visuals moved, so any change in results is the design's.
 */
export function Hero() {
  return (
    <section className="relative overflow-hidden bg-ink">
      {/* Black slab behind the form, desktop only */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 hidden w-[44%] bg-coal [clip-path:polygon(14%_0,100%_0,100%_100%,0_100%)] lg:block"
      />

      <div className="relative z-10 mx-auto grid max-w-6xl gap-6 px-4 pb-10 pt-5 sm:px-6 sm:pb-14 sm:pt-11 lg:grid-cols-[1.1fr_0.9fr] lg:items-start lg:gap-14 lg:pb-22 lg:pt-18">
        {/* ---- Copy ---- */}
        <div className="lg:pt-2">
          <p className="eyebrow animate-rise !text-[0.7rem]">Free On-Site Estimates · Southern Utah</p>

          <h1 className="animate-rise mt-3 font-display text-[1.95rem] text-bone [animation-delay:60ms] sm:text-[2.9rem] lg:text-[3.6rem]">
            New Driveways &amp; Driveway Replacements{" "}
            <span className="mark">in Cedar City</span> &amp; Southern Utah
          </h1>

          {/* Subline is desktop/tablet only — on phones the form itself is the hero. */}
          <p className="animate-rise mt-5 hidden max-w-xl text-bone-mute [animation-delay:120ms] sm:block sm:text-lg sm:leading-relaxed">
            Tell us about your project in 30 seconds and we&rsquo;ll call you back to arrange
            a visit — then come out, measure, and hand you a firm price. No sales runaround.
          </p>

          {/* Desktop-only trust cues (mobile gets the compact strip under the form) */}
          <ul className="animate-rise mt-7 hidden gap-2.5 text-[0.98rem] font-semibold text-bone [animation-delay:180ms] lg:grid">
            <li className="flex items-center gap-3">
              <Tick><ShieldIcon className="h-4 w-4" /></Tick> Licensed &amp; Insured in {SITE.state}
            </li>
            <li className="flex items-center gap-3">
              <Tick><CardIcon className="h-4 w-4" /></Tick> Financing Available
            </li>
            <li className="flex items-center gap-3">
              <Tick><PinIcon className="h-4 w-4" /></Tick> Serving {SITE.towns.join(" · ")}
            </li>
          </ul>
        </div>

        {/* ---- Form ---- */}
        <div className="animate-rise [animation-delay:90ms] lg:sticky lg:top-28">
          <LeadForm />
        </div>
      </div>
    </section>
  );
}

function Tick({ children }: { children: React.ReactNode }) {
  return (
    <span aria-hidden="true" className="grid h-[26px] w-[26px] shrink-0 place-items-center bg-coal text-gold">
      {children}
    </span>
  );
}
