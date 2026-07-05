import RevealLines from "@/components/RevealLines";
import { contact, footer, isPlaceholder } from "@/content/site";

/**
 * Contact rows render as live mailto/WhatsApp/Instagram links once real
 * values replace the [PLACEHOLDER] tokens in content/site.ts; until then
 * they render as visible placeholders.
 */
function ContactRow({ label, value, href }: { label: string; value: string; href: string }) {
  const pending = isPlaceholder(value);
  const className =
    "group flex items-baseline justify-between border-t border-border py-6 transition-colors duration-300 hover:border-border-strong";
  const inner = (
    <>
      <span className="font-mono text-label uppercase tracking-label text-muted">{label}</span>
      <span
        className={`text-lead ${
          pending
            ? "font-mono text-body text-dim"
            : "text-foreground transition-colors duration-200 group-hover:text-accent"
        }`}
      >
        {value}
      </span>
    </>
  );
  return pending ? (
    <div className={className}>{inner}</div>
  ) : (
    <a href={href} className={className}>
      {inner}
    </a>
  );
}

export default function Contact() {
  return (
    <section id="contact" className="border-t border-border px-gutter py-section">
      <div className="grid grid-cols-1 gap-y-16 md:grid-cols-12 md:gap-x-8">
        <div className="md:col-span-7">
          <RevealLines
            as="h2"
            className="font-display text-h2 font-bold uppercase leading-[0.92] tracking-display text-foreground"
            lines={["Start", "a project"]}
          />
          <p className="mt-8 max-w-md text-lead text-secondary">{contact.text}</p>
          <a
            href={isPlaceholder(contact.email) ? "#contact" : `mailto:${contact.email}`}
            className="mt-12 inline-block bg-(--button-background) px-8 py-5 font-mono text-label uppercase tracking-label text-(--button-foreground) transition-colors duration-300 hover:bg-(--button-hover-background) hover:text-(--button-hover-foreground)"
          >
            {contact.button}
          </a>
        </div>

        <div className="self-end md:col-span-4 md:col-start-9">
          <ContactRow label="E-mail" value={contact.email} href={`mailto:${contact.email}`} />
          <ContactRow
            label="WhatsApp"
            value={contact.whatsapp}
            href={`https://wa.me/${contact.whatsapp.replace(/[^0-9]/g, "")}`}
          />
          <ContactRow
            label="Instagram"
            value={contact.instagram}
            href={`https://instagram.com/${contact.instagram.replace(/^@/, "")}`}
          />
          <div className="border-t border-border" />
        </div>
      </div>

      <footer className="mt-section flex flex-col gap-3 border-t border-border pt-8 md:flex-row md:items-baseline md:justify-between">
        <p className="font-display text-sm font-bold uppercase tracking-tight text-foreground">
          {footer.copyright}
        </p>
        <div className="flex flex-col gap-1 md:items-end">
          <p className="font-mono text-label tracking-wide text-dim">{footer.impressum}</p>
          <p className="font-mono text-label tracking-wide text-dim">{footer.email}</p>
        </div>
      </footer>
    </section>
  );
}
