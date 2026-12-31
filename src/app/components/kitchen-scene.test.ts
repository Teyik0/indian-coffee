import { expect, test } from "bun:test";
import { sceneAt, sceneLength } from "./kitchen-scene";

const HEATS = [0.1, 1, 0.5, 0.3];
const at = (position: number) => sceneAt(position, HEATS);

test("the first gesture is in place before the scene is reached", () => {
  const { active, gestures, ring, room } = at(-1);
  expect({ active, ring, room }).toEqual({ active: 0, ring: 0, room: 0 });
  expect(gestures.map(({ playing }) => playing)).toEqual([
    true,
    false,
    false,
    false,
  ]);
  expect(gestures[0]).toMatchObject({ caption: 1, open: 1, verb: 0 });
});

test("one gesture alone is shown in the middle of its stretch", () => {
  for (const index of HEATS.keys()) {
    const { active, gestures, heat } = at(index + 0.5);
    expect(active).toBe(index);
    expect(heat).toBeCloseTo(HEATS[index] ?? 0);
    expect(
      gestures.flatMap(({ caption, playing, verb }, shown) =>
        caption === 1 && playing && verb === 0 ? [shown] : []
      )
    ).toEqual([index]);
  }
});

test("two gestures share the screen while the circle opens on the next one", () => {
  const { gestures } = at(1);
  expect(gestures[0]).toMatchObject({ playing: true, verb: -0.5 });
  expect(gestures[1]).toMatchObject({ open: 0.5, playing: true, verb: 0.5 });
});

test("the room is open and the videos are stopped at the end", () => {
  const { active, gestures, ring, room, story } = at(sceneLength(HEATS.length));
  expect({ active, ring, room, story }).toEqual({
    active: null,
    ring: 1,
    room: 1,
    story: 1,
  });
  expect(gestures.some(({ playing }) => playing)).toBe(false);
});
