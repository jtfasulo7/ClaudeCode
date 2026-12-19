import { CallLink } from "@/components/CallLink";
import { ArrowRightIcon, PhoneIcon, ShieldIcon, SunIcon } from "@/components/icons";
import { ScrollToFormButton } from "@/components/ScrollToFormButton";
import { SITE } from "@/lib/site";

/**
 * Soft, truthful seasonal urgency + the repeated CTA, on a full-bleed gold
 * band. No timers, no fake job caps — pour dates depend on the weather window.
 */
export function SeasonCta() {
  return (
    <section className="border-y-2 border-coal bg-gold text-coal">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-22">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2.5 text-[0.74rem] font-bold uppercase tracking-[0.16em]">
            <SunIcon className="h-4 w-4" />
            Concrete Season
          </p>
          <h2 className="mt-3.5 font-display text-[2.1rem] sm:text-[3.1rem]">
            Pour dates are <span className="whitespace-nowrap">weather-bound.</span>
            <br />
            The calendar fills fast.
          </h2>
          <p className="mt-4 max-w-xl text-[1rem] leading-relaxed sm:text-[1.1rem]">
            Concrete season in southern Utah runs on temperature windows, not wishful thinking.
            Get on the schedule now and your estimate — and your pour — happen sooner.
          </p>

          <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <ScrollToFormButton className="inline-flex min-h-[3.5rem] w-full items-center justify-center gap-2.5 rounded-[3px] border-2 border-coal bg-coal px-7 text-lg font-extrabold text-white shadow-[4px_4px_0_#ffffff] transition-[transform,box-shadow,background-color] hover:bg-coal-2 active:translate-x-[3px] active:translate-y-[3px] active:shadow-[1px_1px_0_#ffffff] sm:w-auto">
              Get My Free Estimate
              <ArrowRightIcon className="h-5 w-5 text-gold" />
            </ScrollToFormButton>
            <CallLink className="inline-flex min-h-[3.5rem] w-full items-center justify-center gap-2.5 rounded-[3px] border-2 border-coal px-6 text-base font-bold text-coal transition-colors hover:bg-coal hover:text-white sm:w-auto">
              <PhoneIcon className="h-5 w-5" />
              Call {SITE.phoneDisplay}
            </CallLink>
          </div>

          <p className="mt-6 inline-flex items-center gap-2 text-sm font-semibold">
            <ShieldIcon className="h-4 w-4" />
            Licensed &amp; Insured in {SITE.state} · Financing Available
          </p>
        </div>
      </div>
    </section>
  );
}
