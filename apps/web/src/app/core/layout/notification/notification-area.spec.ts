import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NOTIFICATION_DURATION, NotificationStore } from '../../../stores/notification.store';
import { NotificationArea } from './notification-area';

describe('NotificationArea', () => {
  let fixture: ComponentFixture<NotificationArea>;
  let host: HTMLElement;
  let store: InstanceType<typeof NotificationStore>;

  beforeEach(() => {
    vi.useFakeTimers();
    store = TestBed.inject(NotificationStore);
    fixture = TestBed.createComponent(NotificationArea);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  afterEach(() => vi.useRealTimers());

  function region(role: 'status' | 'alert'): HTMLElement {
    return host.querySelector(`[role="${role}"]`) as HTMLElement;
  }

  function show(kind: 'info' | 'error', text: string): void {
    store.show(kind, text);
    fixture.detectChanges();
  }

  it('has both live regions before there is anything to announce', () => {
    expect(region('status').textContent?.trim()).toBe('');
    expect(region('alert').textContent?.trim()).toBe('');
  });

  it('puts information in the status, and errors in the alert', () => {
    show('info', '已加入');
    expect(region('status').textContent).toContain('已加入');

    show('error', '失敗');
    expect(region('alert').textContent).toContain('失敗');
    expect(region('status').textContent?.trim()).toBe('');
  });

  it('makes a new element for the same text, so it is announced again', () => {
    show('info', '已加入');
    const first = region('status').querySelector('p');

    show('info', '已加入');

    expect(region('status').querySelector('p')).not.toBe(first);
  });

  it('closes from its button', () => {
    show('info', '已加入');

    host.querySelector<HTMLButtonElement>('button[aria-label="關閉通知"]')?.click();
    fixture.detectChanges();

    expect(host.querySelector('p')).toBeNull();
  });

  it('stays while the pointer is on it', () => {
    show('info', '已加入');

    const notification = region('status').firstElementChild as HTMLElement;
    notification.dispatchEvent(new MouseEvent('mouseenter'));
    vi.advanceTimersByTime(NOTIFICATION_DURATION.info * 2);
    expect(store.current()).not.toBeNull();

    notification.dispatchEvent(new MouseEvent('mouseleave'));
    vi.advanceTimersByTime(NOTIFICATION_DURATION.info);
    expect(store.current()).toBeNull();
  });
});
