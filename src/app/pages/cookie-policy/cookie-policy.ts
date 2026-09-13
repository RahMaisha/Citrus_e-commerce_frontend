import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { HelpHub } from '../../shared/help-hub/help-hub';

// Cookie Policy — static content page, wrapped in the shared HelpHub.
@Component({
  selector: 'nti-cookie-policy',
  imports: [RouterLink, NzIconModule, HelpHub],
  templateUrl: './cookie-policy.html',
  styleUrl: './cookie-policy.less',
})
export class CookiePolicy {}
