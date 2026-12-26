/**
 * The ways the globe can turn into the map. Every journey gets a random one, unless `?morph=` in
 * the URL asks for a certain style.
 *
 *   cube-zoom  sphere → cube → net, then the camera zooms into the net
 *   cube-fade  sphere → cube → net, then the net crossfades into the flat plane
 *   classic    the original sphere → plane morph
 *
 * The others (see shapes/) are map projections that are cut, folded open and end in exactly the
 * Web Mercator projection of the map that takes over.
 */
export const MORPH_STYLES = [
    'cube-zoom',
    'scroll',
    'gores',
    'peel',
    'blossom',
    'dymaxion',
    'myriad',
    'hexagons',
    'cube-fade',
    'classic'
] as const;

export type MorphStyle = typeof MORPH_STYLES[number];
export type CubeStyle = 'cube-zoom' | 'cube-fade';
export type ProjectionStyle = Exclude<MorphStyle, CubeStyle | 'classic'>;

/** Only the styles that line up with the map at the end. The two older ones are left to the URL. */
export const RANDOM_MORPH_STYLES = MORPH_STYLES.filter(style => style !== 'cube-fade' && style !== 'classic');

/** The style the URL asks for, or null if it is left to chance */
export function getRequestedMorphStyle(): MorphStyle | null {
    const param = new URLSearchParams(window.location.search).get('morph');
    return MORPH_STYLES.find(style => style === param) ?? null;
}

/**
 * Deals the random styles like a shuffled deck of cards: all of them come up before one is
 * repeated, and never the same one twice in a row.
 */
export class MorphDeck {
    private cards: MorphStyle[] = [];
    private last: MorphStyle | null = null;

    draw(): MorphStyle {
        if (this.cards.length === 0) this.shuffle();
        this.last = this.cards.pop()!;
        return this.last;
    }

    private shuffle() {
        const cards = [...RANDOM_MORPH_STYLES];
        for (let i = cards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [cards[i], cards[j]] = [cards[j], cards[i]];
        }
        if (cards[cards.length - 1] === this.last) cards.unshift(cards.pop()!);
        this.cards = cards;
    }
}
