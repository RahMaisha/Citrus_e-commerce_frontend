import { Component, OnInit, inject, signal } from '@angular/core';
import {RouterLink} from '@angular/router';
import {FormsModule} from '@angular/forms';
import {NzIconDirective} from 'ng-zorro-antd/icon';
import {NzGridModule} from 'ng-zorro-antd/grid';
import {NzTagModule} from 'ng-zorro-antd/tag';
import {CategoryService} from '../../services/category.service';

@Component({
  selector: 'nti-footer',
  imports: [
    NzIconDirective,
    NzGridModule,
    NzTagModule,
    RouterLink,
    FormsModule
  ],
  templateUrl: './footer.html',
  styleUrl: './footer.less'
})
export class Footer implements OnInit {

  categoryService = inject(CategoryService);
  currentYear = new Date().getFullYear();

  // Newsletter signup — frontend-only for now; wire to POST /api/newsletter
  // (or an email provider) once the backend/list is ready.
  email = '';
  subscribed = signal(false);

  subscribe(): void {
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email.trim());
    if (!valid) return;
    this.subscribed.set(true);
  }

  // --- Mobile accordion (see footer.less @media max-width:560px) ----------
  // Collapsed by default; the click/class binding is harmless on desktop
  // since the CSS that actually hides content only applies at that
  // breakpoint, so the columns stay fully visible there regardless.
  private openFooterSections = new Set<string>();

  isFooterSectionOpen(key: string): boolean {
    return this.openFooterSections.has(key);
  }

  toggleFooterSection(key: string): void {
    if (this.openFooterSections.has(key)) {
      this.openFooterSections.delete(key);
    } else {
      this.openFooterSections.add(key);
    }
  }

  ngOnInit(): void {
    this.categoryService.loadCategoryTree();
  }
}
