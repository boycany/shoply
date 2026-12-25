import { homeLinkCommands } from './home-link';

describe('homeLinkCommands', () => {
  it.each([
    ['category', ['/categories', 'x']],
    ['product', ['/products', 'x']],
  ] as const)('knows the page of a %s', (target, commands) => {
    expect(homeLinkCommands({ label: '看更多', target, targetId: 'x' })).toEqual(commands);
  });
});
