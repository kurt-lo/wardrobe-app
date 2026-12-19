/** 'in_laundry' -> 'In laundry'. Display text for the fixed vocabularies. */
export function labelOf(value: string): string {
  const text = value.replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}
