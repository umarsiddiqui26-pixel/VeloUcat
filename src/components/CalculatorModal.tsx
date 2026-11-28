import React, { useEffect, useRef, useState } from "react";
import { X, GripHorizontal } from "lucide-react";

interface CalculatorModalProps {
  open: boolean;
  onClose: () => void;
  onResultChange?: (val: string) => void;
  embedded?: boolean;
}

export const CalculatorModal: React.FC<CalculatorModalProps> = ({
  open,
  onClose,
  onResultChange,
  embedded = false,
}) => {
  const [display, setDisplay] = useState("0");
  const [stored, setStored] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [waitingNext, setWaitingNext] = useState(false);
  const [memory, setMemory] = useState(0);
  const [mrcTapped, setMrcTapped] = useState(false);

  const [pos, setPos] = useState({ x: 32, y: 96 });
  const dragRef = useRef<{ dragging: boolean; offsetX: number; offsetY: number }>({
    dragging: false,
    offsetX: 0,
    offsetY: 0,
  });

  const updateDisplay = (next: string) => {
    setDisplay(next);
    onResultChange?.(next);
  };

  const compute = (a: number, b: number, operator: string): number => {
    switch (operator) {
      case "+":
        return a + b;
      case "-":
        return a - b;
      case "*":
        return a * b;
      case "/":
        return b === 0 ? NaN : a / b;
      default:
        return b;
    }
  };

  const formatNum = (n: number): string => {
    if (!Number.isFinite(n)) return "Error";
    const rounded = Math.round(n * 1e9) / 1e9;
    return String(rounded).slice(0, 12);
  };

  const pressDigit = (d: string) => {
    setMrcTapped(false);
    if (display === "Error") {
      updateDisplay(d === "." ? "0." : d);
      setWaitingNext(false);
      return;
    }
    if (waitingNext) {
      updateDisplay(d === "." ? "0." : d);
      setWaitingNext(false);
      return;
    }
    if (d === "." && display.includes(".")) return;
    if (display === "0" && d !== ".") {
      updateDisplay(d);
    } else if (display.length < 12) {
      updateDisplay(display + d);
    }
  };

  const pressOp = (nextOp: string) => {
    setMrcTapped(false);
    const current = parseFloat(display);
    if (Number.isNaN(current)) return;

    if (stored !== null && op && !waitingNext) {
      const res = compute(stored, current, op);
      const formatted = formatNum(res);
      updateDisplay(formatted);
      setStored(formatted === "Error" ? null : res);
    } else {
      setStored(current);
    }
    setOp(nextOp);
    setWaitingNext(true);
  };

  const pressEquals = () => {
    setMrcTapped(false);
    if (stored === null || !op) return;
    const current = parseFloat(display);
    const res = compute(stored, current, op);
    updateDisplay(formatNum(res));
    setStored(null);
    setOp(null);
    setWaitingNext(true);
  };

  const pressClear = () => {
    setMrcTapped(false);
    updateDisplay("0");
    setStored(null);
    setOp(null);
    setWaitingNext(false);
  };

  const pressBackspace = () => {
    if (waitingNext || display === "Error") return;
    if (display.length <= 1 || (display.length === 2 && display.startsWith("-"))) {
      updateDisplay("0");
    } else {
      updateDisplay(display.slice(0, -1));
    }
  };

  const pressPercent = () => {
    const current = parseFloat(display);
    if (Number.isNaN(current)) return;
    if (stored !== null && op) {
      updateDisplay(formatNum((stored * current) / 100));
    } else {
      updateDisplay(formatNum(current / 100));
    }
    setWaitingNext(true);
  };

  const pressSqrt = () => {
    const current = parseFloat(display);
    if (Number.isNaN(current) || current < 0) {
      updateDisplay("Error");
      return;
    }
    updateDisplay(formatNum(Math.sqrt(current)));
    setWaitingNext(true);
  };

  const pressSign = () => {
    if (display === "0" || display === "Error") return;
    updateDisplay(display.startsWith("-") ? display.slice(1) : "-" + display);
  };

  const pressMPlus = () => {
    const val = parseFloat(display);
    if (!Number.isNaN(val)) setMemory((m) => m + val);
    setWaitingNext(true);
    setMrcTapped(false);
  };

  const pressMMinus = () => {
    const val = parseFloat(display);
    if (!Number.isNaN(val)) setMemory((m) => m - val);
    setWaitingNext(true);
    setMrcTapped(false);
  };

  const pressMRC = () => {
    if (mrcTapped) {
      setMemory(0);
      setMrcTapped(false);
    } else {
      updateDisplay(formatNum(memory));
      setWaitingNext(true);
      setMrcTapped(true);
    }
  };

  // Physical keyboard numpad support when open
  useEffect(() => {
    if (!open && !embedded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (/^[0-9.]$/.test(e.key)) {
        e.preventDefault();
        pressDigit(e.key);
      } else if (["+", "-", "*", "/"].includes(e.key)) {
        e.preventDefault();
        pressOp(e.key);
      } else if (e.key === "Enter" || e.key === "=") {
        if (embedded || open) {
          e.preventDefault();
          pressEquals();
        }
      } else if (e.key === "Backspace") {
        e.preventDefault();
        pressBackspace();
      } else if (e.key === "Escape" && !embedded) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragRef.current.dragging) return;
      setPos({
        x: Math.max(8, Math.min(window.innerWidth - 280, e.clientX - dragRef.current.offsetX)),
        y: Math.max(56, Math.min(window.innerHeight - 360, e.clientY - dragRef.current.offsetY)),
      });
    };
    const onUp = () => {
      dragRef.current.dragging = false;
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  if (!open && !embedded) return null;

  const body = (
    <div className="w-[264px] bg-slate-800 text-white rounded-xl border border-slate-700 shadow-2xl overflow-hidden select-none">
      {!embedded && (
        <div
          onMouseDown={(e) => {
            dragRef.current = {
              dragging: true,
              offsetX: e.clientX - pos.x,
              offsetY: e.clientY - pos.y,
            };
          }}
          className="flex items-center justify-between px-3 py-2 bg-sky-700 cursor-move"
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wide">
            <GripHorizontal className="w-3.5 h-3.5 opacity-80" />
            <span>TI-108 UCAT Calculator</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close calculator"
            className="p-0.5 rounded hover:bg-white/20 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="p-3 space-y-2.5 bg-slate-900">
        <div className="bg-emerald-950/80 border border-emerald-800/60 rounded-lg px-3 py-2 text-right">
          <div className="flex items-center justify-between text-[10px] font-mono text-emerald-400/80 mb-0.5">
            <span>{memory !== 0 ? `M: ${formatNum(memory)}` : "M: 0"}</span>
            <span>{op ? `OP: ${op}` : "READY"}</span>
          </div>
          <div className="font-mono tabular-nums text-2xl font-bold text-emerald-200 tracking-tight truncate">
            {display}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1.5 font-mono text-sm font-semibold">
          <button type="button" onClick={pressMRC} className="py-2 rounded bg-slate-700 hover:bg-slate-600 text-amber-300 text-xs">
            MRC
          </button>
          <button type="button" onClick={pressMMinus} className="py-2 rounded bg-slate-700 hover:bg-slate-600 text-amber-300 text-xs">
            M-
          </button>
          <button type="button" onClick={pressMPlus} className="py-2 rounded bg-slate-700 hover:bg-slate-600 text-amber-300 text-xs">
            M+
          </button>
          <button type="button" onClick={pressClear} className="py-2 rounded bg-rose-600 hover:bg-rose-500 text-white text-xs">
            ON/C
          </button>

          <button type="button" onClick={pressSign} className="py-2 rounded bg-slate-700 hover:bg-slate-600 text-xs">
            +/-
          </button>
          <button type="button" onClick={pressSqrt} className="py-2 rounded bg-slate-700 hover:bg-slate-600">
            √
          </button>
          <button type="button" onClick={pressPercent} className="py-2 rounded bg-slate-700 hover:bg-slate-600">
            %
          </button>
          <button type="button" onClick={() => pressOp("/")} className="py-2 rounded bg-sky-600 hover:bg-sky-500">
            ÷
          </button>

          {["7", "8", "9"].map((d) => (
            <button key={d} type="button" onClick={() => pressDigit(d)} className="py-2 rounded bg-slate-800 border border-slate-700 hover:bg-slate-700">
              {d}
            </button>
          ))}
          <button type="button" onClick={() => pressOp("*")} className="py-2 rounded bg-sky-600 hover:bg-sky-500">
            ×
          </button>

          {["4", "5", "6"].map((d) => (
            <button key={d} type="button" onClick={() => pressDigit(d)} className="py-2 rounded bg-slate-800 border border-slate-700 hover:bg-slate-700">
              {d}
            </button>
          ))}
          <button type="button" onClick={() => pressOp("-")} className="py-2 rounded bg-sky-600 hover:bg-sky-500">
            −
          </button>

          {["1", "2", "3"].map((d) => (
            <button key={d} type="button" onClick={() => pressDigit(d)} className="py-2 rounded bg-slate-800 border border-slate-700 hover:bg-slate-700">
              {d}
            </button>
          ))}
          <button type="button" onClick={() => pressOp("+")} className="py-2 rounded bg-sky-600 hover:bg-sky-500">
            +
          </button>

          <button type="button" onClick={() => pressDigit("0")} className="py-2 rounded bg-slate-800 border border-slate-700 hover:bg-slate-700">
            0
          </button>
          <button type="button" onClick={() => pressDigit(".")} className="py-2 rounded bg-slate-800 border border-slate-700 hover:bg-slate-700">
            .
          </button>
          <button type="button" onClick={pressBackspace} className="py-2 rounded bg-slate-700 hover:bg-slate-600 text-xs">
            DEL
          </button>
          <button type="button" onClick={pressEquals} className="py-2 rounded bg-emerald-600 hover:bg-emerald-500">
            =
          </button>
        </div>
        <p className="text-[11px] text-slate-400 text-center">
          Physical Numpad active · Esc to close
        </p>
      </div>
    </div>
  );

  if (embedded) return body;

  return (
    <div style={{ left: pos.x, top: pos.y }} className="fixed z-50">
      {body}
    </div>
  );
};
