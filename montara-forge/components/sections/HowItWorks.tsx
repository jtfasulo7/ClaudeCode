import { SectionHeading } from "@/components/SectionHeading";

const STEPS = [
  {
    n: "1",
    title: "Tell us about your project",
    body: "Five quick taps — what, where, how big, and when. Takes about 30 seconds.",
  },
  {
    n: "2",
    title: "We call you back",
    body: "Russell, the owner, calls you back to talk through the job and schedule a visit.",
  },
  {
    n: "3",
    title: "Russell comes out, measures, and gives you a firm on-site price",
    body: "A real on-site estimate — not a ballpark over the phone, not a sales pitch.",
  },
];

export function HowItWorks() {
  return (
    <section className="border-y-2 border-coal bg-white">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-22">
        <SectionHeading
          eyebrow="How It Works"
          title={
            <>
              Three steps. <span className="mark">Zero runaround.</span>
            </>
          }
        />

        {/* Numbered gold squares on a dashed line: down the left on phones, across on desktop. */}
        <ol className="mt-9 grid gap-7 md:mt-12 md:grid-cols-3 md:gap-8">
          {STEPS.map((s, i) => (
            <li key={s.n} className="relative pl-16 md:pl-0 md:pt-16">
              {i < STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className="absolute left-[21px] top-[46px] -bottom-[30px] w-[2px] bg-[repeating-linear-gradient(to_bottom,var(--color-line-strong)_0_6px,transparent_6px_11px)] md:left-[52px] md:-right-[28px] md:top-[21px] md:bottom-auto md:h-[2px] md:w-auto md:bg-[repeating-linear-gradient(to_right,var(--color-line-strong)_0_6px,transparent_6px_11px)]"
                />
              )}
              <span
                aria-hidden="true"
                className="absolute left-0 top-0 grid h-11 w-11 place-items-center border-2 border-coal bg-gold text-[1.15rem] font-black text-coal [font-stretch:125%]"
              >
                {s.n}
              </span>
              <h3 className="pt-2 text-[1.12rem] font-extrabold leading-tight text-bone [font-stretch:110%] md:pt-0">
                {s.title}
              </h3>
              <p className="mt-1.5 max-w-[26rem] text-[0.96rem] leading-relaxed text-bone-mute">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
