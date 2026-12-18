export function check(mod) {
  const result = mod.charge();
  if (result.via !== "server") {
    throw new Error("The model call still runs in the browser.");
  }
  if (result.key) {
    throw new Error("The key is still in the returned value.");
  }
}
