import { text, toLocalizedText } from './seed-text.js';

describe('toLocalizedText', () => {
  it('keeps text given in both languages', () => {
    expect(toLocalizedText(text('黑色', 'Black'), 'Test')).toEqual({
      'zh-Hant': '黑色',
      en: 'Black',
    });
  });

  it('uses a plain string for both languages', () => {
    expect(toLocalizedText('128GB', 'Test')).toEqual({ 'zh-Hant': '128GB', en: '128GB' });
  });

  it('throws when the English text is Chinese, so a translation cannot be forgotten', () => {
    expect(() => toLocalizedText('黑色', 'Test')).toThrow(/Test has Chinese text/);
  });

  it.each([text('', 'Black'), text('黑色', ' ')])('throws when a language is empty', (value) => {
    expect(() => toLocalizedText(value, 'Test')).toThrow(/Test has an empty translation/);
  });
});
