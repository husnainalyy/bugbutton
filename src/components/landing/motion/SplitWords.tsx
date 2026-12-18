import { Fragment, type ReactNode } from "react";
import { WORD_MASK_CLASS } from "@/lib/reveal";

/* One word inside its clipping mask. The inner `.js-s-word` is what the
   reveal animates; the mask (overflow visible, clip-path inset(0 -100vw))
   stops it showing below the line while it rises. */
export function WordMask({ children }: { children: ReactNode }) {
  return (
    <span className={WORD_MASK_CLASS}>
      <span className="js-s-word inline-block">{children}</span>
    </span>
  );
}

/* Splits plain text into masked words. Spaces stay outside the masks so the
   text still wraps at word boundaries. `suffix` (for example an accent full stop)
   joins the last word's mask, so it reveals with that word. */
export function SplitWords({ text, suffix }: { text: string; suffix?: ReactNode }) {
  const words = text.split(" ");
  return (
    <>
      {words.map((word, index) => {
        const last = index === words.length - 1;
        return (
          <Fragment key={`${index}-${word}`}>
            <WordMask>
              {word}
              {last ? suffix : null}
            </WordMask>
            {last ? null : " "}
          </Fragment>
        );
      })}
    </>
  );
}
