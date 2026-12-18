export function check(mod) {
  if (mod.signupResult(422).ok !== false) {
    throw new Error("A 422 from signup was treated as success.");
  }
  if (mod.signupResult(200).ok !== true) {
    throw new Error("A 200 from signup was treated as failure.");
  }
}
