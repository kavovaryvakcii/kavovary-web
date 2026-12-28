import { describe, expect, it } from 'vitest';
import { categorize } from '../../feeds/categorize.ts';

describe('výnimky produktov', () => {
  it('diáre Tchibo sa medzi kávou nezobrazia, káva z tej istej kategórie áno', () => {
    const path = 'Food, Beverages & Tobacco > Beverages > Coffee';
    expect(categorize({ shop: 'Tchibo.sk', path, name: 'Tchibo - Môj diár 2027', itemId: '544654' })?.sub ?? null).toBeNull();
    expect(categorize({ shop: 'Tchibo.sk', path, name: 'Eduscho Mocca Grande - 250 g mletej kávy' })?.sub).toBeTruthy();
  });
});
