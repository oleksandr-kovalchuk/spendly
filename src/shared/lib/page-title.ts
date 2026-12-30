export const APP_NAME = "Spendly";

// A layout's title template skips the page in its own segment
export function pageTitle(title: string) {
  return `${title} | ${APP_NAME}`;
}
