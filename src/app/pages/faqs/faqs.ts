import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { HelpHub } from '../../shared/help-hub/help-hub';

interface FaqItem {
  q: string;
  a: string;
}

interface FaqCategory {
  id: string;
  name: string;
  questions: FaqItem[];
}

// FAQs — custom accordion (not ng-zorro's nz-collapse) so the open/closed
// chevron + card styling matches the rest of the site's brand components
// rather than antd's default panel look. Grouped into 6 categories with a
// sticky pill nav for quick jumps, same interaction pattern as most modern
// e-commerce FAQ pages (e.g. category tabs + expand-in-place answers).
@Component({
  selector: 'nti-faqs',
  imports: [RouterLink, NzIconModule, HelpHub],
  templateUrl: './faqs.html',
  styleUrl: './faqs.less',
})
export class Faqs {
  categories: FaqCategory[] = [
    {
      id: 'ordering',
      name: 'Ordering',
      questions: [
        {
          q: 'Do I need an account to place an order?',
          a: "No, you can check out as a guest. That said, creating an account makes it easier to track your orders, save your delivery details, and view your order history for next time.",
        },
        {
          q: 'How do I know if my order was placed successfully?',
          a: "Once your order goes through, you'll get a confirmation message on your screen along with a confirmation email or SMS with your order ID. If you don't see it within a few minutes, check your spam folder or drop us a message and we'll confirm it for you.",
        },
        {
          q: 'Can I mix products from different categories in one order?',
          a: 'Yes, absolutely. You can add sarees, jewellery, accessories, gifts, or home décor items to the same cart and check out together in a single order.',
        },
        {
          q: 'Can I change or add items to my order after placing it?',
          a: "If your order hasn't been packed yet, we may be able to make changes. Contact our Customer Service as soon as possible with your order ID, and we'll do our best to accommodate the request.",
        },
        {
          q: 'Can I cancel my order?',
          a: "Yes, as long as it hasn't been processed or shipped yet. You'll need to reach out within 12 hours of placing the order. Once an order has moved to packing, dispatch, or production (for customized items), it usually can't be cancelled.",
        },
      ],
    },
    {
      id: 'products',
      name: 'Products & Craftsmanship',
      questions: [
        {
          q: 'Are Citrus products handmade?',
          a: 'Yes. Across our categories — sarees, abayas, jewellery, home décor, and gift items — our products are handcrafted or artisan-made with premium materials and detailed workmanship. Because each piece involves real handwork, you may notice small, natural variations in texture, embroidery, or finish — that\'s part of what makes it one of a kind.',
        },
        {
          q: 'Will the product look exactly like the photo?',
          a: 'We try our best to photograph and describe every item as accurately as possible, but colours can appear slightly different depending on your phone or laptop screen, lighting, and camera settings. If colour accuracy matters to you — especially for jewellery or fabric-based products — feel free to message us before ordering.',
        },
        {
          q: 'Do you offer customization?',
          a: 'Many of our products can be customized, including made-to-measure sarees and abayas, blouse stitching, personalized jewellery, and custom gift items. Customization options, where available, will be shown on the product page.',
        },
        {
          q: 'How do I take care of my product?',
          a: 'Care depends on the category — we recommend dry cleaning for embroidered and delicate fabrics, gentle handling for jewellery to avoid tarnishing, and dusting/indoor placement for handcrafted home décor. Specific care instructions are usually included with your product at delivery.',
        },
        {
          q: 'Do you restock sold-out items?',
          a: "Since many of our pieces are handcrafted in limited quantities, a sold-out item may not always come back in the exact same design. Our New Arrivals section is the best place to see what's currently available.",
        },
      ],
    },
    {
      id: 'payment',
      name: 'Payment',
      questions: [
        {
          q: 'What payment methods do you accept?',
          a: 'We accept mobile financial services (bKash, Nagad, Rocket), debit/credit cards (Visa, Mastercard, AMEX), bank transfer, and cash on delivery in select areas. Available options will be shown to you at checkout.',
        },
        {
          q: 'Is cash on delivery available for all products?',
          a: 'Cash on delivery is available for most domestic orders, though it may be excluded for certain high-value items, such as fine jewellery above a set price threshold, to reduce fraud risk.',
        },
        {
          q: 'Is it safe to pay online through your website?',
          a: "Yes. We work with PCI-DSS compliant payment partners, and your payment information is processed securely — we don't store your full card details on our own servers.",
        },
        {
          q: 'Can international customers pay by card?',
          a: "Yes, international orders are charged in your local currency at your bank's applicable exchange rate. Cash on delivery isn't available for international orders.",
        },
      ],
    },
    {
      id: 'shipping',
      name: 'Shipping & Delivery',
      questions: [
        {
          q: 'How long does delivery take?',
          a: 'Within Dhaka, orders usually arrive within 2 to 4 business days. Outside Dhaka, it typically takes 3 to 5 business days. International orders generally take 10 to 15 business days, depending on destination and customs processing. These are estimates — actual delivery time can vary.',
        },
        {
          q: 'Do you deliver outside Bangladesh?',
          a: 'Yes, we ship internationally to the diaspora and global customers. Availability and shipping cost for your location will be shown at checkout.',
        },
        {
          q: 'How much does shipping cost?',
          a: 'Shipping charges depend on your delivery location, order weight, and value, and will be calculated and shown before you confirm your order.',
        },
        {
          q: 'How can I track my order?',
          a: "Once your order is shipped, we'll share tracking details with you so you can follow its journey to your doorstep.",
        },
      ],
    },
    {
      id: 'returns',
      name: 'Returns, Exchange & Refunds',
      questions: [
        {
          q: 'Can I return or exchange a product if I change my mind?',
          a: "We accept returns and exchanges within 3 days of delivery, as long as the item is unused, unworn, and in its original packaging with tags attached. Sale items, custom-made products, and select categories like pierced jewellery are generally not eligible — you can read the full details in our Exchange, Return & Refund Policy.",
        },
        {
          q: 'What if my product arrives damaged or wrong?',
          a: "We're sorry if that happens. Reach out within 3 days of delivery with your order ID and a few photos or a short video, and we'll sort out a replacement, exchange, or refund for you.",
        },
        {
          q: 'Can I return a personalized or custom-made item?',
          a: 'Personalized or made-to-order items — such as custom-stitched sarees, engraved jewellery, or personalized gifts — are only eligible for return if they arrive defective or different from what you ordered.',
        },
        {
          q: 'How long does a refund take?',
          a: "Once your returned item passes inspection, refunds are usually processed within 7 to 10 business days, either back to your original payment method or as store credit. We don't offer cash refunds.",
        },
      ],
    },
    {
      id: 'other',
      name: 'Other Questions',
      questions: [
        {
          q: 'How can I contact Citrus?',
          a: 'You can reach us anytime at info@citrus.com or through our Contact Us page. Our office is located at 4th Floor, Lily Pond Center, 3 RK Mission Rd, Dhaka 1203.',
        },
        {
          q: 'Do you have a physical store I can visit?',
          a: 'Please contact us directly for current information on store visits or appointments, as availability may vary.',
        },
        {
          q: 'Do you offer gift wrapping?',
          a: "Gift wrapping may be available at checkout for select products — look for the gift option when placing your order, or contact us if you don't see it for the item you're ordering.",
        },
      ],
    },
  ];

  expanded = new Set<string>();

  toggle(key: string): void {
    if (this.expanded.has(key)) {
      this.expanded.delete(key);
    } else {
      this.expanded.add(key);
    }
  }

  isOpen(key: string): boolean {
    return this.expanded.has(key);
  }

  scrollTo(id: string, event: Event): void {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
