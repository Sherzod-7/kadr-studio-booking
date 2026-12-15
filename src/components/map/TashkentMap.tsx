// Toshkent xaritasi (Leaflet + CARTO/OpenStreetMap plitkalari).
//   • "districts" rejimi: 12 tuman belgisi (ichida studiyalar soni) va studiya nuqtalari;
//     tuman bosilsa — tanlanadi va xarita o‘sha hududga yaqinlashadi.
//   • "single" rejimi: studiya sahifasida bitta manzil.
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { DISTRICTS, type Studio } from '../../data/studios';
import { makeFormatters } from '../../i18n';
import { href } from '../../lib/router';
import { useSettings } from '../../settings/store';

const TASHKENT_BOUNDS = L.latLngBounds([41.19, 69.13], [41.39, 69.37]);

const TILES = {
  light: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
  dark: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
};
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

interface Props {
  mode: 'districts' | 'single';
  studios: Studio[];
  /** Har bir tumandagi studiyalar soni (filtrlar hisobga olingan). */
  counts?: Record<string, number>;
  selected?: string;
  onSelect?: (districtId: string) => void;
  label: string;
}

export default function TashkentMap({ mode, studios, counts = {}, selected = '', onSelect, label }: Props) {
  const { theme, lang } = useSettings();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const tiles = useRef<L.TileLayer | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  // Xaritani bir marta yaratish.
  useEffect(() => {
    if (!box.current) return;
    const m = L.map(box.current, {
      zoomControl: true,
      attributionControl: true,
      scrollWheelZoom: false, // sahifa skroli xaritaga “yopishib” qolmasin
      maxBounds: TASHKENT_BOUNDS.pad(0.6),
      minZoom: 10,
      maxZoom: 18,
    });
    m.fitBounds(TASHKENT_BOUNDS, { padding: [10, 10] });
    // Sichqoncha bilan bosilgandan keyingina g‘ildirak bilan yaqinlashtirish.
    m.on('focus click', () => m.scrollWheelZoom.enable());
    m.on('blur mouseout', () => m.scrollWheelZoom.disable());
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(box.current);
    return () => {
      ro.disconnect();
      m.remove();
      map.current = null;
      tiles.current = null;
      layer.current = null;
    };
  }, []);

  // Kunduzgi/tungi rejimga mos plitkalar.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    tiles.current?.remove();
    tiles.current = L.tileLayer(TILES[theme], { attribution: ATTRIBUTION, subdomains: 'abcd', maxZoom: 19, detectRetina: true }).addTo(m);
  }, [theme]);

  // Belgilar.
  useEffect(() => {
    const m = map.current;
    const g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    const f = makeFormatters(lang);

    if (mode === 'districts') {
      // Hudud tanlanmagan: faqat tuman belgilari. Tanlangan: o‘sha tuman belgisi va studiya nuqtalari.
      for (const d of DISTRICTS) {
        if (selected && selected !== d.id) continue;
        const n = counts[d.id] ?? 0;
        const isSel = selected === d.id;
        const icon = L.divIcon({
          className: '',
          html: `<button type="button" class="map-district ${isSel ? 'is-selected' : ''} ${n === 0 ? 'is-empty' : ''}" aria-pressed="${isSel}" aria-label="${esc(d.name[lang])}: ${esc(f.t('catalog.districtStudios', { n }))}"><span class="map-district__name">${esc(d.name[lang])}</span><span class="map-district__count">${n}</span></button>`,
          iconSize: undefined,
          iconAnchor: [0, 0],
        });
        // Tanlangan tuman belgisi studiya nuqtalarini yopmasligi uchun biroz yuqoriga suriladi.
        const pos: [number, number] = isSel ? [d.center[0] + 0.012, d.center[1]] : d.center;
        L.marker(pos, { icon, keyboard: false, riseOnHover: true, zIndexOffset: isSel ? 500 : 0 })
          .on('click', () => onSelectRef.current?.(isSel ? '' : d.id))
          .addTo(g);
      }
    }

    for (const s of mode === 'districts' && !selected ? [] : studios) {
      const icon = L.divIcon({
        className: '',
        html: `<span class="map-pin map-pin--${s.type}"><span class="map-pin__dot"></span></span>`,
        iconSize: [28, 28],
        iconAnchor: [14, 26],
        popupAnchor: [0, -24],
      });
      const popup = `<a class="map-popup" href="${href(`/studiya/${s.id}`)}"><strong>${esc(s.name)}</strong><span>${esc(s.address[lang])}</span><span class="map-popup__price">${esc(f.price(s.pricePerHour))} ${esc(f.t('common.perHour'))}</span></a>`;
      const marker = L.marker(s.coords, { icon, title: s.name, zIndexOffset: 1000 }).bindPopup(popup, { closeButton: false, className: 'glass-popup' });
      marker.addTo(g);
      if (mode === 'single') marker.openPopup();
    }
  }, [mode, studios, counts, selected, lang]);

  // Tanlangan hududga uchib borish.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (mode === 'single' && studios[0]) {
      m.setView(studios[0].coords, 15, { animate: false });
      return;
    }
    const d = DISTRICTS.find((x) => x.id === selected);
    if (d) m.flyTo(d.center, 13, { duration: reduced ? 0 : 0.9 });
    else m.flyToBounds(TASHKENT_BOUNDS, { padding: [10, 10], duration: reduced ? 0 : 0.9 });
  }, [selected, mode, studios]);

  return <div ref={box} className={`tmap tmap--${mode}`} role="region" aria-label={label} />;
}
