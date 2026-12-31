/** Share of a gesture spent moving to the next one. */
const CROSSING = 0.32;
/** Screens of scroll the scene lasts once every gesture has been shown. */
const ROOM = 1.2;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const easeInOut = (value: number) =>
  value < 0.5 ? 4 * value ** 3 : 1 - (2 - 2 * value) ** 3 / 2;
const easeOut = (value: number) => 1 - (1 - value) ** 3;

export const sceneLength = (gestures: number) => gestures + ROOM;

export interface Scene {
  /** The gesture on screen, null once the room has opened. */
  active: number | null;
  gestures: {
    caption: number;
    /** How far its circle is open. */
    open: number;
    playing: boolean;
    /** Where its verb stands: 1 below, 0 in place, -1 gone above. */
    verb: number;
  }[];
  heat: number;
  ring: number;
  /** How far the room has opened over the kitchen. */
  room: number;
  story: number;
}

/**
 * What the kitchen shows at a point of the scroll: gesture `n` takes the
 * stretch from `n` to `n + 1`, then the room opens.
 */
export function sceneAt(position: number, heats: readonly number[]): Scene {
  const count = heats.length;
  const crossing = (index: number) =>
    index === 0 ? 1 : easeInOut(clamp((position - index) / CROSSING + 1 / 2));
  const room = easeInOut(clamp((position - count) / 0.8));
  const middle = Math.min(count - 1, Math.max(0, position - 0.5));
  const before = Math.floor(middle);
  const heatBefore = heats[before] ?? 0;
  const heatAfter = heats[before + 1] ?? heatBefore;

  return {
    active:
      position >= count
        ? null
        : Math.max(0, Math.min(count - 1, Math.floor(position))),
    gestures: heats.map((_, index) => {
      const last = index === count - 1;
      const open = crossing(index);
      const leaving = last
        ? easeInOut(clamp((position - count + 0.05) / 0.25))
        : crossing(index + 1);
      return {
        caption:
          (index === 0 ? 1 : clamp((position - index) / 0.14)) *
          (1 - clamp((position - index - 1 + 0.16) / 0.12)),
        open,
        playing: open > 0 && (last ? room < 1 : leaving < 1),
        verb: 1 - open - leaving,
      };
    }),
    heat: heatBefore + (heatAfter - heatBefore) * easeInOut(middle - before),
    ring: clamp(position / count),
    room,
    story: easeOut(clamp((position - count - 0.6) / 0.35)),
  };
}
