import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { appConfig } from './app.config';

describe('appConfig', () => {
  it('AC-1.8: con los providers de la app, abrir la página pide GET /api/tasks sin credenciales', async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [...appConfig.providers, provideHttpClientTesting()],
    }).compileComponents();
    const http = TestBed.inject(HttpTestingController);

    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const request = http.expectOne({ method: 'GET', url: '/api/tasks' });
    expect(request.request.headers.has('Authorization')).toBe(false);
    expect(request.request.withCredentials).toBe(false);
    request.flush([]);
    http.verify();
  });
});
