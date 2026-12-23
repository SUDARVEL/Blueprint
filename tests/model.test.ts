import { describe, expect, it } from 'vitest';
import { analyse, boxMessages, copyContent, diffContent, emptyContent, nextStep, planRows, pruneMap, questionsOf, rangeLabel, realChanges, setupProblems, spread, splitMarks, suggestPlan, toCustom, totals } from '../src/lib/model';
import type { Content } from '../src/lib/types';
import { eseContent } from '../src/lib/seed';

const ese = () => eseContent(false);
const mapQ = (c: Content, i: number, clos: string[], topic = 'Trees') => { const k = questionsOf(c.setup)[i].key; c.map[k] = { topic, clos, fw: [], cat: [] }; };

describe('Step 1', () => {
  it('counts each CSAQ sub-question as one question', () => expect(totals(ese().setup)).toEqual({ q: 39, marks: 100, time: 60 }));
  it('asks for a question type first', () => expect(setupProblems(emptyContent().setup)).toEqual(['Add at least one question type']));
  it('splits 78 marks into 2 each', () => { const s = ese().setup; s.mode = 'split'; s.totalMarks = '78'; expect(splitMarks(s).each).toBe(2); expect(totals(s).marks).toBe(78); expect(setupProblems(s)).toEqual([]); });
  it('refuses 100 ÷ 39 and offers 2 and 3 each', () => { const s = ese().setup; s.mode = 'split'; const r = splitMarks(s); expect([r.reason, r.low * 39, r.high * 39]).toEqual(['uneven', 78, 117]); expect(setupProblems(s)).toContain('Fix the marks to continue'); });
  it('starts own marks from the split value', () => { const s = ese().setup; s.mode = 'split'; s.totalMarks = '78'; const c = toCustom(s); expect(c.rows[0].marks).toBe('2'); expect(totals(c).marks).toBe(78); });
  it('flags a table that does not match its target', () => { const s = ese().setup; s.totalTime = '90'; expect(setupProblems(s)).toEqual(['Time: table has 60 min, target is 90 min']); });
  it('drops mapping for removed questions', () => { const c = eseContent(true); c.setup.rows[0].n = '18'; expect(Object.keys(pruneMap(c).map)).toHaveLength(37); });
});

describe('Step 2 counts', () => {
  it('goes 50% → 100% → 50% (S-02 to S-04)', () => {
    const c = ese(); c.targets.clo['CLO 1.1'] = '2'; const pct = () => analyse('cs101', c).clos[0].pct;
    mapQ(c, 0, ['CLO 1.1']); expect(pct()).toBe(50); mapQ(c, 1, ['CLO 1.1']); expect(pct()).toBe(100); mapQ(c, 1, []); expect(pct()).toBe(50);
  });
  it('counts a question with 2 CLOs once in each, and once in total', () => { const c = ese(); mapQ(c, 0, ['CLO 2.1', 'CLO 3.1']); const a = analyse('cs101', c); expect([a.clos[2].count, a.clos[4].count, a.mapped.length]).toEqual([1, 1, 1]); });
  it('allows a CLO over its target but not a topic', () => {
    const c = ese(); c.targets.clo['CLO 1.1'] = '1'; mapQ(c, 0, ['CLO 1.1']); mapQ(c, 1, ['CLO 1.1']);
    expect(analyse('cs101', c).clos[0].tone).toBe('over'); expect(analyse('cs101', c).canNext).toBe(true);
    c.targets.topic.Trees = '1'; expect(analyse('cs101', c).canNext).toBe(false); expect(boxMessages(analyse('cs101', c))[0].text).toContain('Raise the target to 2, or remove 1 question.');
  });
  it('rejects 45 of 39 and text', () => { const c = ese(); c.targets.clo['CLO 2.1'] = '45'; const a = analyse('cs101', c); expect(a.canSave).toBe(false); expect(boxMessages(a)[0].text).toBe('CLO 2.1: 45 is too high. Type a number from 0 to 39, because the exam has 39 questions.'); });
  it('follows the Next rules in order', () => {
    expect(nextStep(analyse('cs101', ese()))).toBe('unmapped');
    const c = eseContent(true); expect(nextStep(analyse('cs101', c))).toBe('go');
    c.targets.clo['CLO 3.1'] = '16'; expect(nextStep(analyse('cs101', c))).toBe('ask');
    c.targets.topic.Trees = '9'; expect(nextStep(analyse('cs101', c))).toBe('blocked');
  });
  it('matches the finished design (TQ-10)', () => { const a = analyse('cs101', eseContent(true)); expect(a.clos.map(b => b.count)).toEqual([8, 6, 10, 6, 14]); expect(a.topics.map(b => b.count)).toEqual([8, 6, 10, 4, 5, 6]); });
  it('suggests a complete plan for any exam and keeps existing work', () => {
    const c = ese(); c.setup.rows[0].n = '7'; mapQ(c, 0, ['CLO 3.1'], 'Graphs'); const p = suggestPlan('cs101', c);
    expect(nextStep(analyse('cs101', p))).toBe('go'); expect(p.map[questionsOf(c.setup)[0].key].clos).toEqual(['CLO 3.1']);
  });
});

describe('Review and edit', () => {
  it('writes ranges', () => { const s = spread('cs101', eseContent(true)); expect(rangeLabel(s.clo[0].qs)).toBe('Q1–Q4, Q21–Q24'); expect(rangeLabel(s.clo[3].qs)).toBe('Q31–Q34, CSAQ 1 (a), CSAQ 2 (c)'); });
  it('plan rows add up to 100%', () => expect(Math.round(planRows(eseContent(true)).reduce((a, r) => a + r.pct, 0))).toBe(100));
  it('finds changes, and none in a copy', () => {
    const c = eseContent(true); expect(realChanges(diffContent(c, structuredClone(c)))).toEqual([]);
    expect(realChanges(diffContent(c, copyContent(c))).filter(r => r.label !== 'Frameworks & levels' && r.label !== 'Setup')).toEqual([]);
    const d = structuredClone(c); d.map[questionsOf(d.setup)[0].key].clos = ['CLO 2.2']; expect(realChanges(diffContent(c, d)).length).toBeGreaterThan(0);
  });
  it('a copy keeps its mapping under new ids', () => { const c = eseContent(true), k = copyContent(c); expect(Object.keys(k.map)).toHaveLength(39); expect(Object.keys(k.map).some(x => x in c.map)).toBe(false); });
});
