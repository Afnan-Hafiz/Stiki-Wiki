import { NOTE_COLORS } from '../types';
import type { NoteColor } from '../types';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import clsx from 'clsx';

interface NoteColorPickerProps {
  currentColor: NoteColor;
  onSelect: (color: NoteColor) => void;
}

export function NoteColorPicker({ currentColor, onSelect }: NoteColorPickerProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 6 }}
      className="bg-[#181818] border border-[#27272A] rounded-2xl p-3 shadow-2xl w-60 select-none z-50"
    >
      <div className="text-[11px] font-semibold text-zinc-400 mb-2 px-0.5 uppercase tracking-wider">
        Note Palette
      </div>

      <div className="grid grid-cols-4 gap-2">
        {NOTE_COLORS.map(({ label, value, textColor, isDark }) => {
          const isSelected = (currentColor || '').toLowerCase() === value.toLowerCase();
          return (
            <button
              key={value}
              className={clsx(
                'w-11 h-9 rounded-xl flex items-center justify-center transition-all shadow-sm relative border',
                isSelected
                  ? 'ring-2 ring-[#FFE500] scale-105 border-transparent'
                  : 'hover:scale-105 border-black/15 hover:border-white/30'
              )}
              style={{ backgroundColor: value }}
              onClick={() => onSelect(value as NoteColor)}
              title={label}
              aria-label={`${label} note color`}
            >
              {isSelected && (
                <Check
                  className="w-4 h-4 stroke-[2.5]"
                  style={{ color: textColor }}
                />
              )}
              {isDark && (
                <span className="absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full bg-zinc-400/40" />
              )}
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
