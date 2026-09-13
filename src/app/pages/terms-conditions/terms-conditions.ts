import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { HelpHub } from '../../shared/help-hub/help-hub';

// Terms & Conditions — static content page (doc: footer "Legal" group).
// Wrapped in the shared HelpHub (cross-page sidebar + serif title). Body uses
// the lettered-section + roman-subsection styles from shared/legal-doc.less.
@Component({
  selector: 'nti-terms-conditions',
  imports: [RouterLink, NzIconModule, HelpHub],
  templateUrl: './terms-conditions.html',
  styleUrl: './terms-conditions.less',
})
export class TermsConditions {}
