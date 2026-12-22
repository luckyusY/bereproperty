export const categories = [
  'Building Materials', 'Cloth', 'Decorations', 'Electrical & Lighting', 'Electronics & Telecom',
  'Finishing Materials', 'Furniture & Fixtures', 'Garden & Landscaping', 'HVAC & Ventilation',
  'Other', 'Plumbing & Water', 'Tools & Equipment', 'Automotive & Machinery',
];

export const slugify = value => value.toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const supportPhone = '+250 780 675 812';
export const money = value => `RWF ${new Intl.NumberFormat('en-US').format(value || 0)}`;
// Shown to buyers only from the shop's own numbers, never invented.
export const isLow = product => product.stock > 0 && product.stock <= 5;
export const isNew = product => Date.now() - new Date(product.createdAt || 0) < 7 * 864e5;
// Colour names shops put after the dash in a product name: the swatch, then the banner background.
export const colours = {
  black: ['#26282a', '#24272b'], blue: ['#1259d6', '#0d2f6e'], brown: ['#b08a64', '#54392a'], green: ['#0f7a66', '#0c4a40'], white: ['#f3f1ea', '#5b5348'],
  red: ['#c22f2f', '#6d1c1f'], grey: ['#8d9296', '#3f464b'], gray: ['#8d9296', '#3f464b'], cream: ['#eadfc6', '#5f5038'], beige: ['#dccbae', '#5f5038'],
};
export const PLACEHOLDER = '/images/placeholder.svg';
const CLOUDINARY = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?:f_auto,q_auto\/)?/;
// Cloudinary resizes on request, so phones download a photo sized for the space it fills.
export const imageUrl = (url, width = 760) => url ? url.replace(CLOUDINARY, `$1f_auto,q_auto,c_limit,w_${width}/`) : PLACEHOLDER;
export const categoryImage = category => `/images/categories/${slugify(category)}.jpg`;
export const districts = {
  'Kigali City': ['Gasabo', 'Kicukiro', 'Nyarugenge'],
  'Eastern Province': ['Bugesera', 'Gatsibo', 'Kayonza', 'Kirehe', 'Ngoma', 'Nyagatare', 'Rwamagana'],
  'Northern Province': ['Burera', 'Gakenke', 'Gicumbi', 'Musanze', 'Rulindo'],
  'Southern Province': ['Gisagara', 'Huye', 'Kamonyi', 'Muhanga', 'Nyamagabe', 'Nyanza', 'Nyaruguru', 'Ruhango'],
  'Western Province': ['Karongi', 'Ngororero', 'Nyabihu', 'Nyamasheke', 'Rubavu', 'Rusizi', 'Rutsiro'],
};
export const isPhone = value => /^\d{9,15}$/.test(String(value ?? '').replace(/[\s()+.-]/g, ''));
// Numbers are often typed the local way (078…), which WhatsApp only opens with the country code.
const fullPhone = phone => String(phone || '').replace(/\D/g, '').replace(/^00/, '').replace(/^0?(7\d{8})$/, '250$1');
export const telUrl = phone => `tel:+${fullPhone(phone)}`;
export const whatsappUrl = (phone, text) => `https://wa.me/${fullPhone(phone)}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

const bere = { name: 'Bere 1', slug: 'bere-1', phone: '+250 780 675 812', verified: false };
const PHOTO_BASE = 'https://res.cloudinary.com/gdncjo1q/image/upload/f_auto,q_auto/bereproperty/products';
const sofaNote = 'Seven-seat sofa set. Call or WhatsApp Bere 1 to confirm the set layout, fabric and delivery.';

// Sample listings supplied by Bere 1 (originals in public/images/products, served from Cloudinary). Stock counts are placeholders and
// ratings stay empty until buyers leave reviews. `focus` is the object-position used when a photo is cropped.
const seeds = [
  { id: 'bere-bed', name: 'Upholstered Bed — 1.6 m × 2 m', price: 250000, meta: '1.6 m × 2 m', photos: ['bed-upholstered'], focus: '50% 64%',
    description: 'Bed, 1.6 m × 2 m, with a panelled upholstered headboard and footboard. Call or WhatsApp Bere 1 to confirm fabric colour and delivery.',
    specs: [['Bed size', '1.6 m × 2 m']] },
  { id: 'bere-office-table', name: 'Office Table', price: 150000, meta: '1.20 × 0.60 × 0.80 m', photos: ['office-table'], focus: '50% 55%',
    description: 'Office table with a three-drawer pedestal. Call or WhatsApp Bere 1 to confirm finish and delivery.',
    specs: [['Length', '1.20 m'], ['Width', '0.60 m'], ['Height', '0.80 m']] },
  { id: 'bere-tv-stand', name: 'TV Stand', price: 150000, meta: 'Shelves · 2 drawers', photos: ['tv-stand'], focus: '40% 62%',
    description: 'TV stand with a tall shelving side, an open media shelf and two drawers. Call or WhatsApp Bere 1 to confirm size and delivery.',
    specs: [] },
  { id: 'bere-gas-stand', name: 'Gas Stand Cabinet', price: 110000, meta: '1.20 × 0.40 × 0.80 m', photos: ['gas-stand-cabinet', 'gas-stand-cooker'], focus: '45% 55%',
    description: 'Kitchen gas stand cabinet (akabati ka gas). Call or WhatsApp Bere 1 to confirm finish and delivery.',
    specs: [['Length', '1.20 m'], ['Width', '0.40 m'], ['Height', '0.80 m']] },
  { id: 'bere-sofa-black', name: '7-Seater Sofa Set — Black', price: 700000, meta: '7 seats · Black', photos: ['sofa-black'], focus: '50% 55%', description: sofaNote, specs: [['Seats', '7'], ['Colour', 'Black']] },
  { id: 'bere-sofa-blue', name: '7-Seater Sofa Set — Blue', price: 600000, meta: '7 seats · Blue', photos: ['sofa-blue'], focus: '50% 55%', description: sofaNote, specs: [['Seats', '7'], ['Colour', 'Blue']] },
  { id: 'bere-sofa-brown', name: '7-Seater Sofa Set — Brown', price: 600000, meta: '7 seats · Brown', photos: ['sofa-brown'], focus: '50% 60%', description: sofaNote, specs: [['Seats', '7'], ['Colour', 'Brown']] },
  { id: 'bere-sofa-green', name: '7-Seater Sofa Set — Green', price: 700000, meta: '7 seats · Green', photos: ['sofa-green'], focus: '50% 55%', description: sofaNote, specs: [['Seats', '7'], ['Colour', 'Green']] },
  { id: 'bere-sofa-white', name: '7-Seater Sofa Set — White', price: 1000000, meta: '7 seats · White', photos: ['sofa-white'], focus: '50% 52%', description: sofaNote, specs: [['Seats', '7'], ['Colour', 'White']] },
  { id: 'bere-wardrobe-brown', name: 'Wardrobe — Brown', price: 400000, meta: '1.8 × 0.60 × 2 m', photos: ['wardrobe-brown'], focus: '50% 40%',
    description: 'Three-door wardrobe with a centre mirror, two drawers and key locks. Call or WhatsApp Bere 1 to confirm finish and delivery.',
    specs: [['Size', '1.8 m × 0.60 m × 2 m'], ['Colour', 'Brown']] },
  { id: 'bere-wardrobe-white', name: 'Wardrobe — White', price: 400000, meta: '1.8 × 0.60 × 2 m', photos: ['wardrobe-white'], focus: '50% 38%',
    description: 'Wardrobe with a mirrored door, two drawers and black handles. Call or WhatsApp Bere 1 to confirm finish and delivery.',
    specs: [['Size', '1.8 m × 0.60 m × 2 m'], ['Colour', 'White']] },
];

export const demoProducts = seeds.map(({ photos, focus, ...item }) => {
  const urls = photos.map(file => `${PHOTO_BASE}/${file}`);
  return {
    category: 'Furniture & Fixtures',
    currency: 'RWF',
    unit: 'piece',
    stock: 10,
    rating: 0,
    reviewCount: 0,
    images: urls.map(url => ({ url, publicId: '' })),
    image: urls[0],
    imageFocus: focus,
    seller: { ...bere },
    store: { ...bere },
    refundPolicy: 'Contact seller for return terms',
    ...item,
  };
});

// Phone photos are large and the API host caps a request at about 4.5 MB, so resize them before upload.
export async function shrinkImage(file, maxSide = 1600) {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.82));
    return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, '.jpg'), { type: 'image/jpeg' }) : file;
  } catch { return file; }
}
