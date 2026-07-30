import { parseLocalizedPositiveNumber } from '@/domain/validation';

describe('localized numeric validation', () => {
  it('accepts Indonesian decimal commas', () => {
    expect(parseLocalizedPositiveNumber('6,5')).toEqual({ value: 6.5 });
  });

  it.each(['', '1.2.3', '1,2,3', '-5', 'five'])('rejects invalid input %s', (input) => {
    expect(parseLocalizedPositiveNumber(input).error).toBeTruthy();
  });
});
