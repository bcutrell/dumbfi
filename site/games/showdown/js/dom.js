/** Builds an element. Props are attributes, except `cls` (class), `style` (an
 *  object) and `on...` (listeners). Empty children are skipped. */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'style') for (const [k, v] of Object.entries(value)) node.style.setProperty(k, v);
    else if (value === true) node.setAttribute(key, '');
    else if (value !== false && value != null) node.setAttribute(key === 'cls' ? 'class' : key, value);
  }
  node.append(...children.flat().filter((c) => c != null && c !== false));
  return node;
}
