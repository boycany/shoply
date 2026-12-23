/**
 * Global test setup, run before every spec file (angular.json → test → setupFiles).
 *
 * jsdom has the <dialog> element but not its methods. This stands in for the parts the app
 * uses: showModal() and close() toggle `open`, and close() fires the `close` event like a
 * browser does. Focus moving into the dialog, the backdrop and inert content are not modelled.
 */
if (typeof HTMLDialogElement.prototype.showModal !== 'function') {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement): void {
    this.open = true;
  };
}

if (typeof HTMLDialogElement.prototype.close !== 'function') {
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement): void {
    if (!this.open) {
      return;
    }
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
}
