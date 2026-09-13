import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';

interface JourneyStep {
  year: string;
  title: string;
  text: string;
}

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
  journey: JourneyStep[] = [
    {
      year: '2019',
      title: 'The Beginning',
      text: 'Citrus began in 2019, starting with handcrafted sarees made from premium fabrics and detailed embroidery work. What set us apart from the start was simple: real craftsmanship, honest quality, and pieces made with care rather than mass-produced on a line.',
    },
    {
      year: '2021',
      title: 'Our First Outlet',
      text: 'As demand grew and more people discovered what made Citrus different, we opened our first physical outlet in 2021 — giving customers a place to see, touch, and experience our handcrafted pieces in person, alongside our growing online presence.',
    },
    {
      year: 'Today',
      title: 'A Multi-Category Brand',
      text: "Citrus has expanded well beyond sarees. Our catalog now spans Women's fashion (sarees, abayas, three-piece and two-piece sets, kurtis, blouses, hijabs, scarves), Jewellery (traditional, handmade, and resin pieces), Accessories, Home & Living, Gifts, Men's wear, and Kids' wear — all rooted in the same handcrafted philosophy we started with.",
    },
    {
      year: "What's Next",
      title: 'Growing Closer to You',
      text: "We're actively working on opening new outlets across Bangladesh — coming soon — to bring the Citrus experience closer to more customers, alongside continued growth of our online storefront to better serve customers across the country and the diaspora abroad.",
    },
  ];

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
      text: 'From our home base in Dhaka, we now serve customers across Bangladesh and ship internationally to the diaspora and global customers who want a piece of home, wherever they are.',
    },
  ];

  values: ValueItem[] = [
    { title: 'Craftsmanship', text: 'We prioritize handwork and quality finishing over mass production.' },
    { title: 'Personalization', text: 'Many of our pieces can be customized to fit your measurements, style, and occasion.' },
    { title: 'Authenticity', text: 'We work with genuine materials and honest product descriptions, so what you see is close to what you get.' },
    { title: 'Customer Care', text: 'From your first message to the day your order arrives, we aim to make the experience smooth, honest, and personal.' },
  ];
}
