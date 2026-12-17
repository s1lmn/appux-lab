import test from "node:test";
import assert from "node:assert/strict";
import { completed, findings, init, journey, scenarios, transition } from "../docs/model.mjs";
const step = (s,type,time) => transition(s,{type,time});
test("new booking confirms only a chosen slot and counts accepted actions", () => {
  const initial = init("book");
  assert.equal(step(initial,"confirm"),initial);
  const started = step(initial,"begin");
  assert.equal(step(started,"confirm").error,"empty");
  assert.equal(step(started,"select","01:00"),started);
  const confirmed = step(step(started,"select","11:30"),"confirm");
  assert.equal(initial.appointment,"");
  assert.equal(confirmed.appointment,"11:30");
  assert.equal(confirmed.actions,3);
  assert.ok(completed(confirmed));
});
test("move scenario only succeeds after checking the new time in records", () => {
  const initial = init("move");
  const started = step(initial,"begin");
  assert.equal(step(started,"select","09:00"),started);
  const confirmed = step(step(started,"select","14:00"),"confirm");
  assert.equal(confirmed.appointment,"14:00");
  assert.equal(confirmed.verified,false);
  const checked = step(confirmed,"records");
  assert.ok(completed(checked));
  const amended = step(step(step(checked,"modify"),"select","11:30"),"confirm");
  assert.equal(amended.verified,false);
  assert.equal(completed(amended),false);
});
test("recover requires attempting the unavailable slot before succeeding", () => {
  const started = step(init("recover"),"begin");
  assert.equal(completed(step(step(started,"select","14:00"),"confirm")),false);
  const conflict = step(step(started,"select","11:30"),"confirm");
  assert.equal(conflict.error,"busy");
  assert.equal(conflict.appointment,"");
  assert.equal(conflict.time,"");
  assert.equal(step(conflict,"select","11:30"),conflict);
  const recovered = step(step(conflict,"select","14:00"),"confirm");
  assert.equal(recovered.actions,5);
  assert.equal(recovered.error,"");
  assert.ok(completed(recovered));
});
test("two variants have independent initial state with a clean reset", () => {
  const first = init("book");
  const second = init("book");
  assert.notEqual(first,second);
  assert.equal(step(first,"begin").actions,1);
  assert.equal(second.actions,0);
  assert.deepEqual(init("book"),second);
});
test("findings have unique IDs and complete scenario mappings", () => {
  const ids = new Set(findings.map(f=>f.id));
  assert.equal(ids.size,findings.length);
  for (const [id, st] of Object.entries(journey)) {
    assert.ok(Object.hasOwn(scenarios,id));
    for (const row of st) assert.ok(ids.has(row.id));
  }
  for(const finding of findings) {
    assert.ok(Object.hasOwn(scenarios,finding.journey));
    assert.match(finding.proof,/^evidence\/[a-z-]+\.png$/);
    assert.ok(finding.before && finding.after && finding.test);
  }
  assert.throws(()=>init("__proto__"));
});
