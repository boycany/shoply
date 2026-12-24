/**
 * Opens a modal dialog, after noting whether the page has a scrollbar that takes up room. The
 * page cannot scroll behind the dialog, so that scrollbar goes away; styles.css then keeps its
 * room. Scrollbars that float over the page (e.g. on phones) take none.
 */
export function showModal(dialog: HTMLDialogElement): void {
  const page = document.documentElement;
  page.classList.toggle('has-scrollbar', window.innerWidth > page.clientWidth);
  dialog.showModal();
}
