import { expect, test } from "bun:test";
import type { TypedRange } from "../src/admin/lib/opening-draft";
import {
  exceptionHours,
  exceptionOf,
  parseTime,
  periodText,
  rangesOf,
  todayText,
  typedException,
  typedWeek,
  weekOf,
} from "../src/admin/lib/opening-draft";
import type { Week } from "../src/lib/opening-hours";

const lunch = { closes: "14:30", opens: "11:00" };
const dinner = { closes: "22:30", opens: "18:30" };
const week: Week = {
  fri: [lunch, dinner],
  mon: [],
  sat: [lunch, dinner],
  sun: [dinner],
  thu: [lunch, dinner],
  tue: [lunch, dinner],
  wed: [lunch, dinner],
};

const typed = (...ranges: [opens: string, closes: string][]) => ({
  ranges: ranges.map(
    ([opens, closes], index): TypedRange => ({
      closes,
      key: String(index),
      opens,
    })
  ),
  shut: false,
});

test("a time is read as it is typed in France", () => {
  expect(
    ["11:30", "11h30", "1130", "11 h 30", "9", "9h", "930", "minuit", "24"].map(
      parseTime
    )
  ).toEqual([
    "11:30",
    "11:30",
    "11:30",
    "11:30",
    "09:00",
    "09:00",
    "09:30",
    "24:00",
    "24:00",
  ]);
  expect(
    ["", "midi", "25:00", "11:60", "24:30", "11:3"].map(parseTime)
  ).toEqual(Array.from({ length: 6 }, () => null));
});

test("the ranges of a day are put in order, up to midnight", () => {
  expect(rangesOf(typed(["18h30", "0h00"], ["11", "14:30"])).value).toEqual([
    lunch,
    { closes: "24:00", opens: "18:30" },
  ]);
  expect(rangesOf({ ...typed(["", ""]), shut: true }).value).toEqual([]);
});

test("a range Rechop would refuse is explained before it is sent", () => {
  const problems = [
    typed(),
    typed(["11:00", ""]),
    typed(["minuit", "24:00"]),
    typed(["18:00", "02:00"]),
    typed(["11:00", "14:30"], ["14:30", "18:00"]),
    typed(["11:00", "15:00"], ["14:00", "18:00"]),
  ].map((day) => rangesOf(day).problem?.split(" ").slice(0, 2).join(" "));
  expect(problems).toEqual([
    "Ajoutez un",
    "Des heures",
    "Des heures",
    "La fermeture",
    "Deux créneaux",
    "Deux créneaux",
  ]);
});

test("the week is sent whole, or names the days to correct", () => {
  expect(weekOf(typedWeek(week))).toEqual({ problems: null, week });
  const { problems } = weekOf({
    ...typedWeek(week),
    mon: { ranges: [], shut: false },
  });
  expect(Object.keys(problems ?? {})).toEqual(["mon"]);
});

test("a closure needs its days, and a reason in words if it has one", () => {
  const holidays = {
    ...typedException(),
    endsOn: "2027-08-16",
    label: " Congés d’été ",
    startsOn: "2027-08-03",
  };
  expect(exceptionOf(holidays)).toEqual({
    exception: {
      endsOn: "2027-08-16",
      label: "Congés d’été",
      ranges: [],
      startsOn: "2027-08-03",
    },
    problems: null,
  });
  expect(exceptionOf({ ...holidays, label: " " })).toMatchObject({
    exception: { label: null },
  });
  const wrong = [
    typedException(),
    { ...holidays, endsOn: "2027-08-01" },
    { ...holidays, label: "24/12/2027" },
    { ...holidays, shut: false },
  ].map((one) => Object.keys(exceptionOf(one).problems ?? {}));
  expect(wrong).toEqual([
    ["startsOn", "endsOn"],
    ["endsOn"],
    ["label"],
    ["ranges"],
  ]);
});

test("the page says the hours and the dates in words", () => {
  expect(todayText([lunch, dinner])).toBe(
    "Ouvert aujourd’hui de 11:00 à 14:30, puis de 18:30 à 22:30."
  );
  expect(todayText([])).toBe("Fermé aujourd’hui.");
  expect(exceptionHours({ ranges: [dinner] })).toBe("Ouvert 18:30 – 22:30");
  expect(
    [
      ["2027-12-31", "2027-12-31"],
      ["2027-08-01", "2027-08-16"],
      ["2027-12-24", "2028-01-02"],
    ].map(([startsOn = "", endsOn = ""]) => periodText({ endsOn, startsOn }))
  ).toEqual([
    "Le 31 décembre 2027",
    "Du 1er août au 16 août 2027",
    "Du 24 décembre 2027 au 2 janvier 2028",
  ]);
});
