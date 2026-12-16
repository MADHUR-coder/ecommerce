import { Link } from 'react-router-dom';

const titles = {
  faq: 'Frequently Asked Questions',
  'shipping-policy': 'Shipping Policy',
  'return-policy': 'Return Policy',
  'privacy-policy': 'Privacy Policy',
  'terms-and-conditions': 'Terms and Conditions'
};

export default function InfoPage({ topic }) {
  const title = titles[topic] || 'Information';
  return <main className="container info-page"><p className="eyebrow">AURA INFORMATION</p><h1>{title}</h1><p>This information has not been configured yet. Please check back later or get in touch with Aura.</p><Link to="/contact" className="btn btn-primary">Contact Us</Link></main>;
}
