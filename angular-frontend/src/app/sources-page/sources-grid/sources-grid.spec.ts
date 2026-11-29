import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { By } from '@angular/platform-browser';
import { Observable, Subject, of, throwError } from 'rxjs';
import { SourcesGrid } from './sources-grid';
import { SourceCard } from './source-card/source-card';
import { LoadingSkeleton } from '../../shared/loading-skeleton/loading-skeleton';
import { SourcesService } from '../sources-service';
import { NETWORK_ERROR_MESSAGE } from '../../core/api/api-error.model';
import { StringsService } from '../../core/strings/strings-service/strings-service';
import { Source } from '../source-model';
import { SourcesServiceStub, StringsServiceStub } from '@testutils/stubs';

const mockSources: Source[] = [
  { id: 1, name: 'Source One', url: 'https://one.example.com', description: 'First source' },
  { id: 2, name: 'Source Two', url: 'https://two.example.com', description: 'Second source' },
];

describe('SourcesGrid', () => {
  let fixture: ComponentFixture<SourcesGrid>;

  async function setup(
    sources$: Observable<Source[]>,
    options: { waitForStable?: boolean } = {},
  ): Promise<ComponentFixture<SourcesGrid>> {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [SourcesGrid],
      providers: [
        { provide: SourcesService, useClass: SourcesServiceStub },
        { provide: StringsService, useClass: StringsServiceStub },
      ],
    }).compileComponents();

    const sourcesServiceStub = TestBed.inject(SourcesService) as unknown as SourcesServiceStub;
    sourcesServiceStub.getSources.mockReturnValue(sources$);

    const created = TestBed.createComponent(SourcesGrid);
    if (options.waitForStable !== false) {
      await created.whenStable();
    }
    return created;
  }

  beforeEach(async () => {
    fixture = await setup(of(mockSources));
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render one source-card per source', () => {
    const cards = fixture.debugElement.queryAll(By.directive(SourceCard));
    expect(cards.length).toBe(mockSources.length);
  });

  it('should show skeletons while sources are loading', async () => {
    const pendingSources = new Subject<Source[]>();
    const loadingFixture = await setup(pendingSources.asObservable());

    expect(
      loadingFixture.nativeElement.querySelector('[data-testid="sources-grid-skeleton"]'),
    ).toBeTruthy();
    expect(loadingFixture.debugElement.queryAll(By.directive(LoadingSkeleton))).toHaveLength(3);
    expect(loadingFixture.debugElement.queryAll(By.directive(SourceCard))).toHaveLength(0);
    expect(
      loadingFixture.nativeElement.querySelector('[data-testid="sources-grid-empty"]'),
    ).toBeNull();
  });

  it('should show the sources empty message when the response has no sources', async () => {
    const emptyFixture = await setup(of([]));

    expect(
      emptyFixture.nativeElement.querySelector('[data-testid="sources-grid-empty"]')?.textContent?.trim(),
    ).toBe('sources.empty');
    expect(
      emptyFixture.nativeElement.querySelector('[data-testid="sources-grid-skeleton"]'),
    ).toBeNull();
  });

  it('should stop the skeleton and show the network error when the request fails', async () => {
    const errorFixture = await setup(
      throwError(() => ({ status: 0, message: NETWORK_ERROR_MESSAGE })),
    );

    expect(
      errorFixture.nativeElement.querySelector('[data-testid="sources-grid-error"]')?.textContent?.trim(),
    ).toBe('common.error.network');
    expect(
      errorFixture.nativeElement.querySelector('[data-testid="sources-grid-skeleton"]'),
    ).toBeNull();
    expect(
      errorFixture.nativeElement.querySelector('[data-testid="sources-grid-empty"]'),
    ).toBeNull();
  });

  it('should show the specific error for HTTP 429 instead of the generic one', async () => {
    const errorFixture = await setup(
      throwError(() => ({ status: 429, message: 'Demasiadas peticiones' })),
    );

    expect(
      errorFixture.nativeElement.querySelector('[data-testid="sources-grid-error"]')?.textContent?.trim(),
    ).toBe('common.error.429');
    expect(errorFixture.nativeElement.textContent).not.toContain('common.error.network');
  });

  it('should show the network error when the request never responds', async () => {
    vi.useFakeTimers();
    try {
      const pendingSources = new Subject<Source[]>();
      const slowFixture = await setup(pendingSources.asObservable(), {
        waitForStable: false,
      });
      slowFixture.detectChanges();

      expect(
        slowFixture.nativeElement.querySelector('[data-testid="sources-grid-skeleton"]'),
      ).toBeTruthy();

      vi.advanceTimersByTime(15_000);
      slowFixture.detectChanges();

      expect(
        slowFixture.nativeElement.querySelector('[data-testid="sources-grid-error"]')?.textContent?.trim(),
      ).toBe('common.error.network');
      expect(
        slowFixture.nativeElement.querySelector('[data-testid="sources-grid-skeleton"]'),
      ).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
