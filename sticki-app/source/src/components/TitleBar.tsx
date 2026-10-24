import { useState, useEffect } from 'react';
import { Minus, Square, X, Copy } from 'lucide-react';
import { windowApi } from '../lib/electron';

interface TitleBarProps {
  title?: string;
  subtitle?: string;
}

export function TitleBar({ title = 'Stiki.Wiki', subtitle }: TitleBarProps) {
  const [isMaximized, setIsMaximized] = useState(false);

  const handleMinimize = () => {
    try {
      windowApi.minimize();
    } catch (e) {
      console.warn('Could not minimize:', e);
    }
  };

  const handleMaximize = () => {
    try {
      windowApi.maximize();
      setIsMaximized(!isMaximized);
    } catch (e) {
      console.warn('Could not maximize:', e);
    }
  };

  const handleClose = () => {
    try {
      windowApi.close();
    } catch (e) {
      console.warn('Could not close:', e);
    }
  };

  return (
    <div
      className="flex items-center justify-between h-9 bg-[#0E0E0E] border-b border-[#222222] select-none flex-shrink-0 z-50 text-xs"
      style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
    >
      {/* Left: App Logo & Title */}
      <div
        className="flex items-center gap-2 pl-3.5"
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      >
        <span className="w-3 h-3 rounded-[3px] bg-[#FFE500] border border-yellow-300 shadow-sm inline-block flex-shrink-0" />
        <span className="font-bold tracking-tight text-white flex items-center gap-0.5">
          Stiki<span className="text-[#FFE500]">.</span>Wiki
        </span>
        {subtitle && (
          <span className="text-[11px] text-zinc-500 pl-1 hidden sm:inline">
            — {subtitle}
          </span>
        )}
      </div>

      {/* Middle: Draggable spacer */}
      <div className="flex-1 h-full" />

      {/* Right: Standard Windows Window Controls (Minimize, Maximize, Close) */}
      <div
        className="flex items-center h-full flex-shrink-0"
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      >
        {/* Minimize Button */}
        <button
          onClick={handleMinimize}
          className="w-11 h-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors outline-none focus:outline-none border-none"
          title="Minimize"
          aria-label="Minimize"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>

        {/* Maximize / Restore Button */}
        <button
          onClick={handleMaximize}
          className="w-11 h-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors outline-none focus:outline-none border-none"
          title={isMaximized ? 'Restore' : 'Maximize'}
          aria-label={isMaximized ? 'Restore' : 'Maximize'}
        >
          {isMaximized ? (
            <Copy className="w-3 h-3" />
          ) : (
            <Square className="w-3 h-3 stroke-[1.8]" />
          )}
        </button>

        {/* Close Button — Windows Red Hover */}
        <button
          onClick={handleClose}
          className="w-11 h-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-[#E81123] transition-colors outline-none focus:outline-none border-none"
          title="Close"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
