import { describe, expect, it } from 'vitest';
import { analyse, emptyContent, setupProblems, totals } from '../src/lib/model';
import { checks } from '../src/screens/Review';
import { examIn, nextStage, quick, readLevels, readSetup, readTopics, respond, tidy, type Ctx, type Talk } from '../src/lib/assistant';
import { courseOf } from '../src/lib/course';

const ctx: Ctx = { faculty: 6 };
const start = (): Talk => ({ stage: 'types', course: 'cs101', exam: 'Quiz 2', content: emptyContent() });
const talk = (...said: string[]) => said.reduce((t, x) => { const r = respond(t, x, ctx); if (!r.ok) throw Error(`“${x}” → ${r.say}`); return r.talk; }, start());
const rows = (s: string, b?: 'n' | 'marks' | 'time') => Object.fromEntries(readSetup(s, b).rows.map(({ type, ...r }) => [type, r]));

describe('hearing numbers', () => {
  it('turns words into numbers', () => { expect(tidy('Twenty-five multiple choice questions, half a minute')).toBe('25 mcq , 0.5 minute'); expect(tidy('one hundred and twenty marks')).toBe('120 marks'); expect(tidy('an hour and a half')).toBe('90 minutes'); expect(tidy('30 seconds each')).toBe('0.5 minutes each'); });
  it('reads one long sentence', () => expect(rows('20 MCQs of 2 marks, 1 minute each and 5 short answers of 5 marks, 3 minutes each')).toEqual({ MCQ: { n: 20, marks: 2, time: 1 }, SAQ: { n: 5, marks: 5, time: 3 } }));
  it('reads the same sentence without commas, as speech gives it', () => expect(rows('twenty mcqs two marks one minute each five short answers five marks three minutes each')).toEqual({ MCQ: { n: 20, marks: 2, time: 1 }, SAQ: { n: 5, marks: 5, time: 3 } }));
  it('does not take the marks as the count', () => expect(rows('5 two mark MCQs')).toEqual({ MCQ: { n: 5, marks: 2 } }));
  it('reads CSAQ groups', () => { expect(rows('2 case studies with 2 and 3 parts')).toEqual({ CSAQ: { n: 2, subs: [2, 3] } }); expect(rows('10 MCQs and 2 CSAQs with 3 sub-questions each')).toEqual({ MCQ: { n: 10 }, CSAQ: { n: 2, subs: [3] } }); expect(rows('2 CSAQs with 2 and 3 parts, 5 short answers of 5 marks')).toEqual({ CSAQ: { n: 2, subs: [2, 3] }, SAQ: { n: 5, marks: 5 } }); });
  it('reads marks by type in either order', () => { expect(rows('MCQs 2, short answers 5', 'marks')).toEqual({ MCQ: { marks: 2 }, SAQ: { marks: 5 } }); expect(rows('2 marks for MCQs 5 marks for short answers', 'marks')).toEqual({ MCQ: { marks: 2 }, SAQ: { marks: 5 } }); expect(rows('mcq 2 saq 5', 'marks')).toEqual({ MCQ: { marks: 2 }, SAQ: { marks: 5 } }); expect(rows('MCQs and true false 1 mark', 'marks')).toEqual({ MCQ: { marks: 1 }, TF: { marks: 1 } }); });
  it('reads totals', () => { expect(readSetup('20 MCQs for a total of 40 marks').total).toEqual({ marks: 40 }); expect(readSetup('split 100 marks equally')).toMatchObject({ split: true, total: { marks: 100 } }); expect(readSetup('the exam is 90 minutes').total).toEqual({ time: 90 }); });
  it('knows the exams', () => expect(['the final exam', 'mid term', 'quiz two', 'practical', 'end semester', 'quiz'].map(examIn)).toEqual(['End Semester Exam', 'Mid-Term Exam', 'Quiz 2', 'Practical Exam', 'End Semester Exam', undefined]));
  it('reads topics', () => { const t = courseOf('cs101').topics; expect(readTopics('six on trees four on stacks and the rest evenly', t, 25)!.fixed).toEqual({ Trees: 6, 'Stacks & queues': 4 }); expect(readTopics('no graphs', t, 25)!.fixed).toEqual({ Graphs: 0 }); expect(readTopics('40 percent on sorting', t, 25)!.fixed).toEqual({ 'Sorting & searching': 10 }); expect(readTopics('only trees and graphs', t, 25)!.fixed).toEqual({ 'Arrays & linked lists': 0, 'Stacks & queues': 0, 'Sorting & searching': 0, 'Problem solving': 0 }); expect(readTopics('more on trees', t, 20)!.fixed).toEqual({ Trees: 6 }); expect(readTopics('banana', t, 25)).toBeNull(); });
  it('reads levels', () => { expect(readLevels('MCQs remember and short answers apply')).toEqual({ MCQ: 'Remember', SAQ: 'Apply' }); expect(readLevels('all analyse')).toEqual({ all: 'Analyse' }); });
});

describe('the whole conversation', () => {
  it('makes a blueprint that passes every publish check', () => {
    const t = talk('20 MCQs and 5 short answers', 'MCQs 2, short answers 5', 'MCQs 1 minute, short answers 3 minutes', 'yes', '8 on trees, rest evenly', 'keep that', 'skip');
    expect(t.stage).toBe('review'); expect(totals(t.content.setup)).toEqual({ q: 25, marks: 65, time: 35 });
    expect(analyse('cs101', t.content).topics.find(b => b.id === 'Trees')!.count).toBe(8); expect(checks('cs101', t.content).ok).toBe(true);
    const c = respond(t, 'publish it', ctx); expect(c.talk.stage).toBe('confirm'); expect(c.effect).toBeUndefined(); expect(respond(c.talk, 'yes, publish', ctx).effect).toBe('publish'); expect(respond(c.talk, 'not yet', ctx).talk.stage).toBe('review');
  });
  it('works by tapping the first suggestion every time', () => { let t = start(); for (let i = 0; i < 12 && t.stage !== 'confirm'; i++) { const q = quick(t, ctx)[0], r = respond(t, q, ctx); expect(r.ok, `${t.stage}: ${q} → ${r.say}`).toBe(true); t = r.talk; } expect(t.stage).toBe('confirm'); });
  it('understands every suggestion it offers', () => { let t = talk('20 MCQs, 4 True / False, 10 SAQs and 2 CSAQs with 2 and 3 parts'); expect(totals(t.content.setup).q).toBe(39); while (t.stage !== 'confirm') { const all = quick(t, ctx).map(q => ({ q, r: respond(t, q, ctx) })); all.forEach(x => expect(x.r.ok, `${t.stage}: ${x.q} → ${x.r.say}`).toBe(true)); t = all[0].r.talk; } expect(checks('cs101', t.content).ok).toBe(true); });
  it('asks for sub-questions when a CSAQ has none', () => { const t = talk('2 CSAQs'); expect(t.stage).toBe('subs'); expect(respond(t, '2 and 3', ctx).talk.content.setup.rows[0].groups.map(g => g.length)).toEqual([2, 3]); });
  it('offers totals that divide when marks do not split', () => { const t = talk('25 MCQs', 'split 60 marks equally'); expect(t.stage).toBe('marks'); expect(quick(t, ctx)).toEqual(['50 marks', '75 marks']); const r = respond(t, '50 marks', ctx); expect(r.talk.stage).toBe('time'); expect(totals(r.talk.content.setup).marks).toBe(50); });
  it('stops when the total and the table differ', () => { const t = talk('20 MCQs of 2 marks, 1 minute each, total 100 marks'); expect(t.stage).toBe('check'); expect(setupProblems(t.content.setup)).toHaveLength(1); const r = respond(t, 'use the table', ctx); expect(setupProblems(r.talk.content.setup)).toEqual([]); });
  it('takes a late correction and asks to map the new questions', () => { const t = talk('20 MCQs of 2 marks, 1 minute each', 'yes', 'spread them evenly', 'keep that', 'skip', 'add 5 more MCQs'); expect(totals(t.content.setup).q).toBe(25); expect(t.stage).toBe('topics'); expect(respond(t, 'evenly', ctx).ok).toBe(true); });
  it('finds a CLO without questions, blocks publishing and fixes it', () => { const t = talk('20 MCQs of 2 marks, 1 minute each', 'yes', 'no trees', 'keep that', 'skip'), b = respond(t, 'publish', ctx); expect(b.ok).toBe(false); const f = respond(t, 'yes, fix it', ctx); expect(checks('cs101', f.talk.content).ok).toBe(true); });
  it('says so when there are too few questions for every CLO', () => { const t = talk('3 MCQs of 2 marks, 1 minute each', 'yes', 'evenly', 'keep that', 'skip'); expect(respond(t, 'fix it', ctx).say).toContain('too few questions'); });
  it('refuses too many on topics, silly counts and noise', () => { const t = talk('10 MCQs of 1 mark, 1 minute each', 'yes'); expect(respond(t, '20 on trees', ctx)).toMatchObject({ ok: false }); expect(respond(start(), '900 MCQs', ctx).ok).toBe(false); expect(respond(start(), 'the weather is nice', ctx)).toMatchObject({ ok: false, got: [] }); });
  it('carries on with a draft at the first open point', () => { expect(nextStage(start())).toBe('types'); expect(nextStage(talk('10 MCQs'))).toBe('marks'); });
  it('adds to what is there', () => expect(talk('5 MCQs', 'add 3 MCQs').content.setup.rows[0].n).toBe('8'));
  it('removes and changes types', () => { const t = talk('20 MCQs and 5 true false', 'remove true false'); expect(t.content.setup.rows.map(r => r.type)).toEqual(['MCQ']); expect(respond(t, 'make it 15 MCQs', ctx).talk.content.setup.rows[0].n).toBe('15'); });
});
