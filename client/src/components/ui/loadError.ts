/** A screen's own file could not be fetched (the app was closed or restarted under it): each browser's wording. */
export const isScreenFileLoadError = (message: string) => /^Failed to fetch|dynamically imported module|Importing a module script failed|Loading chunk|Unable to preload/i.test(message);
