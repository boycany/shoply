import { TestBed } from '@angular/core/testing';
import { Meta } from '@angular/platform-browser';

import { provideSiteDescription } from './site-description';

describe('provideSiteDescription', () => {
  it('describes the site for search engines', () => {
    TestBed.configureTestingModule({ providers: [provideSiteDescription()] });

    expect(TestBed.inject(Meta).getTag('name="description"')?.content).toBe(
      '在 Shoply 選購 3C 家電、美妝保養與居家生活用品。',
    );
  });
});
