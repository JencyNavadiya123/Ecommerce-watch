import { useRef, useState, useCallback } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Move3d } from 'lucide-react';

// Interactive "3D look" product viewer for a single product image.
// - Drag          → tilt/spin the watch (or pan when zoomed in)
// - Wheel / pinch / buttons → zoom in & out
// - Hover         → gentle 3D tilt toward the cursor
// - Double-click  → reset
// Fully dynamic: pass any product image and it just works.
const MIN = 1;
const MAX = 4;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function ProductViewer3D({ image, alt = '', className = '' }) {
  const stageRef = useRef(null);
  const drag = useRef(null);
  const pointers = useRef(new Map()); // for pinch-zoom
  const pinchStart = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [rot, setRot] = useState({ x: 0, y: 0 });

  const reset = useCallback(() => { setZoom(1); setPan({ x: 0, y: 0 }); setRot({ x: 0, y: 0 }); }, []);
  const zoomBy = useCallback((d) => setZoom((z) => clamp(+(z + d).toFixed(3), MIN, MAX)), []);

  const onWheel = useCallback((e) => {
    e.preventDefault();
    setZoom((z) => clamp(+(z - e.deltaY * 0.0016).toFixed(3), MIN, MAX));
  }, []);

  const onPointerDown = (e) => {
    stageRef.current?.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinchStart.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
      drag.current = null;
    } else {
      drag.current = { sx: e.clientX, sy: e.clientY, px: pan.x, py: pan.y, rx: rot.x, ry: rot.y, zoom };
    }
  };

  const onPointerMove = (e) => {
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Pinch zoom (two fingers)
    if (pointers.current.size === 2 && pinchStart.current) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      setZoom(clamp(+(pinchStart.current.zoom * (dist / pinchStart.current.dist)).toFixed(3), MIN, MAX));
      return;
    }

    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;

    if (drag.current) {
      const dx = e.clientX - drag.current.sx;
      const dy = e.clientY - drag.current.sy;
      if (drag.current.zoom > 1) {
        // Pan the zoomed image.
        setPan({ x: drag.current.px + dx, y: drag.current.py + dy });
      } else {
        // Spin/tilt the watch for the 3D feel.
        setRot({ y: clamp(drag.current.ry + dx * 0.45, -32, 32), x: clamp(drag.current.rx - dy * 0.45, -32, 32) });
      }
    } else if (zoom <= 1) {
      // Hover tilt toward the cursor.
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      setRot({ y: px * 18, x: -py * 18 });
    }
  };

  const endPointer = (e) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchStart.current = null;
    if (pointers.current.size === 0) drag.current = null;
  };

  const onLeave = () => { if (!drag.current && zoom <= 1) setRot({ x: 0, y: 0 }); };

  const transform =
    `perspective(1000px) translate3d(${pan.x}px, ${pan.y}px, 0) rotateX(${rot.x}deg) rotateY(${rot.y}deg) scale(${zoom})`;
  const grabbing = drag.current != null;
  const cursor = zoom > 1 ? (grabbing ? 'grabbing' : 'grab') : (grabbing ? 'grabbing' : 'grab');

  return (
    <div className={`pv ${className}`}>
      <div
        ref={stageRef}
        className="pv-stage"
        style={{ cursor }}
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onPointerLeave={(e) => { endPointer(e); onLeave(); }}
        onDoubleClick={reset}
        role="img"
        aria-label={alt}
      >
        {image
          ? <img className="pv-img" src={image} alt={alt} draggable={false} style={{ transform }} />
          : <span className="pv-empty">{alt}</span>}
        <span className="pv-hint"><Move3d size={14} strokeWidth={1.8} /> Drag to rotate · scroll to zoom</span>
      </div>
      <div className="pv-controls">
        <button type="button" className="pv-btn" aria-label="Zoom in" onClick={() => zoomBy(0.4)} disabled={zoom >= MAX}><ZoomIn size={17} /></button>
        <button type="button" className="pv-btn" aria-label="Zoom out" onClick={() => zoomBy(-0.4)} disabled={zoom <= MIN}><ZoomOut size={17} /></button>
        <button type="button" className="pv-btn" aria-label="Reset view" onClick={reset} disabled={zoom === 1 && pan.x === 0 && pan.y === 0 && rot.x === 0 && rot.y === 0}><RotateCcw size={16} /></button>
      </div>
    </div>
  );
}

export default ProductViewer3D;
