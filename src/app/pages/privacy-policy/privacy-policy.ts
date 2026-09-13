import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { HelpHub } from '../../shared/help-hub/help-hub';

// Privacy Policy — static content page, wrapped in the shared HelpHub.
@Component({
  selector: 'nti-privacy-policy',
  imports: [RouterLink, NzIconModule, HelpHub],
  templateUrl: './privacy-policy.html',
  styleUrl: './privacy-policy.less',
})
export class PrivacyPolicy {}
