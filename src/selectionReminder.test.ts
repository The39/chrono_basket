import { test } from "node:test";
import assert from "node:assert/strict";
import { scheduleSelectionReminder } from "./selectionReminder.ts";

test("Le rappel commence après quatre secondes et se répète toutes les trois secondes", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let reminders = 0;
  const cancel = scheduleSelectionReminder(() => reminders++);

  t.mock.timers.tick(3999);
  assert.equal(reminders, 0);
  t.mock.timers.tick(1);
  assert.equal(reminders, 1);
  t.mock.timers.tick(2999);
  assert.equal(reminders, 1);
  t.mock.timers.tick(1);
  assert.equal(reminders, 2);
  t.mock.timers.tick(3000);
  assert.equal(reminders, 3);
  cancel();
  t.mock.timers.tick(3000);
  assert.equal(reminders, 3);
});

test("Le rappel peut être annulé avant son premier déclenchement", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let reminders = 0;
  const cancel = scheduleSelectionReminder(() => reminders++);

  t.mock.timers.tick(3999);
  cancel();
  t.mock.timers.tick(5000);
  assert.equal(reminders, 0);
});
