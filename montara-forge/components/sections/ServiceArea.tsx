import { SectionHeading } from "@/components/SectionHeading";
import { PinIcon } from "@/components/icons";
import { SITE } from "@/lib/site";

export function ServiceArea() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start lg:gap-14">
        <SectionHeading
          eyebrow="Service Area"
          title={
            <>
              Local crew. <span className="mark">Local schedule.</span>
            </>
          }
        />

        <div>
          <ul className="flex flex-wrap gap-2">
            {SITE.towns.map((town) => (
              <li
                key={town}
                className="inline-flex items-center gap-2 border-[1.5px] border-line-strong bg-white px-3.5 py-2.5 text-[0.95rem] font-[650] text-bone"
              >
                <PinIcon className="h-4 w-4 shrink-0 text-gold-deep" />
                {town}
              </li>
            ))}
          </ul>
          <p className="mt-5 border-l-[3px] border-gold pl-3.5 text-sm text-bone-mute">
            Plus surrounding communities along the I-15 corridor. Not sure if we reach you?
            Put your city in the form — we&rsquo;ll confirm when we call.
          </p>
        </div>
      </div>
    </section>
  );
}
