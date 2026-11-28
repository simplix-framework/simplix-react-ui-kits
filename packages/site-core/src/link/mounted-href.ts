/**
 * The address an anchor carries for a page of a site the server mounts under a path. The site's
 * parts name a page by its path in the site (`/pricing`), which is what the router is moved by; the
 * anchor has to carry the path the browser opens, so the page opens in a new tab and is copied as a
 * link that works. A path of the site is led by the mount; another origin's address, an address
 * relative to the page and a fragment are the browser's as given.
 *
 * @param href the address a site part names
 * @param mount the path the site is served under (`/`, or `/portal/visitor` with or without a closing slash)
 * @returns the address for the anchor
 */
export function mountedHref(href: string, mount: string): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const base = mount.replace(/\/+$/, "");
  return base === "" ? href : `${base}${href}`;
}
