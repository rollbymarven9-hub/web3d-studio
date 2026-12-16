/** Metal finishes offered for the lamp. The 3D material and the picker both read this list. */
export interface Finish {
  readonly id: string;
  readonly label: string;
  readonly note: string;
  /** Base colour of the metal (sRGB hex). */
  readonly color: string;
  /** PBR roughness, 0 = mirror. */
  readonly roughness: number;
}

export const FINISHES: readonly Finish[] = [
  { id: 'pulido', label: 'Latón pulido', note: 'Espejo cálido que envejece contigo.', color: '#e9b95f', roughness: 0.17 },
  { id: 'envejecido', label: 'Latón envejecido', note: 'Pátina oscura, sellada a mano.', color: '#94703f', roughness: 0.44 },
  { id: 'niquel', label: 'Níquel negro', note: 'Reflejo frío y profundo.', color: '#4a4c55', roughness: 0.24 },
];
