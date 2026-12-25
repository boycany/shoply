import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NearViewport } from './near-viewport';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NearViewport],
  selector: 'app-test-host',
  template: '<div (appNearViewport)="near()"></div>',
})
class TestHost {
  readonly near = vi.fn();
}

describe('NearViewport', () => {
  let fixture: ComponentFixture<TestHost>;
  const disconnect = vi.fn();
  let report: (isIntersecting: boolean) => void;

  beforeEach(() => {
    disconnect.mockReset();
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
          report = (isIntersecting) => callback([{ isIntersecting }]);
        }
        observe = vi.fn();
        disconnect = disconnect;
      },
    );
    fixture = TestBed.createComponent(TestHost);
    fixture.autoDetectChanges();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('tells once when the element comes near', () => {
    report(false);
    expect(fixture.componentInstance.near).not.toHaveBeenCalled();

    report(true);
    expect(fixture.componentInstance.near).toHaveBeenCalledOnce();
    expect(disconnect).toHaveBeenCalled();
  });

  it('stops watching when the element is removed', () => {
    fixture.destroy();

    expect(disconnect).toHaveBeenCalled();
  });
});
