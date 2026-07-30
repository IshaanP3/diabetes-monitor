export interface NumericParseResult {
  value?: number;
  error?: string;
}

export function parseLocalizedPositiveNumber(raw: string): NumericParseResult {
  const trimmed = raw.trim();
  if (!trimmed) return { error: 'Enter a value.' };
  if (!/^\d+(?:[.,]\d+)?$/.test(trimmed)) {
    return { error: 'Use digits with at most one decimal separator.' };
  }

  const value = Number(trimmed.replace(',', '.'));
  if (!Number.isFinite(value) || value <= 0) {
    return { error: 'Enter a number greater than zero.' };
  }
  return { value };
}

export function requiredText(raw: string, label: string): string | undefined {
  return raw.trim() ? undefined : `Enter ${label.toLowerCase()}.`;
}
