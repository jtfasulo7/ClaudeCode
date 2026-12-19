import Image from "next/image";
import Link from "next/link";
import { CallLink } from "@/components/CallLink";
import { SITE } from "@/lib/site";

/** Minimal footer on a black band: badge + name, phone, license line, review + legal links. */
export function Footer() {
  return (
    <footer className="bg-coal pb-28 pt-11 text-[#c9cbd0] md:pb-11">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:px-6 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <Image
              src="/images/logo.png"
              alt=""
              width={96}
              height={96}
              className="h-12 w-12 rounded-full"
            />
            <p className="text-[1.2rem] font-[850] uppercase leading-none tracking-[0.01em] text-white [font-stretch:118%]">
              Montara <span className="text-gold">Forge</span>
            </p>
          </div>
          <p className="mt-4 text-sm">
            Licensed &amp; Insured in {SITE.state} · Financing Available
          </p>
          <p className="mt-1 text-sm">
            Serving {SITE.towns.slice(0, -1).join(", ")} &amp; {SITE.towns.at(-1)}
          </p>
        </div>
        <div className="flex flex-col gap-2 text-sm md:items-end">
          <CallLink className="font-bold text-gold underline-offset-4 hover:underline">
            {SITE.phoneDisplay}
          </CallLink>
          <Link href="/review" className="underline-offset-4 hover:text-white hover:underline">
            Leave a Review
          </Link>
          <Link href="/privacy" className="underline-offset-4 hover:text-white hover:underline">
            Privacy Policy
          </Link>
          <Link href="/terms" className="underline-offset-4 hover:text-white hover:underline">
            Terms &amp; Conditions
          </Link>
          <p className="text-xs text-[#a3a6ad]">
            © {new Date().getFullYear()} {SITE.name}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
