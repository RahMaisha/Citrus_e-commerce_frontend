import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { HelpHub } from '../../shared/help-hub/help-hub';

// Generic stand-in for footer/content pages that don't have real copy yet
// (VAT, Trading License, Sitemap, How to Order, etc.). Renders inside the
// shared HelpHub so even unfinished pages show the full sidebar hub. Title
// comes from route `data`. Swap a route's component to a real page (see
// ReturnPolicy) as soon as its content is ready.
@Component({
  selector: 'nti-page-placeholder',
  imports: [RouterLink, NzIconModule, HelpHub],
  templateUrl: './page-placeholder.html',
  styleUrl: './page-placeholder.less',
})
export class PagePlaceholder {
  private route = inject(ActivatedRoute);
  title: string = this.route.snapshot.data['title'] ?? 'Coming Soon';
}
