export type PillKind = 'pill' | 'badge' | 'orb';

export interface PillSpec {
  label: string;
  glyph: string;
  color: string;
  /** Text colour on top of `color`. */
  ink: string;
  kind: PillKind;
}

/**
 * The bodies that rain into the hero. Pills are rounded rectangles with a
 * glyph + label, badges are small discs, orbs are shaded "3D" spheres.
 */
export const PILL_SPECS: PillSpec[] = [
  { label: 'grab me', glyph: '✦', color: '#FF6B8B', ink: '#2B0D14', kind: 'pill' },
  { label: 'fling', glyph: '↯', color: '#FBBF24', ink: '#2B1A03', kind: 'pill' },
  { label: 'boop', glyph: '●', color: '#F5F2EF', ink: '#1B1418', kind: 'pill' },
  { label: 'physics', glyph: '⚛', color: '#8B7CFF', ink: '#F3F1FF', kind: 'pill' },
  { label: 'impulse', glyph: '➤', color: '#4FD1FF', ink: '#06222E', kind: 'pill' },
  { label: 'restitution', glyph: '↺', color: '#34D399', ink: '#04251A', kind: 'pill' },
  { label: 'friction', glyph: '≡', color: '#2E2027', ink: '#F5F2EF', kind: 'pill' },
  { label: 'collision', glyph: '◈', color: '#FF6B8B', ink: '#2B0D14', kind: 'pill' },
  { label: 'velocity', glyph: '»', color: '#FBBF24', ink: '#2B1A03', kind: 'pill' },
  { label: 'gravity', glyph: '↓', color: '#8B7CFF', ink: '#F3F1FF', kind: 'pill' },
  { label: 'rigid body', glyph: '▣', color: '#4FD1FF', ink: '#06222E', kind: 'pill' },
  { label: 'spin', glyph: '✺', color: '#34D399', ink: '#04251A', kind: 'pill' },
  { label: 'stack', glyph: '☰', color: '#F5F2EF', ink: '#1B1418', kind: 'pill' },
  { label: 'chaos', glyph: '※', color: '#2E2027', ink: '#FF6B8B', kind: 'pill' },
  { label: 'settle', glyph: '–', color: '#FBBF24', ink: '#2B1A03', kind: 'pill' },
  { label: 'wheee', glyph: '✧', color: '#FF6B8B', ink: '#2B0D14', kind: 'pill' },
  { label: 'kinetic', glyph: '▲', color: '#4FD1FF', ink: '#06222E', kind: 'pill' },
  { label: 'momentum', glyph: '➜', color: '#8B7CFF', ink: '#F3F1FF', kind: 'pill' },
  { label: 'hero', glyph: '★', color: '#FBBF24', ink: '#2B1A03', kind: 'pill' },
  { label: 'tap', glyph: '●', color: '#FF6B8B', ink: '#2B0D14', kind: 'badge' },
  { label: 'drop', glyph: '◆', color: '#34D399', ink: '#04251A', kind: 'badge' },
  { label: 'zoom', glyph: '▲', color: '#F5F2EF', ink: '#1B1418', kind: 'badge' },
  { label: 'pow', glyph: '✷', color: '#8B7CFF', ink: '#F3F1FF', kind: 'badge' },
  { label: 'wow', glyph: '✦', color: '#4FD1FF', ink: '#06222E', kind: 'badge' },
  { label: 'orb', glyph: '', color: '#FF6B8B', ink: '#fff', kind: 'orb' },
  { label: 'orb', glyph: '', color: '#FBBF24', ink: '#fff', kind: 'orb' },
  { label: 'orb', glyph: '', color: '#4FD1FF', ink: '#fff', kind: 'orb' },
];

/** Maximum simultaneous bodies — extra clicks recycle the oldest. */
export const MAX_BODIES = 42;

export const GRAVITY_MODES = [
  { id: 'earth', label: 'Earth', y: 1 },
  { id: 'moon', label: 'Moon', y: 0.18 },
  { id: 'zero', label: 'Zero-G', y: 0 },
] as const;

export type GravityModeId = (typeof GRAVITY_MODES)[number]['id'];
