/** Pulls the two values out of a Playwright or Vitest failure message. */
export function expectedAndGot(message: string) {
  const plain = message.replace(/\u001b\[[0-9;]*m/g, '');
  const read = (label: string) => new RegExp(`^\\s*${label}:?\\s+"?(.+?)"?\\s*$`, 'm').exec(plain)?.[1];
  return { expected: read('Expected'), got: read('Received') };
}
