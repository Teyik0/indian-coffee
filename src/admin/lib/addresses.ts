/**
 * The pages of the back-office. Typed as `string` on purpose: the `RouteMap`
 * Furin generates only lists the pages of the root mount, so `Link` would
 * refuse the literal "/admin".
 */
export const MENU_PAGE: string = "/admin";
export const GALLERY_PAGE: string = "/admin/galerie";
export const HOURS_PAGE: string = "/admin/horaires";
/** What the router calls them: it reads addresses without the prefix. */
export const GALLERY_HREF = "/galerie";
export const HOURS_HREF = "/horaires";
