/** Departure gates at DEL Terminal 3 used by this service. There is no gate 13. */
export const GATES = ['10', '11', '12', '14', '15', '16', '17', '18'] as const;

export function isKnownGate(gate: string): boolean {
  return (GATES as readonly string[]).includes(gate);
}
