import { Component } from '@angular/core';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { HelpHub } from '../../shared/help-hub/help-hub';

// Exchange, Return & Refund Policy — static content page, wrapped in the
// shared HelpHub (cross-page sidebar + serif title).
@Component({
  selector: 'nti-return-policy',
  imports: [NzIconModule, HelpHub],
  templateUrl: './return-policy.html',
  styleUrl: './return-policy.less',
})
export class ReturnPolicy {}
