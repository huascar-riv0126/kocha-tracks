import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LoadingSkeleton } from './loading-skeleton';

describe('LoadingSkeleton', () => {
  let fixture: ComponentFixture<LoadingSkeleton>;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [LoadingSkeleton] });
    fixture = TestBed.createComponent(LoadingSkeleton);
    await fixture.whenStable();
  });

  it('renders the decorative placeholder hidden from assistive tech', async () => {
    const placeholder = fixture.nativeElement.querySelector('.skeleton');
    expect(placeholder).not.toBeNull();
    expect(placeholder.getAttribute('aria-hidden')).toBe('true');
  });

  it('exposes an indeterminate native progress with an accessible label', async () => {
    fixture.componentRef.setInput('label', 'Cargando fuentes…');
    await fixture.whenStable();

    const progress: HTMLProgressElement = fixture.nativeElement.querySelector('progress');
    expect(progress).not.toBeNull();
    expect(progress.hasAttribute('value')).toBe(false);
    expect(progress.getAttribute('aria-label')).toBe('Cargando fuentes…');
  });

  it('renders the requested number of lines and the card media block', async () => {
    fixture.componentRef.setInput('variant', 'card');
    fixture.componentRef.setInput('lines', 4);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelectorAll('.skeleton__line')).toHaveLength(4);
    expect(fixture.nativeElement.querySelector('.skeleton__media')).not.toBeNull();
  });
});
