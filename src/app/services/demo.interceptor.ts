import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { throwError } from 'rxjs';
import { environment } from '../../environments/environment';

/**
 * The hosted demo has no backend. Fail API calls here, before they leave the
 * browser, so the services use the bundled sample data and nothing typed into a
 * form is ever sent anywhere.
 */
export const demoInterceptor: HttpInterceptorFn = (req, next) =>
  environment.demo && req.url.startsWith(environment.apiUrl)
    ? throwError(() => new HttpErrorResponse({ status: 0, url: req.url }))
    : next(req);
