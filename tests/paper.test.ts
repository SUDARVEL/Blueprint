import { describe, expect, it } from 'vitest';
import { eseContent, sampleEse, seedBlueprints } from '../src/lib/seed';
import { compare, fillSlot, fixPart, hebaDraft, itemsFilled, itemsFrom, itemMarks, paperRows, paperTotals, removePart, restoreSlot, suggest, newItem, newPart } from '../src/lib/paper';
import { setupProblems, totals } from '../src/lib/model';
import { BANK } from '../src/lib/bank';

const c = sampleEse();
describe('Paper from blueprint', () => {
  it('makes 10 mapped items, 100 marks, 60 min', () => expect(paperTotals(itemsFrom(c))).toEqual({ items: 10, marks: 100, time: 60 }));
  it('has the 6 rows of the design', () => expect(paperRows(c).map(r => `${r.range} ${r.chip}`)).toEqual(['Q1–3 MCQ · CLO 1.1', 'Q4–5 MCQ · CLO 1.2', 'Q6–8 SAQ · CLO 2.1', 'Q9–10 (a) CSAQ (a)', 'Q9–10 (b) CSAQ (b)', 'Q9–10 (c) CSAQ (c)']));
  it('suggests only fitting questions, none twice', () => { const s = suggest(paperRows(c)), ids = s.flatMap(x => x.picks.map(p => p.id)); expect(new Set(ids).size).toBe(ids.length); for (const x of s) for (const p of x.picks) expect([p.type, p.topic]).toEqual([x.row.type, x.row.topic]); });
  it('counts a CSAQ as filled only when every sub-question is', () => { const k = itemsFrom(c)[8].parts.map(p => p.slot!); expect(itemsFilled(c, new Set(k.slice(0, 2)))).toBe(0); expect(itemsFilled(c, new Set(k))).toBe(1); });
});
describe('Compare', () => {
  const full = () => hebaDraft(itemsFrom(c), c, true);
  it('an empty paper is all missing', () => expect(compare(itemsFrom(c), c).issues.every(i => i.kind === 'missing')).toBe(true));
  it('HEBA.ai gives 8 matching and 2 to review; fixing them gives 10', () => {
    const h = full(), r = compare(h.items, c); expect([r.match, r.issues.map(i => i.tag)]).toEqual([8, ['Too easy', 'Wrong CLO']]);
    let items = h.items; for (const i of r.issues) items = fixPart(items, i.partId!, c); expect(compare(items, c).match).toBe(10);
  });
  it('finds extra, missing and restores a deleted sub-question', () => {
    let items = full().items; const p = items[9].parts[2]; items = removePart(items, p.id); items = [...items, newItem('MCQ', { text: 'x', parts: [newPart({ marks: '5' })] })];
    const k = compare(items, c).issues.map(i => i.kind); expect(k).toContain('missing'); expect(k).toContain('extra');
    const back = restoreSlot(items, p.slot!, c); expect(back[9].parts.map(x => x.slot)).toHaveLength(3); expect(back[9].parts[2].slot).toBe(p.slot);
  });
  it('filling a slot keeps the blueprint marks', () => { const items = itemsFrom(c), b = BANK[0]; expect(itemMarks(fillSlot(items, items[0].parts[0].slot!, b, 'bank')[0])).toBe(5); });
  it('works for the 39-question exam too', () => { const e = eseContent(true), h = hebaDraft(itemsFrom(e), e, false); expect(paperTotals(h.items)).toMatchObject({ items: 36, marks: 100 }); expect(compare(h.items, e).issues.some(i => i.kind === 'missing')).toBe(false); });
});
it('every sample blueprint adds up', () => { for (const b of seedBlueprints()) expect([b.id, setupProblems(b.content.setup), totals(b.content.setup).q > 0]).toEqual([b.id, [], true]); });
