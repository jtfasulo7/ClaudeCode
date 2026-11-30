import { Logo } from "@/components/Logo";
import { CallLink } from "@/components/CallLink";
import { PhoneIcon } from "@/components/icons";
import { SITE } from "@/lib/site";

/**
 * Minimal header. Logo + tap-to-call only. Deliberately NO navigation —
 * the only exits on this page are the form and the phone number.
 */
export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b-2 border-coal bg-white">
      <div className="mx-auto flex h-[60px] max-w-6xl items-center justify-between gap-3 px-4 sm:h-[68px] sm:px-6 lg:h-[76px]">
        <Logo />
        <CallLink className="inline-flex h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap bg-coal px-2.5 text-[0.84rem] font-bold text-white transition-colors hover:bg-coal-2 sm:h-[46px] sm:gap-2 sm:px-[18px] sm:text-[0.95rem]">
          <PhoneIcon className="h-4 w-4 text-gold" />
          <span>
            <span className="max-[399px]:hidden">Call </span>
            <span className="tabular-nums">{SITE.phoneDisplay}</span>
          </span>
        </CallLink>
      </div>
    </header>
  );
}
