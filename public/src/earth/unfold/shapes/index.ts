import type { ProjectionStyle } from '../morphStyles.js';
import type { Shape } from '../Sheet.js';
import { BlossomShape } from './BlossomShape.js';
import { DymaxionShape } from './DymaxionShape.js';
import { GoresShape } from './GoresShape.js';
import { HexagonsShape } from './HexagonsShape.js';
import { MyriadShape } from './MyriadShape.js';
import { PeelShape } from './PeelShape.js';
import { ScrollShape } from './ScrollShape.js';

const SHAPES: Record<ProjectionStyle, new () => Shape> = {
    scroll: ScrollShape,
    gores: GoresShape,
    peel: PeelShape,
    blossom: BlossomShape,
    dymaxion: DymaxionShape,
    myriad: MyriadShape,
    hexagons: HexagonsShape
};

export function createShape(style: ProjectionStyle): Shape {
    return new SHAPES[style]();
}
