// True only for a path inside this site, such as "/goals/123". Used before
// navigating to a link that came from data (a notification, a ?next=
// parameter), so a crafted value can't send the user to another website
// ("//evil.example" and "/\evil.example" are both read by browsers as
// another host) or run code ("javascript:...").
export function isSafeAppPath(path: unknown): path is string {
  return (
    typeof path === "string" &&
    path.startsWith("/") &&
    !path.startsWith("//") &&
    !path.startsWith("/\\") &&
    // Control characters and spaces are ignored by URL parsers in places,
    // which is how "/\t/evil.example" sneaks past naive checks.
    !/[\u0000- \u007F]/.test(path)
  );
}
