import { CardIcon, PinIcon, ShieldIcon } from "@/components/icons";
import { SITE } from "@/lib/site";

/** Scannable badges directly under the hero/form — a black band with gold icons. */
export function TrustStrip() {
  const items = [
    { icon: ShieldIcon, text: `Licensed & Insured in ${SITE.state}` },
    { icon: CardIcon, text: "Financing Available" },
    { icon: PinIcon, text: "Serving Cedar City & Surrounding Areas" },
  ];
  return (
    <section aria-label="Trust" className="bg-coal text-white">
      <ul className="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-white/12 px-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-6">
        {items.map(({ icon: Icon, text }) => (
          <li
            key={text}
            className="flex items-center justify-center gap-2.5 py-3.5 text-center text-[0.74rem] font-bold uppercase tracking-[0.06em] sm:py-[18px] sm:text-[0.8rem] sm:tracking-[0.08em]"
          >
            <Icon className="h-4 w-4 shrink-0 text-gold" />
            {text}
          </li>
        ))}
      </ul>
    </section>
  );
}
