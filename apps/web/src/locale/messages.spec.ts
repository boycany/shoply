import en from './messages.en.json';
import source from './messages.json';

/** The placeholders of a message, e.g. {$INTERPOLATION} and, inside a plural, {INTERPOLATION}. */
function placeholders(message: string): string[] {
  return [...new Set(message.match(/\{\$?[A-Z_0-9]+\}|\{\$\w+\}/g) ?? [])].sort();
}

// The build reports a missing translation; these are the mistakes it lets through.
describe('messages.en.json', () => {
  const sourceMessages: Record<string, string> = source.translations;
  const translations: Record<string, string> = en.translations;

  it('has the same messages as the source', () => {
    expect(Object.keys(translations).sort()).toEqual(Object.keys(sourceMessages).sort());
  });

  it.each(Object.keys(translations))('keeps the placeholders of %s', (id) => {
    expect(placeholders(translations[id])).toEqual(placeholders(sourceMessages[id] ?? ''));
  });

  it('has no Chinese text left', () => {
    const untranslated = Object.entries(translations).filter(([, text]) =>
      /\p{Script=Han}/u.test(text),
    );
    expect(untranslated).toEqual([]);
  });
});
