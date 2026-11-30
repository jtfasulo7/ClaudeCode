/** Section heading: gold-square label + wide display title. Accent words use `.mark` (gold underline). */
export function SectionHeading({
  eyebrow,
  title,
  align = "left",
}: {
  eyebrow: string;
  title: React.ReactNode;
  align?: "left" | "center";
}) {
  const center = align === "center";
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className={`eyebrow ${center ? "justify-center" : ""}`}>{eyebrow}</p>
      <h2 className="mt-3.5 font-display text-[2rem] text-bone sm:text-[2.6rem]">{title}</h2>
    </div>
  );
}
