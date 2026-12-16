const env = import.meta.env || {};

export const supportEmail = env.VITE_SUPPORT_EMAIL || '';
export const instagramUrl = env.VITE_INSTAGRAM_URL || 'https://www.instagram.com/';
export const instagramConfigured = Boolean(env.VITE_INSTAGRAM_URL);

export const socialLinks = [
  { label: 'Instagram', href: instagramUrl, configured: instagramConfigured },
  { label: 'Facebook', href: env.VITE_FACEBOOK_URL },
  { label: 'Pinterest', href: env.VITE_PINTEREST_URL }
].filter(link => link.href);
