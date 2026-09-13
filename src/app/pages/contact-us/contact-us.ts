import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { HelpHub } from '../../shared/help-hub/help-hub';

// Contact Us — premium reach-out page inside the shared HelpHub: a validated
// contact form, brand contact details (email + address, no phone by request),
// and an embedded Google Map of the Dhaka office.
//
// NOTE: there's no backend/contact email endpoint wired yet, so submit shows a
// success state locally. When the backend (or an EmailJS "contact" template) is
// ready, POST the `form` payload in submit() and gate `sent` on the response.
@Component({
  selector: 'nti-contact-us',
  imports: [FormsModule, NzIconModule, HelpHub],
  templateUrl: './contact-us.html',
  styleUrl: './contact-us.less',
})
export class ContactUs {
  form = { name: '', email: '', subject: '', message: '' };
  sent = signal(false);
  submitting = signal(false);

  submit(valid: boolean): void {
    if (!valid || this.submitting()) return;
    this.submitting.set(true);

    // Placeholder for the real send. Simulate a brief network round-trip so the
    // button's loading state reads naturally, then show the thank-you panel.
    setTimeout(() => {
      this.submitting.set(false);
      this.sent.set(true);
    }, 600);
  }

  resetForm(): void {
    this.form = { name: '', email: '', subject: '', message: '' };
    this.sent.set(false);
  }
}
