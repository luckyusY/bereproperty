const SITE = 'https://www.bereproperty.rw';
const CLOUDINARY = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?:f_auto,q_auto\/)?/;
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const shorten = (text, length) => text.length > length ? `${text.slice(0, length - 1).trimEnd()}…` : text;

// The page that WhatsApp, Facebook and similar apps read to draw a link preview. vercel.json sends only those readers here.
export function productPreview(product) {
  const url = `${SITE}/products/${product._id}`;
  const title = `${product.name} – RWF ${new Intl.NumberFormat('en-US').format(product.price)} / ${product.unit}`;
  const place = product.store.district || product.store.province;
  const description = shorten([
    product.stock > 0 ? '' : 'Out of stock.',
    `Sold by ${product.store.name}${place ? `, ${place}` : ''}.`,
    product.description,
  ].filter(Boolean).join(' ').replace(/\s+/g, ' '), 200);
  const photo = product.images?.[0]?.url;
  // Padding keeps the whole product visible; JPEG because some of these apps do not read newer formats.
  const image = photo && photo.replace(CLOUDINARY, '$1f_jpg,q_auto,c_pad,b_auto,w_1200,h_630/');
  const tags = [
    ['og:site_name', 'BereProperty'], ['og:type', 'product'], ['og:url', url], ['og:title', title], ['og:description', description],
    ['product:price:amount', product.price], ['product:price:currency', 'RWF'],
    ...(image ? [['og:image', image], ['og:image:width', 1200], ['og:image:height', 630], ['og:image:alt', product.name]] : []),
  ].map(([property, content]) => `<meta property="${property}" content="${escapeHtml(content)}">`).join('\n');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<link rel="canonical" href="${escapeHtml(url)}">
${tags}
<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">
</head><body><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p><a href="${escapeHtml(url)}">View on BereProperty</a></body></html>`;
}
