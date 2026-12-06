import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { AppComponent } from './app.component';
import { AuthService } from './services/auth.service';

describe('AppComponent', () => {
  let authServiceMock: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    authServiceMock = jasmine.createSpyObj<AuthService>('AuthService',  [
      'isLoggedIn',
      'getUsername',
      'getEmail',
      'login',
      'logout',
    ]);
    authServiceMock.isLoggedIn.and.returnValue(true);
    authServiceMock.getUsername.and.returnValue('testuser');
    authServiceMock.getEmail.and.returnValue('test@example.com');

    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceMock },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render the page title', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const title = fixture.nativeElement.querySelector('h1');
    expect(title?.textContent).toContain('Réservez votre place');
  });

  it('should ask for at least one seat before booking', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    await fixture.componentInstance.book();
    expect(fixture.componentInstance.errorMessage).toBe(
      'Veuillez sélectionner au moins un siège.',
    );
  });

  it('should ask the user to log in before booking', async () => {
    authServiceMock.isLoggedIn.and.returnValue(false);
    const fixture = TestBed.createComponent(AppComponent);
    await fixture.componentInstance.book();
    expect(fixture.componentInstance.errorMessage).toBe(
      'Veuillez vous connecter avant de réserver.',
    );
  });
});