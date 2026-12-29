export function teach(message: string, next: string, example?: string): string {
  const lines = [message, `Next: ${next}`];
  if (example) {
    lines.push(`Example: ${example}`);
  }
  return lines.join('\n');
}
