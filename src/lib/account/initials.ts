/** The letters in the avatar. */
export function initialsOf(name: string, email: string) {
  const words = name.split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? words[0].charAt(0) + words[words.length - 1].charAt(0) : (name || email).charAt(0);
  return letters.toUpperCase();
}
