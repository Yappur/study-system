// Local-first: los datos del usuario viven en IndexedDB y solo existen en el navegador, así que
// las páginas no se renderizan en el servidor. Se prerenderizan como cascarones estáticos que el
// service worker guarda: la app abre sin red aunque nunca se haya visitado esa página.
export const ssr = false;
export const prerender = true;
