import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';

interface Feature {
  icon: string;
  title: string;
  text: string;
}

interface ValueItem {
  title: string;
  text: string;
}

// About Us — brand story page (doc: footer "Who We Are" group). Timeline +
// vision/mission + feature grid + values + awards, a common structure for
// boutique/lifestyle brand About pages.
@Component({
  selector: 'nti-about-us',
  imports: [RouterLink, NzIconModule],
  templateUrl: './about-us.html',
  styleUrl: './about-us.less',
})
export class AboutUs {
  features: Feature[] = [
    {
      icon: 'scissor',
      title: 'Handcrafted, Not Mass-Produced',
      text: "Every piece we create involves real craftsmanship — hand embroidery, careful material selection, and finishing that a factory line simply can't replicate. Small variations in texture or stitching aren't flaws; they're proof that a real artisan made your piece by hand.",
    },
    {
      icon: 'gift',
      title: 'A Wide Range, One Philosophy',
      text: "Whether it's a saree for a wedding, a piece of traditional jewellery, a handmade gift, or a décor item for your home, everything we offer is guided by the same standard: genuine craftsmanship over shortcuts.",
    },
    {
      icon: 'smile',
      title: 'Customization at the Core',
      text: 'Many of our products — from made-to-measure sarees and abayas to personalized jewellery and gifts — can be customized to fit your preferences, not just a standard size chart.',
    },
    {
      icon: 'global',
      title: 'Rooted in Bangladesh, Reaching the World',
      text: 'Designed around Bangladeshi craft traditions, for shoppers at home and abroad.',
    },
  ];

  values: ValueItem[] = [
    { title: 'Craftsmanship', text: 'We prioritize handwork and quality finishing over mass production.' },
    { title: 'Personalization', text: 'Many of our pieces can be customized to fit your measurements, style, and occasion.' },
    { title: 'Authenticity', text: 'We work with genuine materials and honest product descriptions, so what you see is close to what you get.' },
    { title: 'Customer Care', text: 'From your first message to the day your order arrives, we aim to make the experience smooth, honest, and personal.' },
  ];
}
