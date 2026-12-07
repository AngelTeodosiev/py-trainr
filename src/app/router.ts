// Minimal hash router: works on GitHub Pages without server rewrites, and reload/sharing keep the page.
//   #/                      home
//   #/lesson/<module>/<id>  a lesson (also #/lesson/fixtures/<name>)
//   #/scratchpad            free practice
//   #/settings              language, app, backup
import { useSyncExternalStore } from "react";

export type Route =
  | { name: "home" }
  | { name: "lesson"; id: string }
  | { name: "scratchpad" }
  | { name: "settings" }
  | { name: "notFound"; hash: string };

const LESSON_PREFIX = "#/lesson/";

export function parseHash(hash: string): Route {
  if (hash === "" || hash === "#" || hash === "#/") return { name: "home" };
  if (hash === "#/scratchpad") return { name: "scratchpad" };
  if (hash === "#/settings") return { name: "settings" };
  if (hash.startsWith(LESSON_PREFIX)) {
    const id = decodeURIComponent(hash.slice(LESSON_PREFIX.length));
    if (/^[a-z0-9-]+\/[a-z0-9-]+$/.test(id)) return { name: "lesson", id };
  }
  return { name: "notFound", hash };
}

export function hrefFor(route: Exclude<Route, { name: "notFound" }>): string {
  switch (route.name) {
    case "home":
      return "#/";
    case "scratchpad":
      return "#/scratchpad";
    case "settings":
      return "#/settings";
    case "lesson":
      return `${LESSON_PREFIX}${route.id}`;
  }
}

export function navigate(route: Exclude<Route, { name: "notFound" }>): void {
  window.location.hash = hrefFor(route);
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

const getHash = () => window.location.hash;

export function useRoute(): Route {
  return parseHash(useSyncExternalStore(subscribe, getHash));
}
