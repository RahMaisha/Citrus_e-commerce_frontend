import { Component, Input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';

interface HubLink {
  label: string;
  path: string;
}

interface HubGroup {
  heading: string;
  links: HubLink[];
}

// Shared "help / info hub" chrome for every customer-care and legal page
// (Contact, Shipping, Returns, Terms, Privacy, FAQs, …). Renders the
// breadcrumb, the serif page title, and a persistent left sidebar that links
// across all these pages with the current one highlighted — the page's own
// body is projected via <ng-content>. Reference: Aarong / Soch policy hubs.
@Component({
  selector: 'nti-help-hub',
  imports: [RouterLink, RouterLinkActive, NzIconModule],
  templateUrl: './help-hub.html',
  styleUrl: './help-hub.less',
})
export class HelpHub {
  @Input() title = '';

  // 64 Bangladesh district outlines (public/districts/*.svg) used as a faint
  // per-page watermark. The district is picked deterministically from the page
  // title, so every page gets a different — but stable — map behind it.
  private districts = [
    'bagerhat','bandarban','barguna','barishal','bhola','bogura','brahmanbaria','chandpur',
    'chattogram','chuadanga','cox-s-bazar','cumilla','dhaka','dinajpur','faridpur','feni',
    'gaibandha','gazipur','gopalganj','habiganj','jamalpur','jashore','jhalokati','jhenaidah',
    'joypurhat','khagrachari','khulna','kishoreganj','kurigram','kushtia','lakshmipur','lalmonirhat',
    'madaripur','magura','manikganj','maulvibazar','meherpur','munshiganj','mymensingh','naogaon',
    'narail','narayanganj','narsingdi','natore','nawabganj','netrokona','nilphamari','noakhali',
    'pabna','panchagarh','patuakhali','pirojpur','rajbari','rajshahi','rangamati','rangpur',
    'satkhira','shariatpur','sherpur','sirajgonj','sunamganj','sylhet','tangail','thakurgaon',
  ];

  private hash(): number {
    let h = 0;
    for (const c of this.title) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return h;
  }

  // Bottom-right watermark district.
  get motifUrl(): string {
    return `url(districts/${this.districts[this.hash() % this.districts.length]}.svg)`;
  }

  // Top-right watermark — a different district so the two ends feel varied.
  get motifUrlTop(): string {
    const i = (this.hash() + 29) % this.districts.length;
    return `url(districts/${this.districts[i]}.svg)`;
  }

  nav: HubGroup[] = [
    {
      heading: 'Customer Care',
      links: [
        { label: 'Contact Us', path: '/contact-us' },
        { label: 'How to Order', path: '/how-to-order' },
        { label: 'Shipping & Delivery', path: '/shipping-delivery' },
        { label: 'Track Your Order', path: '/track-order' },
        { label: 'Return & Exchange', path: '/return-exchange-refund-policy' },
        { label: 'Rewards', path: '/rewards' },
        { label: 'FAQs', path: '/faqs' },
      ],
    },
    {
      heading: 'Legal',
      links: [
        { label: 'Terms & Conditions', path: '/terms-conditions' },
        { label: 'Privacy Policy', path: '/privacy-policy' },
        { label: 'Cookie Policy', path: '/cookie-policy' },
        { label: 'VAT Information', path: '/vat-information' },
        { label: 'Trading License', path: '/trading-license' },
        { label: 'Sitemap', path: '/sitemap' },
      ],
    },
  ];
}
