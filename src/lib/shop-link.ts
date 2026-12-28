// Odkaz „Do obchodu“ podľa prepínača MONETIZATION (config/site.ts).
import { DOGNET_SUBID_PARAM, MONETIZATION } from '../../config/site';
import { directUrl, DOGNET_CHID, makeAffLink } from '../../feeds/normalize';
import type { Product } from './products';

export const monetized = MONETIZATION === 'on';

/** rel odkazu do obchodu: „sponsored“ len keď je z neho provízia. */
export const SHOP_REL = monetized ? 'nofollow sponsored' : 'nofollow';

export function shopHref(p: Pick<Product, 'id' | 'url'>, on: boolean = monetized): string {
  const url = directUrl(p.url);
  // sub-ID = ID produktu, aby sa predaj v Dognete dal priradiť produktu
  return on ? makeAffLink(url, DOGNET_CHID, { param: DOGNET_SUBID_PARAM, value: p.id }) : url;
}
