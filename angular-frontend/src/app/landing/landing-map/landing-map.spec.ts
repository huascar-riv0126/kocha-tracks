import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LandingMap } from './landing-map';
import { getTranslocoTestingModule } from '../../testing/stubs';

describe('LandingMap', () => {
  let component: LandingMap;
  let fixture: ComponentFixture<LandingMap>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LandingMap, getTranslocoTestingModule()],
    }).compileComponents();

    fixture = TestBed.createComponent(LandingMap);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should embed the interactive map', () => {
    const map = fixture.nativeElement.querySelector('app-map-view');
    expect(map).toBeTruthy();
  });
});
