import RevealLines from "@/components/RevealLines";
import { process } from "@/content/site";

export default function Process() {
  return (
    <section id="process" className="border-t border-border px-gutter py-section">
      <RevealLines
        as="h2"
        className="mb-20 font-display text-h2 font-bold uppercase leading-[0.92] tracking-display text-foreground md:mb-28"
        lines={["How", "we work"]}
      />

      <ol className="grid grid-cols-1 gap-y-14 md:grid-cols-12 md:gap-x-8">
        {process.steps.map((step, i) => (
          <li
            key={step.num}
            className={`md:col-span-4 ${i === 1 ? "md:mt-20" : ""} ${i === 2 ? "md:mt-40" : ""}`}
          >
            <span className="font-display text-hero font-bold leading-none tracking-display text-transparent [-webkit-text-stroke:1px_var(--dim-foreground)]">
              {step.num}
            </span>
            <h3 className="mt-6 font-display text-h3 font-semibold tracking-tight text-foreground">
              {step.name}
            </h3>
            <p className="mt-3 max-w-xs text-body text-secondary">{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
