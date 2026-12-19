import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva("", {
  variants: {
    variant: {
      underline:
        "group inline-flex cursor-pointer items-center justify-center gap-2 p-[10px] text-center text-[18px] leading-[26px] font-bold tracking-[-0.02em] whitespace-nowrap text-black uppercase underline decoration-[#20e7b7] decoration-2 underline-offset-[6px] transition-opacity duration-[0.25s] ease-[var(--ease-soft)] hover:opacity-80 lg:text-[20px] lg:leading-[28px]",
      nav: "pointer-events-auto -my-1 min-h-11 items-center p-2.5 text-[16px] leading-none font-bold tracking-[-0.02em] uppercase underline decoration-[#20e7b7] decoration-2 underline-offset-[5px]",
      ink:
        "inline-flex items-center justify-center gap-3 rounded-full bg-black px-7 py-4 text-[16px] leading-none font-bold tracking-[-0.02em] whitespace-nowrap text-white uppercase transition-colors duration-300 hover:bg-accent-muted hover:text-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black lg:px-9 lg:py-5 lg:text-[18px]",
      solid:
        "inline-flex items-center justify-center gap-3 rounded-full bg-white px-7 py-4 text-[15px] leading-none font-bold tracking-[-0.02em] text-black uppercase transition-colors duration-300 hover:bg-accent-muted focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white",
      outline:
        "inline-flex items-center justify-center rounded-full border border-white/40 px-7 py-4 text-[15px] leading-none font-medium tracking-[-0.02em] text-white transition-colors duration-300 hover:border-white hover:bg-white hover:text-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white",
    },
  },
  defaultVariants: {
    variant: "underline",
  },
});

type ButtonVariant = VariantProps<typeof buttonVariants>["variant"];

type Shared = {
  variant?: ButtonVariant;
  className?: string;
  children: ReactNode;
};

type ButtonProps = Shared &
  (
    | ({ href: string } & Omit<ComponentProps<"a">, "href" | "className" | "children">)
    | ({ href?: undefined } & Omit<ComponentProps<"button">, "className" | "children">)
  );

export function Button({ variant, className, children, ...props }: ButtonProps) {
  const classes = cn(buttonVariants({ variant }), className);

  if ("href" in props && props.href) {
    return (
      <a className={classes} {...props}>
        {children}
      </a>
    );
  }

  const buttonProps = props as Omit<ComponentProps<"button">, "className" | "children">;
  return (
    <button type={buttonProps.type ?? "button"} className={classes} {...buttonProps}>
      {children}
    </button>
  );
}
