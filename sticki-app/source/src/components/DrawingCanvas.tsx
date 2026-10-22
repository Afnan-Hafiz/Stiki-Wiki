import { useEffect, useRef, useState, useCallback } from 'react';
import { Pencil, Eraser, Trash2, Undo2, Redo2, Minus, Plus } from 'lucide-react';
import { notesApi } from '../lib/electron';
import clsx from 'clsx';

interface DrawingCanvasProps {
  noteId: string;
  drawingData?: string | null;
  color?: string;
}

interface Point { x: number; y: number }
interface Stroke {
  id: string;
  points: Point[];
  color: string;
  width: number;
  tool: 'pen' | 'eraser';
}

const STROKE_COLORS = ['#1A1A1A', '#E53E3E', '#3182CE', '#38A169', '#D69E2E', '#805AD5', '#FFFFFF'];
const STROKE_WIDTHS = [1, 2, 4, 7, 12];

export function DrawingCanvas({ noteId, drawingData, color = '#1A1A1A' }: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [strokeColor, setStrokeColor] = useState(color === '#FFFFFF' ? '#1A1A1A' : color);
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [redoStack, setRedoStack] = useState<Stroke[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const currentStroke = useRef<Stroke | null>(null);

  const saveTimer = useRef<number | null>(null);

  // Load saved drawing
  useEffect(() => {
    if (!drawingData) return;
    try {
      const data = JSON.parse(drawingData);
      if (data.strokes) {
        setStrokes(data.strokes);
      }
    } catch {}
  }, [drawingData]);

  // Redraw on strokes change
  useEffect(() => {
    redraw();
  }, [strokes]);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const stroke of strokes) {
      if (stroke.points.length < 2) continue;
      ctx.save();
      ctx.globalCompositeOperation = stroke.tool === 'eraser' ? 'destination-out' : 'source-over';
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length; i++) {
        const mid = {
          x: (stroke.points[i - 1].x + stroke.points[i].x) / 2,
          y: (stroke.points[i - 1].y + stroke.points[i].y) / 2,
        };
        ctx.quadraticCurveTo(stroke.points[i - 1].x, stroke.points[i - 1].y, mid.x, mid.y);
      }
      ctx.stroke();
      ctx.restore();
    }
  }, [strokes]);

  // Resize canvas to container
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const obs = new ResizeObserver(() => {
      const { width, height } = container.getBoundingClientRect();
      canvas.width = width;
      canvas.height = height;
      redraw();
    });
    obs.observe(container);
    return () => obs.disconnect();
  }, [redraw]);

  const getPos = (e: React.MouseEvent | React.TouchEvent): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    if ('touches' in e) {
      const t = e.touches[0];
      return { x: t.clientX - rect.left, y: t.clientY - rect.top };
    }
    return { x: (e as React.MouseEvent).clientX - rect.left, y: (e as React.MouseEvent).clientY - rect.top };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDrawing(true);
    setRedoStack([]);
    const stroke: Stroke = {
      id: crypto.randomUUID(),
      points: [getPos(e)],
      color: tool === 'eraser' ? 'transparent' : strokeColor,
      width: tool === 'eraser' ? strokeWidth * 3 : strokeWidth,
      tool,
    };
    currentStroke.current = stroke;
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !currentStroke.current) return;
    const pos = getPos(e);
    currentStroke.current.points.push(pos);

    // Live render
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const stroke = currentStroke.current;
    const pts = stroke.points;
    if (pts.length < 2) return;

    ctx.save();
    ctx.globalCompositeOperation = stroke.tool === 'eraser' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const last = pts[pts.length - 2];
    const curr = pts[pts.length - 1];
    const mid = { x: (last.x + curr.x) / 2, y: (last.y + curr.y) / 2 };
    ctx.moveTo(last.x, last.y);
    ctx.quadraticCurveTo(last.x, last.y, mid.x, mid.y);
    ctx.stroke();
    ctx.restore();
  };

  const stopDrawing = () => {
    if (!isDrawing || !currentStroke.current) return;
    const finished = currentStroke.current;
    setStrokes((prev) => [...prev, finished]);
    currentStroke.current = null;
    setIsDrawing(false);
    scheduleSave();
  };

  const scheduleSave = () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(async () => {
      const data = JSON.stringify({ strokes });
      await notesApi.update(noteId, { drawing_data: data });
    }, 1000);
  };

  const undo = () => {
    setStrokes((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setRedoStack((r) => [...r, last]);
      return prev.slice(0, -1);
    });
  };

  const redo = () => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setStrokes((s) => [...s, last]);
      return prev.slice(0, -1);
    });
  };

  const clear = () => {
    if (confirm('Clear this drawing?')) {
      setStrokes([]);
      setRedoStack([]);
      scheduleSave();
    }
  };

  return (
    <div ref={containerRef} className="relative flex flex-col h-full">
      {/* Drawing toolbar */}
      <div className="flex items-center gap-1 mb-1 flex-wrap">
        {/* Tool */}
        <button
          className={clsx('w-6 h-6 rounded flex items-center justify-center transition-all', tool === 'pen' ? 'bg-black/15' : 'opacity-40 hover:opacity-70')}
          onClick={() => setTool('pen')}
          aria-label="Pen tool"
          title="Pen"
        >
          <Pencil className="w-3 h-3" />
        </button>
        <button
          className={clsx('w-6 h-6 rounded flex items-center justify-center transition-all', tool === 'eraser' ? 'bg-black/15' : 'opacity-40 hover:opacity-70')}
          onClick={() => setTool('eraser')}
          aria-label="Eraser tool"
          title="Eraser"
        >
          <Eraser className="w-3 h-3" />
        </button>

        <div className="w-px h-4 bg-current opacity-20 mx-0.5" />

        {/* Colors */}
        {STROKE_COLORS.map((c) => (
          <button
            key={c}
            className={clsx(
              'w-4 h-4 rounded-full border transition-transform hover:scale-110',
              strokeColor === c ? 'scale-125 border-black/50' : 'border-black/20'
            )}
            style={{ backgroundColor: c }}
            onClick={() => setStrokeColor(c)}
            aria-label={`Color ${c}`}
          />
        ))}

        <div className="w-px h-4 bg-current opacity-20 mx-0.5" />

        {/* Width */}
        <button onClick={() => setStrokeWidth((w) => Math.max(1, w - 1))} className="opacity-40 hover:opacity-70" aria-label="Decrease width">
          <Minus className="w-3 h-3" />
        </button>
        <span className="text-xs opacity-60 w-4 text-center">{strokeWidth}</span>
        <button onClick={() => setStrokeWidth((w) => Math.min(20, w + 1))} className="opacity-40 hover:opacity-70" aria-label="Increase width">
          <Plus className="w-3 h-3" />
        </button>

        <div className="w-px h-4 bg-current opacity-20 mx-0.5" />

        {/* Undo/Redo/Clear */}
        <button onClick={undo} disabled={strokes.length === 0} className="opacity-40 hover:opacity-70 disabled:opacity-20 transition-opacity" aria-label="Undo">
          <Undo2 className="w-3 h-3" />
        </button>
        <button onClick={redo} disabled={redoStack.length === 0} className="opacity-40 hover:opacity-70 disabled:opacity-20 transition-opacity" aria-label="Redo">
          <Redo2 className="w-3 h-3" />
        </button>
        <button onClick={clear} className="opacity-40 hover:opacity-70 transition-opacity" aria-label="Clear canvas">
          <Trash2 className="w-3 h-3" />
        </button>
      </div>

      {/* Canvas */}
      <div className="flex-1 relative rounded-lg overflow-hidden" style={{ cursor: tool === 'eraser' ? 'cell' : 'crosshair' }}>
        <canvas
          ref={canvasRef}
          className="absolute inset-0"
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          style={{ touchAction: 'none' }}
        />
      </div>
    </div>
  );
}
