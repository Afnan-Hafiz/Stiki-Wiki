import { NOTE_COLORS } from '../types';
import type { NoteColor } from '../types';
import { motion } from 'framer-motion';
import clsx from 'clsx';

interface NoteColorPickerProps {
  currentColor: NoteColor;
  onSelect: (color: NoteColor) => void;
}

export function NoteColorPicker({ currentColor, onSelect }: NoteColorPickerProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 4 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: 4 }}
      className="bg-white/95 backdrop-blur-xl rounded-2xl p-3 shadow-2xl border border-black/10 grid grid-cols-4 gap-2"
    >
      {NOTE_COLORS.map(({ label, value }) => (
        <button
          key={value}
          className={clsx(
            'color-swatch',
            currentColor === value ? 'border-primary scale-110' : 'border-black/10'
          )}
          style={{ backgroundColor: value }}
          onClick={() => onSelect(value as NoteColor)}
          title={label}
          aria-label={`${label} note color`}
        />
      ))}
    </motion.div>
  );
}
