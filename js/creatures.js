/* ── звери ─────────────────────────────────────────────────────
   Минималистичные контуры. Одна линия, никакой заливки —
   чтобы стояли рядом со спектрограммами и не спорили с ними.
   ──────────────────────────────────────────────────────────── */

const wrap = (vb, body) =>
  `<svg class="beast" viewBox="${vb}" fill="none" stroke="currentColor"
        stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"
        aria-hidden="true">${body}</svg>`;

export const CREATURES = {

  bee: wrap('0 -20 150 100', `
    <ellipse cx="14" cy="40" rx="11" ry="10"/>
    <path d="M8 31 Q3 18 8 9"/><path d="M18 30 Q19 16 27 8"/>
    <path d="M28 30 Q30 24 36 22" stroke-width="1.3"/>
    <ellipse cx="42" cy="38" rx="18" ry="16"/>
    <ellipse cx="88" cy="40" rx="32" ry="21"/>
    <path d="M72 24 Q68 40 72 56"/><path d="M88 20 Q84 40 88 60"/>
    <path d="M104 23 Q100 40 104 57"/>
    <path d="M119 40 L133 45"/>
    <path d="M46 22 Q62 -6 96 -12 Q78 6 68 20"/>
    <path d="M50 20 Q74 4 106 6 Q84 18 70 24"/>
    <path d="M32 52 L22 70"/><path d="M46 54 L42 74"/><path d="M62 54 L64 72"/>`),

  chickadee: wrap('0 0 145 105', `
    <path d="M34 44 Q30 20 54 14 Q84 8 96 34 Q108 58 132 76 Q120 80 112 76
             Q118 86 112 90 Q92 84 74 76 Q52 70 42 58 Q34 52 34 44 Z"/>
    <path d="M34 44 L16 40 L34 36"/>
    <circle cx="52" cy="30" r="2.4" fill="currentColor"/>
    <path d="M40 20 Q58 10 78 18" stroke-width="1.2"/>
    <path d="M40 46 Q52 54 66 52" stroke-width="1.2"/>
    <path d="M64 74 L62 92"/><path d="M78 78 L78 96"/>`),

  tit: wrap('0 0 145 105', `
    <path d="M36 42 Q32 18 56 12 Q86 6 98 32 Q110 56 134 74 Q122 78 114 74
             Q120 84 114 88 Q94 82 76 74 Q54 68 44 56 Q36 50 36 42 Z"/>
    <path d="M36 42 L18 38 L36 34"/>
    <circle cx="54" cy="28" r="2.4" fill="currentColor"/>
    <path d="M44 16 Q62 8 82 16" stroke-width="1.2"/>
    <path d="M52 30 Q54 48 58 62" stroke-width="1.2"/>
    <path d="M66 72 L64 90"/><path d="M80 76 L80 94"/>`),

  drongo: wrap('0 0 180 115', `
    <path d="M30 40 Q26 18 48 12 Q74 6 86 28 Q94 44 108 54
             Q140 66 172 56 Q156 72 142 76 Q156 88 160 104
             Q132 86 110 72 Q96 64 86 54 Q64 60 46 54 Q32 48 30 40 Z"/>
    <path d="M30 40 L13 36 L30 32"/>
    <circle cx="46" cy="28" r="2.4" fill="currentColor"/>
    <path d="M54 68 L52 86"/><path d="M68 70 L68 88"/>`),

  spermwhale: wrap('0 0 250 120', `
    <path d="M16 22 Q14 12 22 16 Q26 18 26 24"/>
    <path d="M18 26 Q120 14 176 30 Q206 40 218 34 Q230 50 224 66
             Q236 62 246 52 Q244 74 224 84 Q196 96 150 96
             Q92 96 44 88 Q18 82 14 66 Q10 42 18 26 Z"/>
    <path d="M14 66 Q52 76 104 78" stroke-width="1.3"/>
    <path d="M186 30 Q194 22 202 30" stroke-width="1.4"/>
    <path d="M104 80 Q124 96 120 110 Q108 98 100 84" stroke-width="1.4"/>
    <circle cx="34" cy="48" r="2.3" fill="currentColor"/>`),

  dolphin: wrap('0 0 220 112', `
    <path d="M6 62 L34 52 Q44 34 74 28 Q114 20 152 38 Q186 54 214 44
             Q202 60 214 78 Q184 66 150 76 Q110 88 74 78 Q44 70 34 58 Z"/>
    <path d="M108 26 Q120 4 138 2 Q132 18 130 28"/>
    <path d="M78 76 Q84 96 76 106 Q68 92 66 78" stroke-width="1.4"/>
    <path d="M34 52 Q42 56 34 58" stroke-width="1.2"/>
    <circle cx="46" cy="46" r="2.2" fill="currentColor"/>`),

  crow: wrap('0 0 170 115', `
    <path d="M28 46 Q22 22 48 16 Q80 10 96 32 Q106 50 124 62 Q146 72 164 66
             Q150 80 136 82 Q146 92 148 104 Q122 90 104 78 Q92 70 84 60
             Q62 66 44 58 Q30 52 28 46 Z"/>
    <path d="M28 46 L4 44 L28 36"/>
    <circle cx="44" cy="30" r="2.6" fill="currentColor"/>
    <path d="M60 74 L58 94"/><path d="M76 78 L76 98"/>
    <path d="M48 98 L92 98" stroke="#3A3C3B"/>`),

  humpback: wrap('0 0 245 125', `
    <path d="M12 44 Q22 20 60 16 Q120 10 176 34 Q210 48 236 38
             Q224 56 236 74 Q206 62 174 70 Q120 84 62 74 Q24 66 12 44 Z"/>
    <path d="M150 30 Q158 20 168 28" stroke-width="1.3"/>
    <path d="M74 70 Q58 102 20 116 Q44 94 56 66" stroke-width="1.5"/>
    <path d="M104 74 Q108 96 100 106" stroke-width="1.3"/>
    <path d="M16 34 Q26 30 36 34" stroke-width="1.2"/>
    <path d="M20 52 Q40 58 62 60" stroke-width="1.1"/>
    <circle cx="30" cy="42" r="2.2" fill="currentColor"/>`)
};

export function beast(name, cls = '') {
  const svg = CREATURES[name];
  if (!svg) return '';
  return `<span class="beast-wrap ${cls}">${svg}</span>`;
}
