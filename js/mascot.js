/* ============================================================================
   tambay. — Original Mascot (Tambi) & Custom Flat-Vector SVG Artwork
   Includes: Tambi (5 poses), 8+ Campus motifs, 5 Transport modes,
   6 Category hero banners, and crisp UI icons.
   ============================================================================ */

/**
 * Render Tambi — friendly flat-vector blue mascot (expressive eyes, cute round
 * drop/cloud silhouette, tiny hands/feet, switchable pose states).
 * @param {'welcome'|'search'|'analyzing'|'celebrate'|'empty'} pose
 * @param {{ className?: string }} options
 */
export function renderTambi(pose = 'welcome', options = {}) {
  const cls = options.className ? ` ${options.className}` : '';

  const baseBody = `
    <!-- Soft shadow -->
    <ellipse cx="75" cy="128" rx="34" ry="7" fill="rgba(18,128,184,0.16)" />
    <!-- Feet -->
    <ellipse cx="58" cy="121" rx="13" ry="7.5" fill="#FFC800" />
    <ellipse cx="92" cy="121" rx="13" ry="7.5" fill="#FFC800" />
    <!-- Cute Antenna / Sprout Pin -->
    <path d="M75 26 C75 16, 86 12, 92 17 C86 23, 79 25, 75 26 Z" fill="#58CC02" />
    <circle cx="74" cy="24" r="4.5" fill="#1899D6" />
    <!-- Body silhouette (rounded blue pill-mascot) -->
    <path d="M32 76 C32 41, 51 24, 75 24 C99 24, 118 41, 118 76 C118 106, 102 121, 75 121 C48 121, 32 106, 32 76 Z" fill="#1CB0F6" />
    <!-- Bottom 3D rim -->
    <path d="M34 86 C37 109, 53 121, 75 121 C97 121, 113 109, 116 86 C109 102, 95 110, 75 110 C55 110, 41 102, 34 86 Z" fill="#1280B8" opacity="0.55" />
    <!-- Soft belly patch -->
    <ellipse cx="75" cy="92" rx="28" ry="20" fill="#52C8FF" />
    <!-- Highlight sheen -->
    <ellipse cx="56" cy="42" rx="10" ry="5" transform="rotate(-24 56 42)" fill="#7AD8FF" opacity="0.8" />
    <!-- Cheeks -->
    <ellipse cx="47" cy="77" rx="7" ry="4.5" fill="#FF7E8B" opacity="0.65" />
    <ellipse cx="103" cy="77" rx="7" ry="4.5" fill="#FF7E8B" opacity="0.65" />
  `;

  if (pose === 'welcome') {
    return `
      <svg class="tambi-svg${cls}" viewBox="0 0 150 140" fill="none" aria-hidden="true">
        <g class="tambi-bob">
          <!-- Waving Left Arm -->
          <g class="tambi-wave">
            <path d="M36 80 L17 58" stroke="#1899D6" stroke-width="14" stroke-linecap="round" />
            <circle cx="15" cy="56" r="7" fill="#39BEFF" />
          </g>
          <!-- Right Arm -->
          <path d="M113 80 L127 92" stroke="#1899D6" stroke-width="14" stroke-linecap="round" />
          ${baseBody}
          <!-- Happy Eyes -->
          <circle cx="60" cy="65" r="10.5" fill="#FFFFFF" />
          <circle cx="90" cy="65" r="10.5" fill="#FFFFFF" />
          <circle cx="62" cy="64" r="5.5" fill="#142636" />
          <circle cx="92" cy="64" r="5.5" fill="#142636" />
          <circle cx="64" cy="62" r="2" fill="#FFFFFF" />
          <circle cx="94" cy="62" r="2" fill="#FFFFFF" />
          <!-- Cheerful Smile -->
          <path d="M64 78 Q75 91 86 78" stroke="#142636" stroke-width="4" stroke-linecap="round" fill="none" />
          <!-- Sparkles -->
          <path d="M126 30 L128 36 L134 38 L128 40 L126 46 L124 40 L118 38 L124 36 Z" fill="#FFC800" />
        </g>
      </svg>
    `;
  }

  if (pose === 'search') {
    return `
      <svg class="tambi-svg${cls}" viewBox="0 0 150 140" fill="none" aria-hidden="true">
        <g class="tambi-bob">
          <path d="M36 84 L22 96" stroke="#1899D6" stroke-width="13" stroke-linecap="round" />
          <path d="M113 80 L126 68" stroke="#1899D6" stroke-width="13" stroke-linecap="round" />
          ${baseBody}
          <!-- Curious Eyes -->
          <circle cx="60" cy="65" r="11" fill="#FFFFFF" />
          <circle cx="90" cy="65" r="11" fill="#FFFFFF" />
          <circle cx="64" cy="66" r="5.5" fill="#142636" />
          <circle cx="94" cy="66" r="5.5" fill="#142636" />
          <circle cx="66" cy="64" r="2" fill="#FFFFFF" />
          <circle cx="96" cy="64" r="2" fill="#FFFFFF" />
          <!-- Raised brow -->
          <path d="M51 50 Q60 45 68 50" stroke="#1280B8" stroke-width="3.5" stroke-linecap="round" />
          <path d="M82 52 Q90 49 99 52" stroke="#1280B8" stroke-width="3.5" stroke-linecap="round" />
          <!-- Small "o" mouth -->
          <ellipse cx="75" cy="82" rx="5.5" ry="5" fill="#142636" />
          <!-- Magnifying Glass -->
          <g transform="translate(103 50)">
            <line x1="12" y1="22" x2="26" y2="38" stroke="#E5A900" stroke-width="6" stroke-linecap="round" />
            <circle cx="4" cy="12" r="15" fill="#FFFFFF" fill-opacity="0.72" stroke="#FFC800" stroke-width="5" />
            <path d="M-4 6 A9 9 0 0 1 6 3" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" />
          </g>
        </g>
      </svg>
    `;
  }

  if (pose === 'analyzing') {
    return `
      <svg class="tambi-svg${cls}" viewBox="0 0 160 140" fill="none" aria-hidden="true">
        <g class="tambi-bob">
          <path d="M36 82 L22 92" stroke="#1899D6" stroke-width="13" stroke-linecap="round" />
          <path d="M113 82 L127 72" stroke="#1899D6" stroke-width="13" stroke-linecap="round" />
          ${baseBody}
          <!-- Tracking Pupils behind Round Reading Glasses -->
          <circle cx="60" cy="65" r="10.5" fill="#FFFFFF" />
          <circle cx="90" cy="65" r="10.5" fill="#FFFFFF" />
          <g class="tambi-pupil">
            <circle cx="60" cy="65" r="5.2" fill="#142636" />
            <circle cx="90" cy="65" r="5.2" fill="#142636" />
            <circle cx="62" cy="63" r="1.8" fill="#FFFFFF" />
            <circle cx="92" cy="63" r="1.8" fill="#FFFFFF" />
          </g>
          <!-- Round Reading Glasses -->
          <circle cx="60" cy="65" r="13.5" stroke="#142636" stroke-width="3.6" fill="rgba(255,255,255,0.16)" />
          <circle cx="90" cy="65" r="13.5" stroke="#142636" stroke-width="3.6" fill="rgba(255,255,255,0.16)" />
          <path d="M73.5 64 Q75 61 76.5 64" stroke="#142636" stroke-width="3.2" stroke-linecap="round" />
          <path d="M46.5 63 L36 60" stroke="#142636" stroke-width="3" stroke-linecap="round" />
          <path d="M103.5 63 L114 60" stroke="#142636" stroke-width="3" stroke-linecap="round" />
          <!-- Focused smile -->
          <path d="M67 82 Q75 86 84 80" stroke="#142636" stroke-width="3.5" stroke-linecap="round" fill="none" />
          <!-- Sweeping Magnifying Glass (outer group positions, inner group animates) -->
          <g transform="translate(104 52)">
            <g class="tambi-mag">
              <line x1="11" y1="20" x2="25" y2="37" stroke="#E5A900" stroke-width="6.5" stroke-linecap="round" />
              <line x1="11" y1="20" x2="25" y2="37" stroke="#FFC800" stroke-width="3.5" stroke-linecap="round" />
              <circle cx="3" cy="11" r="16" fill="#E6F7FF" fill-opacity="0.7" stroke="#FFC800" stroke-width="5" />
              <path d="M-5 5 A9 9 0 0 1 6 1" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" />
            </g>
          </g>
        </g>
      </svg>
    `;
  }

  if (pose === 'celebrate') {
    return `
      <svg class="tambi-svg${cls}" viewBox="0 0 150 140" fill="none" aria-hidden="true">
        <g class="tambi-celebrate">
          <!-- Arms Raised -->
          <path d="M36 74 L16 44" stroke="#1899D6" stroke-width="14" stroke-linecap="round" />
          <circle cx="15" cy="41" r="7" fill="#39BEFF" />
          <path d="M114 74 L134 44" stroke="#1899D6" stroke-width="14" stroke-linecap="round" />
          <circle cx="135" cy="41" r="7" fill="#39BEFF" />
          ${baseBody}
          <!-- Joyful Closed Arc Eyes -->
          <path d="M51 66 Q60 54 69 66" stroke="#142636" stroke-width="4.5" stroke-linecap="round" fill="none" />
          <path d="M81 66 Q90 54 99 66" stroke="#142636" stroke-width="4.5" stroke-linecap="round" fill="none" />
          <!-- Big Open Grin -->
          <path d="M60 76 Q75 97 90 76 Z" fill="#142636" />
          <path d="M66 86 Q75 92 84 86" fill="#FF7E8B" />
          <!-- Sparkles & Confetti -->
          <path d="M24 22 L26 28 L32 30 L26 32 L24 38 L22 32 L16 30 L22 28 Z" fill="#FFC800" />
          <path d="M126 18 L128 24 L134 26 L128 28 L126 34 L124 28 L118 26 L124 24 Z" fill="#58CC02" />
          <circle cx="38" cy="14" r="4" fill="#FF4B4B" />
          <circle cx="110" cy="12" r="4" fill="#FFC800" />
          <rect x="46" y="18" width="7" height="4" rx="2" transform="rotate(-20 46 18)" fill="#A560E8" />
        </g>
      </svg>
    `;
  }

  // 'empty' pose — playful shrug
  return `
    <svg class="tambi-svg${cls}" viewBox="0 0 150 140" fill="none" aria-hidden="true">
      <g class="tambi-bob">
        <!-- Shrugged Arms -->
        <path d="M36 82 L16 74" stroke="#1899D6" stroke-width="13" stroke-linecap="round" />
        <path d="M114 82 L134 74" stroke="#1899D6" stroke-width="13" stroke-linecap="round" />
        ${baseBody}
        <!-- Slightly tilted eyes -->
        <circle cx="60" cy="65" r="10" fill="#FFFFFF" />
        <circle cx="90" cy="65" r="10" fill="#FFFFFF" />
        <circle cx="60" cy="68" r="5" fill="#142636" />
        <circle cx="90" cy="68" r="5" fill="#142636" />
        <path d="M51 51 L67 48" stroke="#1280B8" stroke-width="3.5" stroke-linecap="round" />
        <path d="M83 48 L99 51" stroke="#1280B8" stroke-width="3.5" stroke-linecap="round" />
        <!-- Wavy shrug mouth -->
        <path d="M64 81 Q70 77 75 81 Q80 85 86 81" stroke="#142636" stroke-width="3.5" stroke-linecap="round" fill="none" />
        <!-- Question bubble -->
        <circle cx="122" cy="30" r="13" fill="#FFC800" />
        <text x="122" y="36" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="16" fill="#142636">?</text>
      </g>
    </svg>
  `;
}

/**
 * Distinct flat-vector architectural SVG illustration for each campus card.
 */
export function renderCampusArt(campusId) {
  const motifs = {
    'gordon-college': `
      <rect width="80" height="80" fill="#DDF3FF"/>
      <circle cx="62" cy="18" r="10" fill="#FFC800"/>
      <path d="M0 62 Q25 54 46 62 T80 60 V80 H0 Z" fill="#58CC02"/>
      <rect x="16" y="30" width="48" height="36" rx="4" fill="#1CB0F6"/>
      <rect x="12" y="25" width="56" height="8" rx="3" fill="#1280B8"/>
      <rect x="24" y="38" width="9" height="12" rx="2" fill="#FFFFFF"/>
      <rect x="36" y="38" width="9" height="12" rx="2" fill="#FFFFFF"/>
      <rect x="48" y="38" width="9" height="12" rx="2" fill="#FFFFFF"/>
      <rect x="33" y="54" width="14" height="14" rx="2" fill="#0E3350"/>
      <path d="M0 72 Q20 68 40 73 T80 71 V80 H0 Z" fill="#39BEFF"/>
    `,
    'columban-college': `
      <rect width="80" height="80" fill="#E3F2FD"/>
      <path d="M0 64 L22 44 L44 64 Z" fill="#7AD8FF"/>
      <path d="M36 64 L58 38 L80 64 Z" fill="#52C8FF"/>
      <rect x="14" y="34" width="52" height="34" rx="4" fill="#FFFFFF" stroke="#1899D6" stroke-width="2.5"/>
      <rect x="32" y="18" width="16" height="18" rx="2" fill="#1CB0F6"/>
      <rect x="38" y="11" width="4" height="10" rx="1" fill="#FFC800"/>
      <rect x="35" y="13" width="10" height="3.5" rx="1" fill="#FFC800"/>
      <path d="M33 68 V54 A7 7 0 0 1 47 54 V68 Z" fill="#1899D6"/>
      <rect x="20" y="42" width="8" height="10" rx="2" fill="#FFC800"/>
      <rect x="52" y="42" width="8" height="10" rx="2" fill="#FFC800"/>
      <rect x="0" y="66" width="80" height="14" fill="#58CC02"/>
    `,
    'up-diliman': `
      <rect width="80" height="80" fill="#E8F5E9"/>
      <circle cx="16" cy="22" r="11" fill="#58CC02"/>
      <circle cx="66" cy="25" r="12" fill="#58CC02"/>
      <rect x="0" y="64" width="80" height="16" fill="#58CC02"/>
      <rect x="14" y="30" width="52" height="36" fill="#FFFFFF" stroke="#46A302" stroke-width="2"/>
      <rect x="10" y="26" width="60" height="6" rx="2" fill="#A52A2A"/>
      <rect x="20" y="36" width="5" height="30" fill="#DCE6EE"/>
      <rect x="30" y="36" width="5" height="30" fill="#DCE6EE"/>
      <rect x="45" y="36" width="5" height="30" fill="#DCE6EE"/>
      <rect x="55" y="36" width="5" height="30" fill="#DCE6EE"/>
      <rect x="36" y="48" width="8" height="18" rx="3" fill="#FFC800"/>
    `,
    'ust': `
      <rect width="80" height="80" fill="#FFF8DC"/>
      <rect x="0" y="66" width="80" height="14" fill="#58CC02"/>
      <rect x="18" y="34" width="44" height="34" rx="3" fill="#FFFFFF" stroke="#E5A900" stroke-width="2.5"/>
      <path d="M22 34 L40 14 L58 34 Z" fill="#FFC800"/>
      <rect x="36" y="18" width="8" height="16" rx="2" fill="#FFFFFF"/>
      <circle cx="40" cy="24" r="3" fill="#1899D6"/>
      <path d="M25 68 V50 A5 5 0 0 1 35 50 V68 Z" fill="#E5A900"/>
      <path d="M45 68 V50 A5 5 0 0 1 55 50 V68 Z" fill="#E5A900"/>
      <rect x="36" y="48" width="8" height="20" rx="2" fill="#142636"/>
    `,
    'admu': `
      <rect width="80" height="80" fill="#E0F2FE"/>
      <rect x="0" y="64" width="80" height="16" fill="#58CC02"/>
      <rect x="16" y="36" width="48" height="30" rx="3" fill="#FFFFFF" stroke="#1899D6" stroke-width="2"/>
      <rect x="32" y="18" width="16" height="48" rx="2" fill="#1899D6"/>
      <circle cx="40" cy="30" r="5" fill="#FFC800"/>
      <path d="M26 36 L40 24 L54 36 Z" fill="#1280B8"/>
      <rect x="20" y="46" width="8" height="8" rx="1.5" fill="#7AD8FF"/>
      <rect x="52" y="46" width="8" height="8" rx="1.5" fill="#7AD8FF"/>
    `,
    'dlsu': `
      <rect width="80" height="80" fill="#E8F8E5"/>
      <rect x="0" y="66" width="80" height="14" fill="#58CC02"/>
      <rect x="12" y="30" width="56" height="38" rx="3" fill="#FFFFFF" stroke="#46A302" stroke-width="2"/>
      <rect x="18" y="36" width="6" height="32" fill="#DCE6EE"/>
      <rect x="29" y="36" width="6" height="32" fill="#DCE6EE"/>
      <rect x="45" y="36" width="6" height="32" fill="#DCE6EE"/>
      <rect x="56" y="36" width="6" height="32" fill="#DCE6EE"/>
      <rect x="10" y="24" width="60" height="8" rx="2" fill="#58CC02"/>
      <rect x="36" y="50" width="8" height="18" rx="1" fill="#46A302"/>
    `,
    'slu-baguio': `
      <rect width="80" height="80" fill="#E3F4FA"/>
      <path d="M0 64 L24 30 L48 64 Z" fill="#46A302"/>
      <path d="M40 64 L62 24 L80 64 Z" fill="#58CC02"/>
      <rect x="18" y="38" width="44" height="28" rx="4" fill="#1CB0F6"/>
      <path d="M12 38 L40 22 L68 38 Z" fill="#FF4B4B"/>
      <rect x="26" y="46" width="9" height="10" rx="2" fill="#FFFFFF"/>
      <rect x="45" y="46" width="9" height="10" rx="2" fill="#FFFFFF"/>
      <rect x="0" y="66" width="80" height="14" fill="#1280B8" opacity="0.2"/>
    `,
    'usc-cebu': `
      <rect width="80" height="80" fill="#EBF7EE"/>
      <circle cx="18" cy="18" r="9" fill="#FFC800"/>
      <rect x="0" y="65" width="80" height="15" fill="#58CC02"/>
      <rect x="14" y="30" width="52" height="36" rx="4" fill="#FFFFFF" stroke="#46A302" stroke-width="2.5"/>
      <rect x="14" y="26" width="52" height="8" rx="2" fill="#46A302"/>
      <rect x="22" y="40" width="10" height="12" rx="2" fill="#58CC02"/>
      <rect x="35" y="40" width="10" height="12" rx="2" fill="#58CC02"/>
      <rect x="48" y="40" width="10" height="12" rx="2" fill="#58CC02"/>
      <rect x="34" y="54" width="12" height="12" rx="2" fill="#FFC800"/>
    `,
  };

  const body = motifs[campusId] || `
    <rect width="80" height="80" fill="#E3F3FF"/>
    <rect x="0" y="65" width="80" height="15" fill="#58CC02"/>
    <rect x="18" y="32" width="44" height="34" rx="4" fill="#1CB0F6"/>
    <path d="M14 32 L40 16 L66 32 Z" fill="#1280B8"/>
    <rect x="28" y="44" width="24" height="22" rx="3" fill="#FFFFFF"/>
    <circle cx="40" cy="26" r="4" fill="#FFC800"/>
  `;

  return `<svg viewBox="0 0 80 80" width="100%" height="100%" aria-hidden="true">${body}</svg>`;
}

/**
 * Custom flat-vector SVG illustrations for all 5 transport modes.
 */
export function renderTransportArt(modeId) {
  const art = {
    walk: `
      <svg viewBox="0 0 96 72" width="100%" height="100%" aria-hidden="true">
        <ellipse cx="48" cy="64" rx="24" ry="5" fill="rgba(28,176,246,0.18)"/>
        <circle cx="48" cy="17" r="9" fill="#1CB0F6"/>
        <path d="M48 27 L43 44 L33 61" stroke="#1899D6" stroke-width="7" stroke-linecap="round"/>
        <path d="M43 44 L58 49 L62 62" stroke="#1280B8" stroke-width="7" stroke-linecap="round"/>
        <path d="M46 31 L62 39" stroke="#FFC800" stroke-width="6" stroke-linecap="round"/>
        <path d="M46 31 L31 40" stroke="#39BEFF" stroke-width="6" stroke-linecap="round"/>
        <rect x="36" y="29" width="16" height="17" rx="5" fill="#1CB0F6"/>
      </svg>
    `,
    tricycle: `
      <svg viewBox="0 0 96 72" width="100%" height="100%" aria-hidden="true">
        <ellipse cx="48" cy="63" rx="36" ry="5" fill="rgba(28,176,246,0.16)"/>
        <!-- Sidecar cab -->
        <rect x="18" y="22" width="38" height="30" rx="8" fill="#1CB0F6"/>
        <path d="M14 24 H58" stroke="#1280B8" stroke-width="5" stroke-linecap="round"/>
        <rect x="24" y="28" width="24" height="14" rx="4" fill="#DFF4FF"/>
        <rect x="18" y="42" width="38" height="5" fill="#FFC800"/>
        <!-- Motorcycle tail -->
        <path d="M56 38 L72 38 L78 52 H56 Z" fill="#FF4B4B"/>
        <circle cx="72" cy="28" r="5" fill="#1899D6"/>
        <!-- Wheels -->
        <circle cx="28" cy="54" r="9" fill="var(--art-ink)"/>
        <circle cx="28" cy="54" r="4" fill="var(--art-hub)"/>
        <circle cx="72" cy="54" r="9" fill="var(--art-ink)"/>
        <circle cx="72" cy="54" r="4" fill="var(--art-hub)"/>
      </svg>
    `,
    jeepney: `
      <svg viewBox="0 0 96 72" width="100%" height="100%" aria-hidden="true">
        <ellipse cx="48" cy="64" rx="40" ry="5" fill="rgba(28,176,246,0.16)"/>
        <!-- Main body -->
        <path d="M12 24 H66 L74 36 H84 V54 H12 Z" fill="#FFC800"/>
        <rect x="12" y="41" width="72" height="5" fill="#FF4B4B"/>
        <rect x="12" y="46" width="72" height="4" fill="#1CB0F6"/>
        <!-- Roof rack -->
        <rect x="16" y="19" width="48" height="5" rx="2.5" fill="#1280B8"/>
        <!-- Windows -->
        <rect x="18" y="28" width="14" height="10" rx="2" fill="#DFF4FF"/>
        <rect x="36" y="28" width="14" height="10" rx="2" fill="#DFF4FF"/>
        <rect x="54" y="28" width="12" height="10" rx="2" fill="#DFF4FF"/>
        <!-- Headlight -->
        <circle cx="82" cy="43" r="3" fill="#FFFFFF"/>
        <!-- Wheels -->
        <circle cx="27" cy="55" r="9" fill="var(--art-ink)"/>
        <circle cx="27" cy="55" r="4" fill="var(--art-hub)"/>
        <circle cx="69" cy="55" r="9" fill="var(--art-ink)"/>
        <circle cx="69" cy="55" r="4" fill="var(--art-hub)"/>
      </svg>
    `,
    bike: `
      <svg viewBox="0 0 96 72" width="100%" height="100%" aria-hidden="true">
        <ellipse cx="48" cy="64" rx="36" ry="4.5" fill="rgba(88,204,2,0.18)"/>
        <circle cx="25" cy="50" r="13" stroke="var(--art-ink)" stroke-width="5" fill="none"/>
        <circle cx="71" cy="50" r="13" stroke="var(--art-ink)" stroke-width="5" fill="none"/>
        <path d="M25 50 L43 32 L63 32 L71 50" stroke="#58CC02" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" fill="none"/>
        <path d="M25 50 L48 50 L63 32" stroke="#58CC02" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" fill="none"/>
        <path d="M48 50 L40 26" stroke="#1CB0F6" stroke-width="4.5" stroke-linecap="round"/>
        <line x1="34" y1="26" x2="46" y2="26" stroke="var(--art-ink)" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M63 32 L60 22 H69" stroke="var(--art-ink)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <circle cx="25" cy="50" r="3" fill="#FFC800"/>
        <circle cx="71" cy="50" r="3" fill="#FFC800"/>
      </svg>
    `,
    car: `
      <svg viewBox="0 0 96 72" width="100%" height="100%" aria-hidden="true">
        <ellipse cx="48" cy="64" rx="38" ry="5" fill="rgba(165,96,232,0.16)"/>
        <path d="M22 36 L30 22 H64 L74 36 Z" fill="#1CB0F6"/>
        <rect x="12" y="34" width="72" height="20" rx="8" fill="#1899D6"/>
        <rect x="30" y="25" width="16" height="9" rx="2" fill="#DFF4FF"/>
        <rect x="50" y="25" width="14" height="9" rx="2" fill="#DFF4FF"/>
        <rect x="76" y="40" width="7" height="5" rx="2" fill="#FFC800"/>
        <circle cx="28" cy="55" r="9" fill="var(--art-ink)"/>
        <circle cx="28" cy="55" r="4" fill="var(--art-hub)"/>
        <circle cx="68" cy="55" r="9" fill="var(--art-ink)"/>
        <circle cx="68" cy="55" r="4" fill="var(--art-hub)"/>
      </svg>
    `,
  };
  return art[modeId] || art.walk;
}

/**
 * Wide flat-vector hero banner rendered inside the Spot Detail Sheet.
 */
export function renderCategoryBanner(category) {
  const banners = {
    'Cafe': `
      <svg viewBox="0 0 420 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="420" height="150" fill="#FFE6C2"/>
        <rect y="114" width="420" height="36" fill="#E6A962"/>
        <circle cx="350" cy="36" r="24" fill="#FFC800" opacity="0.7"/>
        <!-- Awning -->
        <path d="M0 0 H420 V28 Q390 42 360 28 Q330 42 300 28 Q270 42 240 28 Q210 42 180 28 Q150 42 120 28 Q90 42 60 28 Q30 42 0 28 Z" fill="#FF9600"/>
        <!-- Steam -->
        <path d="M188 58 Q182 48 190 38" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" fill="none" opacity="0.85"/>
        <path d="M210 54 Q216 44 208 34" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" fill="none" opacity="0.85"/>
        <!-- Coffee Cup -->
        <path d="M236 74 H246 A12 12 0 0 1 246 98 H236" stroke="#FFFFFF" stroke-width="8" fill="none"/>
        <rect x="166" y="64" width="72" height="54" rx="14" fill="#FFFFFF"/>
        <rect x="174" y="72" width="56" height="10" rx="5" fill="#7A4419"/>
        <ellipse cx="202" cy="118" rx="48" ry="8" fill="#142636" opacity="0.14"/>
        <!-- Croissant -->
        <ellipse cx="106" cy="108" rx="28" ry="12" fill="#D4842A"/>
        <ellipse cx="304" cy="96" rx="18" ry="22" fill="#1CB0F6"/>
        <rect x="298" y="62" width="12" height="16" rx="3" fill="#58CC02"/>
      </svg>
    `,
    'Food Court': `
      <svg viewBox="0 0 420 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="420" height="150" fill="#FFE0E0"/>
        <rect y="114" width="420" height="36" fill="#FF8C8C"/>
        <!-- Bunting -->
        <path d="M0 16 Q210 56 420 16" stroke="#D43636" stroke-width="3" fill="none"/>
        <polygon points="70,27 92,31 78,48" fill="#FFC800"/>
        <polygon points="150,36 172,38 160,56" fill="#1CB0F6"/>
        <polygon points="246,38 268,36 258,56" fill="#58CC02"/>
        <polygon points="326,31 348,27 340,48" fill="#FFC800"/>
        <!-- Rice Bowl & Dumplings -->
        <path d="M148 80 H272 A62 42 0 0 1 148 80 Z" fill="#FF4B4B"/>
        <rect x="148" y="74" width="124" height="10" rx="5" fill="#D43636"/>
        <circle cx="190" cy="68" r="18" fill="#FFFFFF"/>
        <circle cx="220" cy="64" r="20" fill="#FFFFFF"/>
        <circle cx="242" cy="70" r="12" fill="#58CC02"/>
        <line x1="210" y1="62" x2="270" y2="34" stroke="#7A4419" stroke-width="5" stroke-linecap="round"/>
        <line x1="216" y1="66" x2="276" y2="42" stroke="#7A4419" stroke-width="5" stroke-linecap="round"/>
      </svg>
    `,
    'Carinderia': `
      <svg viewBox="0 0 420 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="420" height="150" fill="#FFF3C4"/>
        <rect y="114" width="420" height="36" fill="#E5A900"/>
        <!-- Serving pots -->
        <rect x="76" y="74" width="76" height="44" rx="10" fill="#1CB0F6"/>
        <rect x="70" y="68" width="88" height="10" rx="5" fill="#1280B8"/>
        <rect x="172" y="66" width="76" height="52" rx="10" fill="#FF4B4B"/>
        <rect x="166" y="60" width="88" height="10" rx="5" fill="#D43636"/>
        <rect x="268" y="74" width="76" height="44" rx="10" fill="#58CC02"/>
        <rect x="262" y="68" width="88" height="10" rx="5" fill="#46A302"/>
        <!-- Steam swirls -->
        <path d="M114 58 Q108 46 116 36" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" fill="none"/>
        <path d="M210 50 Q204 38 212 28" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" fill="none"/>
        <path d="M306 58 Q300 46 308 36" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" fill="none"/>
      </svg>
    `,
    'Study Hub': `
      <svg viewBox="0 0 420 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="420" height="150" fill="#DDF3FF"/>
        <rect y="116" width="420" height="34" fill="#1899D6"/>
        <!-- Desk lamp -->
        <path d="M90 116 L98 62 L132 48" stroke="#142636" stroke-width="6" stroke-linecap="round" fill="none"/>
        <path d="M118 48 L148 34 L156 58 Z" fill="#FFC800"/>
        <polygon points="122,56 154,58 176,116 106,116" fill="#FFC800" opacity="0.22"/>
        <!-- Laptop -->
        <rect x="176" y="64" width="96" height="46" rx="8" fill="#142636"/>
        <rect x="184" y="72" width="80" height="30" rx="4" fill="#1CB0F6"/>
        <rect x="162" y="108" width="124" height="8" rx="4" fill="#FFFFFF"/>
        <!-- Stacked Books -->
        <rect x="296" y="92" width="64" height="12" rx="4" fill="#58CC02"/>
        <rect x="302" y="80" width="54" height="12" rx="4" fill="#FF4B4B"/>
        <rect x="298" y="104" width="68" height="12" rx="4" fill="#FFC800"/>
      </svg>
    `,
    'Park': `
      <svg viewBox="0 0 420 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="420" height="150" fill="#E6F8DF"/>
        <circle cx="348" cy="34" r="22" fill="#FFC800"/>
        <path d="M0 106 Q120 82 240 106 T420 96 V150 H0 Z" fill="#58CC02"/>
        <!-- Trees -->
        <rect x="82" y="68" width="12" height="42" rx="4" fill="#7A4419"/>
        <circle cx="88" cy="54" r="28" fill="#46A302"/>
        <circle cx="110" cy="60" r="20" fill="#58CC02"/>
        <rect x="294" y="64" width="12" height="46" rx="4" fill="#7A4419"/>
        <circle cx="300" cy="48" r="30" fill="#46A302"/>
        <!-- Bench -->
        <rect x="168" y="84" width="84" height="12" rx="4" fill="#E5A900"/>
        <rect x="168" y="100" width="84" height="8" rx="3" fill="#FFC800"/>
        <rect x="176" y="96" width="8" height="24" rx="2" fill="#142636"/>
        <rect x="236" y="96" width="8" height="24" rx="2" fill="#142636"/>
      </svg>
    `,
    'Mall': `
      <svg viewBox="0 0 420 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="420" height="150" fill="#F2E6FF"/>
        <rect y="114" width="420" height="36" fill="#A560E8"/>
        <!-- Shopping Bag -->
        <path d="M180 56 A30 28 0 0 1 240 56" stroke="#8240C4" stroke-width="8" fill="none" stroke-linecap="round"/>
        <rect x="156" y="54" width="108" height="68" rx="14" fill="#A560E8"/>
        <rect x="156" y="54" width="108" height="14" rx="7" fill="#C48BFF"/>
        <circle cx="210" cy="92" r="14" fill="#FFC800"/>
        <!-- Building silhouettes -->
        <rect x="52" y="48" width="66" height="68" rx="6" fill="#FFFFFF" stroke="#A560E8" stroke-width="3"/>
        <rect x="64" y="60" width="16" height="16" rx="3" fill="#1CB0F6"/>
        <rect x="90" y="60" width="16" height="16" rx="3" fill="#FFC800"/>
        <rect x="302" y="42" width="66" height="74" rx="6" fill="#FFFFFF" stroke="#A560E8" stroke-width="3"/>
        <rect x="314" y="56" width="42" height="14" rx="3" fill="#58CC02"/>
      </svg>
    `,
  };
  return banners[category] || banners['Cafe'];
}

/**
 * Crisp inline UI icon library.
 */
export function renderIcon(name) {
  const icons = {
    sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>`,
    moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>`,
    back: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`,
    search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.8-3.8"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>`,
    x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>`,
    plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
    minus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M5 12h14"/></svg>`,
    recenter: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="8"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/></svg>`,
    pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>`,
    clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>`,
    calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>`,
    coffee: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 0 1 0 8h-1M3 8h14v7a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V8zM6 3v2M10 3v2M14 3v2"/></svg>`,
    book: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
    sparkle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/></svg>`,
    upload: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5M4 19h16"/></svg>`,
    shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    upvote: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>`,
    flag: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 22V4h11l-1.5 4.5L16 13H5"/></svg>`,
    edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>`,
    trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>`,
    school: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>`,
    collapse: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/><path d="M5 4v16"/></svg>`,
    list: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>`,
    route: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H13a3 3 0 0 0 0-6h-2a3 3 0 0 1 0-6h4.5"/></svg>`,
    replay: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`,
    key: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4"/><path d="M10.9 12.1L20 3M17 6l3 3M14.5 8.5l2.5 2.5"/></svg>`,
    volumeOn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/></svg>`,
    volumeOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`,
    sliders: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="9" cy="6" r="2.2" fill="var(--surface)"/><circle cx="15" cy="12" r="2.2" fill="var(--surface)"/><circle cx="10" cy="18" r="2.2" fill="var(--surface)"/></svg>`,
    logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
    user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-3.8 3.6-6.5 8-6.5s8 2.7 8 6.5"/></svg>`,
    chevronUp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>`,
    chevronDown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>`,
  };
  return icons[name] || '';
}
