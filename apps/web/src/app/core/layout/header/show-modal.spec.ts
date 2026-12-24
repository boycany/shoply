import { showModal } from './show-modal';

describe('showModal', () => {
  const page = document.documentElement;

  /** jsdom has no layout, so the width of the page without its scrollbar is made up. */
  function openWithPageWidth(clientWidth: number): HTMLDialogElement {
    vi.spyOn(page, 'clientWidth', 'get').mockReturnValue(clientWidth);
    const dialog = document.createElement('dialog');
    showModal(dialog);
    return dialog;
  }

  afterEach(() => {
    vi.restoreAllMocks();
    page.classList.remove('has-scrollbar');
  });

  it('opens the dialog', () => {
    expect(openWithPageWidth(window.innerWidth).open).toBe(true);
  });

  it('marks a page whose scrollbar takes up room', () => {
    openWithPageWidth(window.innerWidth - 15);

    expect(page.classList).toContain('has-scrollbar');
  });

  it('removes the mark on a page without one', () => {
    openWithPageWidth(window.innerWidth - 15);
    openWithPageWidth(window.innerWidth);

    expect(page.classList).not.toContain('has-scrollbar');
  });
});
