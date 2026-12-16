export const initialProducts = [
  { id: 1, name: 'Sony WH-1000XM5 Wireless Headphones', category: 'Electronics', price: 348, oldPrice: 398, discount: 13, rating: 4.8, reviews: 1245, image: 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', description: 'Industry-leading noise cancellation. Two processors control 8 microphones for unprecedented noise cancellation.', stock: 45 },
  { id: 2, name: 'Apple Watch Series 9', category: 'Electronics', price: 399, oldPrice: null, discount: 0, rating: 4.9, reviews: 892, image: 'https://images.unsplash.com/photo-1434493789847-2f02dc6ca35d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', description: 'The most powerful chip in Apple Watch ever. A magical new way to use your watch without touching the screen.', stock: 120 },
  { id: 3, name: 'Minimalist Leather Backpack', category: 'Fashion', price: 129.99, oldPrice: 159.99, discount: 19, rating: 4.7, reviews: 340, image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', description: 'Handcrafted full-grain leather backpack with a padded laptop sleeve and organization pockets.', stock: 30 },
  { id: 4, name: 'Ceramic Coffee Pour-Over Set', category: 'Home', price: 45, oldPrice: null, discount: 0, rating: 4.6, reviews: 156, image: 'https://images.unsplash.com/photo-1544233726-9f1d2b27be8b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', description: 'A handcrafted ceramic pour-over set for a better morning routine.', stock: 85 },
  { id: 5, name: 'Hydrating Facial Serum', category: 'Beauty', price: 32.5, oldPrice: 45, discount: 28, rating: 4.5, reviews: 532, image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', description: 'Hydrating serum with hyaluronic acid and vitamin C.', stock: 210 },
  { id: 6, name: 'Premium Yoga Mat', category: 'Sports', price: 68, oldPrice: null, discount: 0, rating: 4.8, reviews: 421, image: 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', description: 'Eco-friendly, non-slip yoga mat with alignment lines.', stock: 65 },
  { id: 7, name: 'Polarized Aviator Sunglasses', category: 'Accessories', price: 85, oldPrice: 110, discount: 22, rating: 4.4, reviews: 215, image: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', description: 'Classic aviator styling with polarized lenses and 100% UV protection.', stock: 90 },
  { id: 8, name: 'Mechanical Keychron Keyboard', category: 'Electronics', price: 95, oldPrice: null, discount: 0, rating: 4.7, reviews: 678, image: 'https://images.unsplash.com/photo-1595225476474-87563907a212?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', description: 'Wireless mechanical keyboard with tactile switches.', stock: 42 },
  { id: 9, name: 'Cotton Classic T-Shirt', category: 'Fashion', price: 24, oldPrice: null, discount: 0, rating: 4.3, reviews: 890, image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', description: 'An everyday essential made from organic cotton.', stock: 300 },
  { id: 10, name: 'Smart Thermostat', category: 'Home', price: 199.99, oldPrice: 249.99, discount: 20, rating: 4.6, reviews: 445, image: 'https://images.unsplash.com/photo-1567924675637-2eb1a22906d4?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', description: 'Learn your habits and adjust your home climate automatically.', stock: 55 },
  { id: 11, name: 'Adjustable Dumbbell Set', category: 'Sports', price: 149, oldPrice: 199, discount: 25, rating: 4.8, reviews: 312, image: 'https://images.unsplash.com/photo-1638202581699-db0b5034c4cc?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', description: 'Space-saving adjustable dumbbells from 5 to 50 lbs.', stock: 20 },
  { id: 12, name: 'Gold Plated Hoop Earrings', category: 'Accessories', price: 48, oldPrice: null, discount: 0, rating: 4.5, reviews: 189, image: 'https://images.unsplash.com/photo-1630019852942-f89202989a59?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80', description: 'Lightweight 14k gold-plated hoop earrings.', stock: 115 }
];

export function getProducts() {
  try {
    const saved = JSON.parse(localStorage.getItem('aura_admin_products') || 'null');
    return Array.isArray(saved) ? saved : initialProducts;
  } catch {
    return initialProducts;
  }
}

export const formatCurrency = amount => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2
}).format(Number(amount) || 0);
