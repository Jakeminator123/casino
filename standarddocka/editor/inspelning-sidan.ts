// Sidans del av inspelningen (editor.ts spelaIn): när sidan går mitt i en inspelning (den laddas om, fliken stängs eller
// studions sida Dockan byter innehåll) avbryts inspelningen hos servern, så att dess namn, FFmpeg och den halva filmen
// inte står kvar (inspelning.ts). Ren: prövas utan webbläsare (blackjack-dealer/tools/editor-inspelning.test.ts).

/**
 * Lyssnar på att sidan går (pagehide) och skickar då avbryt för inspelningen som pågår (`pagar`: dess id, eller null),
 * med sendBeacon, som hinner fram också när sidan stängs.
 */
export function avbrytNarSidanGar(fonster: {addEventListener(typ: 'pagehide', gor: () => void): void}, pagar: () => string | null, skicka: (url: string) => boolean = url => navigator.sendBeacon(url)): void {
  fonster.addEventListener('pagehide', () => { const id = pagar(); if (id) skicka(`/inspelning/${id}/avbryt`); });
}
