import RevealLines from "@/components/RevealLines";
import { studio } from "@/content/site";

export default function Studio() {
  return (
    <section id="studio" className="border-t border-border px-gutter py-section">
      <div className="grid grid-cols-1 gap-y-16 md:grid-cols-12 md:gap-x-8">
        <div className="md:col-span-3">
          <h2 className="font-mono text-label uppercase tracking-label text-muted">
            {studio.title}
          </h2>
        </div>
        <div className="md:col-span-8 md:col-start-5">
          <p className="text-lead leading-relaxed text-foreground">{studio.text}</p>
          <p className="mt-8 text-body text-secondary">{studio.closing}</p>
        </div>
      </div>

      {/* Manifest — the section's type moment. */}
      <div className="mt-28 md:mt-40 md:pl-[25%]">
        <RevealLines
          as="p"
          className="font-display text-h2 font-bold uppercase leading-[1.04] tracking-display text-foreground"
          lines={studio.manifest.map((line, i) => (
            <span key={i} className={i === 1 ? "text-dim" : i === 2 ? "text-accent" : undefined}>
              {line}
            </span>
          ))}
        />
      </div>
    </section>
  );
}
