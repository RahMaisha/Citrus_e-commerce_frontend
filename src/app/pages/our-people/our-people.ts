import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';

// Our People — founder-focused editorial page. Centred on Hasina Mukta
// (Founder & CEO): a large portrait, her bio, a vision pull-quote, and the
// National Youth Award highlight. Image expected at public/hasina_mukta.jpg.
@Component({
  selector: 'nti-our-people',
  imports: [RouterLink, NzIconModule],
  templateUrl: './our-people.html',
  styleUrl: './our-people.less',
})
export class OurPeople {}
