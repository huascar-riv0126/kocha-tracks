import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { LandingMap } from './landing-map';
import { getTranslocoTestingModule } from '../../testing/stubs';

describe('LandingMap', () => {
  let component: LandingMap;
  let fixture: ComponentFixture<LandingMap>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LandingMap, getTranslocoTestingModule()],
      providers: [
        { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({})) } },
      ],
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
