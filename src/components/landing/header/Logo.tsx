type LogoProps = {
  className?: string;
  /** "onDark" is the white wordmark, for black surfaces such as the open menu. */
  tone?: "onLight" | "onDark";
};

const SRC = {
  onLight: "/logos/bugbutton-logo.svg",
  onDark: "/logos/bugbutton-logo-dark.svg",
} as const;

export function Logo({ className = "", tone = "onLight" }: LogoProps) {
  return <img src={SRC[tone]} alt="BugButton" className={className} />;
}
