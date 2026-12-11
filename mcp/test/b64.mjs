export const decodeB64 = (s) => JSON.parse(decodeURIComponent(atob(s)));
