export function joinUrl({ origin, pathname }: { origin: string; pathname: string }, code: string) {
  return `${origin}${pathname}#/r/${code}`;
}
