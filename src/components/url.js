/** Address of a page or file on this site, wherever the site is hosted. link('menu/') */
export const link = (path = '') => import.meta.env.BASE_URL.replace(/\/*$/, '/') + path
