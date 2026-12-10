import { describe, it, expect } from 'vitest';
import { checkSpecTriggerMatch, getVisibleSpecsTree } from './specTree';

describe('checkSpecTriggerMatch', () => {
  it('onValue="*" 匹配非空', () => {
    expect(checkSpecTriggerMatch('text', 'abc', '*')).toBe(true);
    expect(checkSpecTriggerMatch('text', '', '*')).toBe(false);
  });
  it('onValue="*" ne 運算子反向', () => {
    expect(checkSpecTriggerMatch('text', 'abc', '*', 'ne')).toBe(false);
    expect(checkSpecTriggerMatch('text', '', '*', 'ne')).toBe(true);
  });
  it('input 自訂輸入匹配', () => {
    expect(checkSpecTriggerMatch('text', '自訂值', 'input', 'eq', ['選項A', '選項B'])).toBe(true);
    expect(checkSpecTriggerMatch('text', '選項A', 'input', 'eq', ['選項A', '選項B'])).toBe(false);
  });
  it('boolean 匹配', () => {
    expect(checkSpecTriggerMatch('boolean', 'true', 'true')).toBe(true);
    expect(checkSpecTriggerMatch('boolean', 'false', 'true')).toBe(false);
  });
  it('陣列包含', () => {
    expect(checkSpecTriggerMatch('text', ['A', 'B'], 'A')).toBe(true);
    expect(checkSpecTriggerMatch('text', ['A', 'B'], 'C')).toBe(false);
  });
  it('onValue 為 undefined → false', () => {
    expect(checkSpecTriggerMatch('text', 'abc', undefined)).toBe(false);
  });
});

describe('getVisibleSpecsTree', () => {
  it('空 specFields → 空 map', () => {
    const r = getVisibleSpecsTree([], {}, [], []);
    expect(r.size).toBe(0);
  });
  it('無 trigger 的 spec 為 root', () => {
    const fields = [{ id: 's1', name: '規格1', type: 'text', sort_order: 1 }] as any;
    const r = getVisibleSpecsTree(fields, {}, [], []);
    expect(r.size).toBe(1);
    expect(r.has('root:s1:s1')).toBe(true);
  });
  it('有 trigger 時 downstream spec 由 root 移除', () => {
    const fields = [
      { id: 's1', name: '來源', type: 'text', sort_order: 1 },
      { id: 's2', name: '目標', type: 'text', sort_order: 2 },
    ] as any;
    const triggers = [{ source_spec_id: 's1', target_spec_id: 's2', relation_type: 'visibility', condition_dsl: { on_value: '*', operator: 'eq' } }];
    const r = getVisibleSpecsTree(fields, { 'root:s1:s1': 'abc' }, triggers, []);
    // s2 should be child of s1
    expect(Array.from(r.keys()).some(k => k.includes('s2'))).toBe(true);
  });
});