import { test } from "node:test";
import assert from "node:assert/strict";
import { scheduleSelectionReminder } from "./selectionReminder.ts";

test("Un rappel est déclenché après cinq secondes avec quatre joueurs", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let reminders = 0;
  scheduleSelectionReminder(4, () => reminders++);

  t.mock.timers.tick(4999);
  assert.equal(reminders, 0);
  t.mock.timers.tick(1);
  assert.equal(reminders, 1);
});

test("Le rappel est annulé si le nombre de joueurs change avant cinq secondes", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let reminders = 0;
  const cancel = scheduleSelectionReminder(4, () => reminders++);

  t.mock.timers.tick(4000);
  cancel();
  t.mock.timers.tick(1000);
  assert.equal(reminders, 0);
});

test("Un nombre différent de quatre joueurs ne déclenche aucun rappel", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let reminders = 0;
  scheduleSelectionReminder(5, () => reminders++);

  t.mock.timers.tick(5000);
  assert.equal(reminders, 0);
});
