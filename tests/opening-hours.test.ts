import { describe, expect, test } from "bun:test";
import type { Place } from "../src/lib/api";
import {
  formatOpenState,
  formatPeriod,
  openState,
  weekLines,
} from "../src/lib/opening-hours";

const day = [{ closes: "22:30", opens: "11:00" }];
const night = [{ closes: "24:00", opens: "18:00" }];

const place: Place = {
  address: null,
  exceptions: [
    {
      endsOn: "2027-01-02",
      id: "closed",
      label: "Congés",
      ranges: [],
      startsOn: "2027-01-01",
    },
  ],
  hours: {
    timeZone: "Europe/Paris",
    week: {
      fri: night,
      mon: day,
      sat: [
        { closes: "01:00", opens: "00:00" },
        { closes: "23:00", opens: "12:00" },
      ],
      sun: [],
      thu: day,
      tue: day,
      wed: day,
    },
  },
  id: "place",
  name: "Indian Coffee",
  pickup: null,
};

const saidAt = (instant: string, where = place) =>
  formatOpenState(openState(where, new Date(instant)));

describe("open state, in the time of the restaurant", () => {
  test.each([
    ["2026-12-28T09:59:00Z", "Fermé, ouvre aujourd’hui à 11h00"],
    ["2026-12-28T10:00:00Z", "Ouvert, ferme à 22h30"],
    ["2026-07-27T09:00:00Z", "Ouvert, ferme à 22h30"],
    ["2026-12-28T21:30:00Z", "Fermé, ouvre demain à 11h00"],
    ["2026-12-18T22:59:00Z", "Ouvert, ferme à 01h00"],
    ["2026-12-19T22:30:00Z", "Fermé, ouvre lundi 21 décembre à 11h00"],
    ["2026-12-31T22:00:00Z", "Fermé, ouvre lundi 4 janvier à 11h00"],
  ])("%s: %s", (instant, said) => {
    expect(saidAt(instant)).toBe(said);
  });

  test("a place that never opens is closed, without a next time", () => {
    const week = {
      fri: [],
      mon: [],
      sat: [],
      sun: [],
      thu: [],
      tue: [],
      wed: [],
    };
    expect(
      saidAt("2026-12-28T10:00:00Z", {
        ...place,
        hours: { ...place.hours, week },
      })
    ).toBe("Fermé");
  });
});

test("days with the same hours share a line", () => {
  expect(
    weekLines(place.hours.week).map(({ label, ranges }) => [label, ranges])
  ).toEqual([
    ["Lundi — Jeudi", "11h00 — 22h30"],
    ["Vendredi", "18h00 — minuit"],
    ["Samedi", "00h00 — 01h00 · 12h00 — 23h00"],
    ["Dimanche", "Fermé"],
  ]);
});

test("periods read as dates", () => {
  expect(formatPeriod({ endsOn: "2027-01-02", startsOn: "2027-01-01" })).toBe(
    "Du 1er janvier au 2 janvier"
  );
});
