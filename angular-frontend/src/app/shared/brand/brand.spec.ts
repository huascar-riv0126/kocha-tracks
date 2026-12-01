import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BrandComponent } from './brand';
import { ActivatedRoute } from '@angular/router';
import { getTranslocoTestingModule } from '@testutils/stubs';

describe('BrandComponent', () => {
  let component: BrandComponent;
  let fixture: ComponentFixture<BrandComponent>;

beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BrandComponent, getTranslocoTestingModule({ es: { brand: 'Kocha Tracks' } })],
      providers: [{ provide: ActivatedRoute, useValue: {} }],
    }).compileComponents();

    fixture = TestBed.createComponent(BrandComponent);
    component = fixture.componentInstance;
   
  });

  it('debería crearse correctamente', () => {
    expect(component).toBeTruthy();
  });

  it('debería aplicar clases de texto oscuro cuando la variante es "light"', () => {
    component.variant = 'light';
    fixture.detectChanges();
    const textElement = fixture.nativeElement.querySelector('span');
    expect(textElement.classList).toContain('text-[var(--color-txt-primary)]');
  });

  it('debería aplicar clases de texto blanco cuando la variante es "dark"', () => {
    component.variant = 'dark';
    fixture.detectChanges();
    const textElement = fixture.nativeElement.querySelector('span');
    expect(textElement.classList).toContain('text-[var(--color-on-dark)]');
  });

  it('no debería mostrar el texto cuando la variante es "logo-only"', () => {
    component.variant = 'logo-only';
    fixture.detectChanges();
    const textElement = fixture.nativeElement.querySelector('span');
    expect(textElement).toBeNull();
  });

  it('debería renderizarse como un enlace <a> cuando isClickable es true', () => {
    component.isClickable = true;
    fixture.detectChanges();
    const linkElement = fixture.nativeElement.querySelector('a');
    expect(linkElement).toBeTruthy();
  });

  it('debería renderizarse como un <div> estático cuando isClickable es false', () => {
    component.isClickable = false;
    fixture.detectChanges();
    const divElement = fixture.nativeElement.querySelector('div.pointer-events-none');
    expect(divElement).toBeTruthy();
  });

  it('debería apuntar el enlace a la ruta de inicio "/" cuando isClickable es true', () => {
    component.isClickable = true;
    fixture.detectChanges();
    const linkElement: HTMLAnchorElement = fixture.nativeElement.querySelector('a');
    expect(linkElement).toBeTruthy();
    expect(linkElement.getAttribute('href')).toBe('/');
  });

  it('no debería renderizar ninguna etiqueta <a> cuando isClickable es false', () => {
    component.isClickable = false;
    fixture.detectChanges();
    const linkElement = fixture.nativeElement.querySelector('a');
    expect(linkElement).toBeNull();
  });
});
