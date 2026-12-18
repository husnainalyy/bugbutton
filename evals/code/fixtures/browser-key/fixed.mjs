export function charge() {
  const key = process.env.OPENAI_API_KEY;
  return { via: "server", hasKey: Boolean(key) };
}
