import { describe, it, expect } from 'vitest';
import { analyzeSample, classifyMaterial, readingsFor, sampleName } from './scanner';
import { bodyMissionDefs, addJournalEntry, type JournalEntry } from './missions';
import { BODY_LIST } from './planets';
import { SURFACE_BUDGET, SURFACE_QUALITIES } from '../lib/quality';

describe('scanner', () => {
  it('classifies body-specific materials', () => {
    expect(classifyMaterial('moon', 0)).toBe('regolith');
    expect(classifyMaterial('mars', 0)).toBe('basalt');
    expect(classifyMaterial('mercury', 0)).toBe('silicate');
    expect(classifyMaterial('titan', -1)).toBe('hydrocarbon');
    expect(classifyMaterial('europa', -1)).toBe('salt');
  });

  it('names samples by body', () => {
    expect(sampleName('europa', 0)).toBe('Europan Sample 1');
    expect(sampleName('mars', 2)).toBe('Martian Sample 3');
  });

  it('returns an analysis with composition and significance', () => {
    const a = analyzeSample('titan', 'hydrocarbon');
    expect(a.body).toBe('Titan');
    expect(a.composition.length).toBeGreaterThan(10);
    expect(a.significance.length).toBeGreaterThan(10);
  });

  it('provides environmental readings for every body', () => {
    for (const b of BODY_LIST) {
      expect(readingsFor(b, 1.6).length).toBe(4);
    }
  });
});

describe('missions', () => {
  it('every body has its own objectives', () => {
    for (const b of BODY_LIST) {
      const defs = bodyMissionDefs(b);
      expect(defs.length).toBeGreaterThanOrEqual(6);
      expect(new Set(defs.map((d) => d.id)).size).toBe(defs.length);
    }
  });

  it('does not duplicate a journal entry id', () => {
    const entry: JournalEntry = {
      id: 'x',
      body: 'moon',
      title: 'Test',
      detail: 'Test detail',
      kind: 'sample',
      at: 1,
    };
    const once = addJournalEntry([], entry);
    const twice = addJournalEntry(once, { ...entry, title: 'Other' });
    expect(twice).toHaveLength(1);
    expect(twice[0].title).toBe('Test');
  });
});

describe('quality tiers', () => {
  it('includes low, medium, high and ultra', () => {
    expect(SURFACE_QUALITIES).toEqual(['low', 'medium', 'high', 'ultra']);
  });

  it('raises budgets with each tier', () => {
    expect(SURFACE_BUDGET.low.chunkRes).toBeLessThan(SURFACE_BUDGET.medium.chunkRes);
    expect(SURFACE_BUDGET.medium.chunkRes).toBeLessThan(SURFACE_BUDGET.high.chunkRes);
    expect(SURFACE_BUDGET.high.chunkRes).toBeLessThan(SURFACE_BUDGET.ultra.chunkRes);
    expect(SURFACE_BUDGET.low.rockCount).toBeLessThan(SURFACE_BUDGET.ultra.rockCount);
  });
});
