import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Eyebrow } from "@/components/ui/eyebrow";

interface FaqItem {
  /** Used as the React key and the accordion value; falls back to `item-<index>`. */
  id?: string;
  question: ReactNode;
  answer: ReactNode;
}

interface FaqProps extends Omit<
  ComponentProps<"section">,
  "title" | "defaultValue"
> {
  eyebrow?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  items: FaqItem[];
  /** "split" puts the header on the left and the questions on the right on large screens. */
  layout?: "stacked" | "split";
  /** "single" keeps one answer open at a time; "multiple" lets several stay open. */
  type?: "single" | "multiple";
  /** Item value(s) open on first render: an item's `id`, or `item-<index>`. */
  defaultValue?: string | string[];
  /** Shown under the header, e.g. a link to contact. Pass `null` to hide. */
  footer?: ReactNode;
}

/**
 * A frequently asked questions section: a header and the questions in an
 * accordion. The default "split" layout puts the header on the left and the
 * questions on the right on large screens; "stacked" centres the header above
 * a narrower list. `type="single"` (the default) keeps one answer open and
 * lets it close again; `type="multiple"` lets several stay open.
 * `defaultValue` opens items by `id` (or `item-<index>` when there is none).
 * `footer` replaces the "Still have questions?" line.
 *
 * Accessibility: the title is an `<h2>` and each question is a button inside
 * an `<h3>`; Tab reaches the questions, Enter or Space toggles them, and Up,
 * Down, Home and End move between them.
 *
 * @example
 * <Faq
 *   title="Questions"
 *   layout="stacked"
 *   items={[{ question: "Can I pay yearly?", answer: "Yes, with two months free." }]}
 * />
 */
function Faq({
  className,
  eyebrow,
  title,
  description,
  items,
  layout = "split",
  type = "single",
  defaultValue,
  footer,
  ...props
}: FaqProps) {
  const split = layout === "split";
  const hasHeader =
    eyebrow != null || title != null || description != null || footer != null;

  const entries = items.map((item, index) => (
    <AccordionItem
      key={item.id ?? index}
      value={item.id ?? `item-${index}`}
      data-slot="faq-item"
    >
      <AccordionTrigger data-slot="faq-question">
        {item.question}
      </AccordionTrigger>
      <AccordionContent
        data-slot="faq-answer"
        className="pb-8 text-[16px] leading-[22px] tracking-[-0.02em] text-black/60 md:max-w-[620px] md:pb-10"
      >
        {item.answer}
      </AccordionContent>
    </AccordionItem>
  ));

  const listClassName = cn(
    "w-full border-t border-black/10",
    !split && "mx-auto max-w-[760px]",
    !split && hasHeader && "mt-20",
  );

  return (
    <section
      data-slot="faq"
      data-layout={layout}
      className={cn("py-[80px] md:py-[120px]", className)}
      {...props}
    >
      <div
        data-slot="faq-container"
        className={cn(
          "mx-auto w-full max-w-[1440px] px-[24px] md:px-[48px] lg:px-[70px]",
          split &&
            "grid gap-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-x-[120px]",
        )}
      >
        {hasHeader ? (
          <div
            data-slot="faq-header"
            className={cn(
              "max-w-[560px]",
              split ? "lg:sticky lg:top-[140px]" : "mx-auto text-center",
            )}
          >
            {eyebrow != null ? (
              <Eyebrow data-slot="faq-eyebrow" className={cn(!split && "mx-auto")}>
                {eyebrow}
              </Eyebrow>
            ) : null}
            {title != null ? (
              <h2
                data-slot="faq-title"
                className={cn(
                  "text-[40px] leading-[40px] font-medium tracking-[-0.02em] text-balance text-black md:text-[56px] md:leading-[56px] lg:text-[72px] lg:leading-[68px]",
                  eyebrow != null && "mt-8",
                )}
              >
                {title}
              </h2>
            ) : null}
            {description != null ? (
              <p
                data-slot="faq-description"
                className={cn(
                  "mt-6 max-w-[400px] text-[16px] leading-[22px] tracking-[-0.02em] text-black/50",
                  !split && "mx-auto",
                )}
              >
                {description}
              </p>
            ) : null}
            {footer != null ? (
              <p
                data-slot="faq-footer"
                className={cn(
                  "mt-10 text-[16px] leading-[22px] tracking-[-0.02em] text-black/50",
                  !split && "mx-auto",
                )}
              >
                {footer}
              </p>
            ) : null}
          </div>
        ) : null}
        {type === "multiple" ? (
          <Accordion
            type="multiple"
            data-slot="faq-list"
            className={listClassName}
            defaultValue={
              defaultValue === undefined
                ? undefined
                : Array.isArray(defaultValue)
                  ? defaultValue
                  : [defaultValue]
            }
          >
            {entries}
          </Accordion>
        ) : (
          <Accordion
            type="single"
            collapsible
            data-slot="faq-list"
            className={listClassName}
            defaultValue={
              Array.isArray(defaultValue) ? defaultValue[0] : defaultValue
            }
          >
            {entries}
          </Accordion>
        )}
      </div>
    </section>
  );
}

export { Faq, type FaqItem, type FaqProps };
export default Faq;
