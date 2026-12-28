import type { MapDoc } from '../../data/visualTypes';

const NOISE = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .35  0 0 0 0 .25  0 0 0 0 .1  0 0 0 .5 0'/></filter><rect width='100%' height='100%' filter='url(#n)' opacity='.35'/></svg>",
)}")`;
const WAVES = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='120' height='90'><g fill='none' stroke='#4f6b7d' stroke-width='1.2' opacity='.35' stroke-linecap='round'><path d='M10 20q6-7 12 0t12 0'/><path d='M70 62q6-7 12 0t12 0'/><path d='M84 18q5-6 10 0t10 0'/><path d='M20 70q5-6 10 0t10 0'/></g></svg>",
)}")`;

/** The map's paper. Stays the same in light and dark themes (except 'plain', which follows the theme). */
export function MapBackground({ map }: { map: Pick<MapDoc, 'background' | 'imageDataUrl'> }) {
  if (map.imageDataUrl) return <img className="map-bg map-bg-img" src={map.imageDataUrl} alt="" draggable={false} />;
  if (map.background === 'parchment') {
    return (
      <div className="map-bg" style={{
        backgroundImage: [
          'radial-gradient(ellipse at 20% 25%, rgba(140,95,40,.16), transparent 22%)',
          'radial-gradient(ellipse at 78% 70%, rgba(120,80,30,.14), transparent 26%)',
          'radial-gradient(ellipse at 55% 12%, rgba(150,110,50,.10), transparent 18%)',
          'radial-gradient(ellipse at center, transparent 55%, rgba(90,55,20,.38) 100%)',
          NOISE,
          'linear-gradient(135deg, #e9d8b5, #d9c29a)',
        ].join(','),
      }} />
    );
  }
  if (map.background === 'sea') {
    return (
      <div className="map-bg" style={{
        backgroundImage: [
          'radial-gradient(ellipse at center, transparent 60%, rgba(30,50,65,.28) 100%)',
          'linear-gradient(rgba(60,85,105,.22) 1px, transparent 1px)',
          'linear-gradient(90deg, rgba(60,85,105,.22) 1px, transparent 1px)',
          WAVES,
          'linear-gradient(135deg, #b4c4cd, #9db1bf)',
        ].join(','),
        backgroundSize: 'auto, 50px 50px, 50px 50px, 120px 90px, auto',
      }} />
    );
  }
  return (
    <div className="map-bg" style={{
      backgroundColor: 'var(--bg-elev)',
      backgroundImage: 'linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)',
      backgroundSize: '40px 40px',
    }} />
  );
}

/** Small flat swatch style for the "new map" picker. */
export function swatchStyle(bg: MapDoc['background']): React.CSSProperties {
  if (bg === 'parchment') return { background: 'linear-gradient(135deg,#e9d8b5,#d9c29a)' };
  if (bg === 'sea') return { background: 'linear-gradient(135deg,#b4c4cd,#9db1bf)' };
  return { background: 'var(--bg-elev)' };
}
