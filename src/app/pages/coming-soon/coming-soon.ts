import { Component, Input } from '@angular/core';
import {NzCardComponent} from 'ng-zorro-antd/card';

@Component({
  selector: 'nti-coming-soon',
  imports: [
    NzCardComponent
  ],
  templateUrl: './coming-soon.html',
  styleUrl: './coming-soon.css'
})
export class ComingSoon {
  @Input() categoryName?: string;
}
