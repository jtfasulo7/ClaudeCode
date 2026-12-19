import fs from "node:fs";
import path from "node:path";
import Image from "next/image";
import { SITE } from "@/lib/site";

/**
 * Server component. Looks for /public/images/logo.svg or logo.png at build
 * time. If neither exists, renders the styled wordmark. Drop the file in and
 * redeploy — no code change needed.
 */
function findLogo(): { src: string; isSvg: boolean } | null {
  const dir = path.join(/*turbopackIgnore: true*/ process.cwd(), "public", "images");
  for (const file of ["logo.svg", "logo.png"]) {
    if (fs.existsSync(path.join(/*turbopackIgnore: true*/ dir, file))) {
      return { src: `/images/${file}`, isSvg: file.endsWith(".svg") };
    }
  }
  return null;
}

export function Logo({ className = "" }: { className?: string }) {
  const logo = findLogo();

  if (logo) {
    // The Montara Forge mark is a round badge (its own black disc + gold ring).
    // Illegible on its own at header size, so it sits beside the wordmark.
    // Wordmark is all black: gold text on the white header would be too faint.
    return (
      <span
        className={`inline-flex min-w-0 shrink-0 items-center gap-2 select-none sm:gap-2.5 lg:gap-3 ${className}`}
        aria-label={SITE.name}
      >
        <Image
          src={logo.src}
          alt="Montara Forge"
          width={96}
          height={96}
          priority
          unoptimized={logo.isSvg}
          className="h-9 w-9 shrink-0 rounded-full sm:h-11 sm:w-11 lg:h-[52px] lg:w-[52px]"
        />
        <span className="leading-none whitespace-nowrap text-bone">
          <span className="block text-[0.95rem] font-[850] uppercase tracking-[0.01em] [font-stretch:100%] sm:text-[1.2rem] sm:[font-stretch:118%] lg:text-[1.3rem]">
            <span className="max-[419px]:block">Montara</span> <span className="max-[419px]:block">Forge</span>
          </span>
          <span className="mt-[3px] block text-[0.56rem] font-semibold uppercase tracking-[0.16em] text-bone-mute max-[419px]:hidden sm:text-[0.6rem]">
            Cedar City &middot; Southern Utah
          </span>
        </span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap select-none sm:gap-2 ${className}`}
      aria-label={SITE.name}
    >
      {/* Anvil mark */}
      <svg
        viewBox="0 0 26 26"
        aria-hidden="true"
        className="h-5 w-5 shrink-0 text-gold-deep sm:h-6 sm:w-6"
      >
        <path
          fill="currentColor"
          d="M3 7h20l-2 4h-6v5l4 2v2H7v-2l4-2v-5H5a3 3 0 0 1-3-3V7Z"
        />
      </svg>
      <span className="font-display text-[1.1rem] uppercase leading-none text-bone sm:text-[1.3rem]">
        Montara Forge
      </span>
    </span>
  );
}
