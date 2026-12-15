import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { SourcesSuggestions } from './sources-suggestions';
import { SuggestionForm } from './suggestion-form/suggestion-form';
import { getTranslocoTestingModule } from '@testutils/stubs';

describe('SourcesSuggestions', () => {
  let component: SourcesSuggestions;
  let fixture: ComponentFixture<SourcesSuggestions>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SourcesSuggestions, getTranslocoTestingModule()],
    }).compileComponents();

    fixture = TestBed.createComponent(SourcesSuggestions);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the app-suggestion-form component', () => {
    const formSection = fixture.debugElement.query(By.directive(SuggestionForm));
    expect(formSection).toBeTruthy();
  });
});
