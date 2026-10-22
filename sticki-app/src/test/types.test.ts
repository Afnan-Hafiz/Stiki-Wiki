import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NOTE_COLORS, getNoteTextColor } from '../types';

describe('Note Types', () => {
  it('should have 8 preset colors', () => {
    expect(NOTE_COLORS).toHaveLength(8);
  });

  it('should return dark text for light note colors', () => {
    const yellowColor = '#FFF3A3';
    const textColor = getNoteTextColor(yellowColor);
    expect(textColor).toBe('#4A4000');
  });

  it('should return a default text color for unknown colors', () => {
    const unknownColor = '#ABCDEF';
    const textColor = getNoteTextColor(unknownColor);
    expect(textColor).toBe('#1A1A1A');
  });

  it('should have unique color values', () => {
    const values = NOTE_COLORS.map((c) => c.value);
    const unique = new Set(values);
    expect(unique.size).toBe(values.length);
  });

  it('all colors should have a textColor for accessibility', () => {
    for (const color of NOTE_COLORS) {
      expect(color.textColor).toBeTruthy();
    }
  });
});
