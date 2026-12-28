import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';

export interface MapView { z: number; x: number; y: number } // z is relative to the "fit" size
export const MIN_Z = 0.4;
export const MAX_Z = 6;
const PAD = 24;
const PAD_TOP = 76; // room for the floating toolbar

/** Pan/zoom state for the map: fits to the viewport, zooms towards the cursor, refits on resize until the user moves it. */
export function useMapView(vpEl: RefObject<HTMLDivElement | null>, aspect: number) {
  const [vp, setVp] = useState({ w: 0, h: 0 });
  const [view, setViewState] = useState<MapView>({ z: 1, x: 0, y: 0 });
  const viewRef = useRef(view);
  const fitted = useRef(true);
  const safeAspect = aspect > 0 ? aspect : 4 / 3;

  const base = useMemo(() => {
    const availW = Math.max(50, vp.w - PAD * 2);
    const availH = Math.max(50, vp.h - PAD_TOP - PAD);
    return availW / availH > safeAspect ? { bw: availH * safeAspect, bh: availH } : { bw: availW, bh: availW / safeAspect };
  }, [vp, safeAspect]);
  const baseRef = useRef(base); baseRef.current = base;
  const vpRef = useRef(vp); vpRef.current = vp;

  const setView = useCallback((v: MapView) => { viewRef.current = v; fitted.current = false; setViewState(v); }, []);
  const fit = useCallback(() => {
    const { w, h } = vpRef.current; const b = baseRef.current;
    const v = { z: 1, x: (w - b.bw) / 2, y: PAD_TOP + (h - PAD_TOP - PAD - b.bh) / 2 };
    viewRef.current = v; fitted.current = true; setViewState(v);
  }, []);

  useLayoutEffect(() => {
    const el = vpEl.current;
    if (!el) return;
    const measure = () => { const r = el.getBoundingClientRect(); setVp((o) => (o.w === r.width && o.h === r.height ? o : { w: r.width, h: r.height })); };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [vpEl]);
  const lastAspect = useRef(safeAspect);
  useLayoutEffect(() => {
    const aspectChanged = lastAspect.current !== safeAspect; // e.g. the background image was replaced
    lastAspect.current = safeAspect;
    if ((fitted.current || aspectChanged) && vp.w > 0) fit();
  }, [vp, safeAspect, fit]);

  /** Zoom by `factor` keeping viewport point (px, py) fixed. */
  const zoomAt = useCallback((factor: number, px: number, py: number) => {
    const v = viewRef.current;
    const nz = Math.min(MAX_Z, Math.max(MIN_Z, v.z * factor));
    const f = nz / v.z;
    if (f === 1) return;
    setView({ z: nz, x: px - (px - v.x) * f, y: py - (py - v.y) * f });
  }, [setView]);
  const zoomBy = useCallback((factor: number) => zoomAt(factor, vpRef.current.w / 2, vpRef.current.h / 2), [zoomAt]);

  useEffect(() => {
    const el = vpEl.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      zoomAt(Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [vpEl, zoomAt]);

  return { vp, view, viewRef, base, baseRef, setView, fit, zoomAt, zoomBy };
}
