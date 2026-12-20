// Content of the 3D portfolio world: info panels + buildings layout.
// All personal info is fetched from profile.json (single source of truth,
// shared with classic.html, 2d.html and index.html). Top-level await is
// fine here: world.js imports this module inside <script type="module">.

export const PROFILE = await (await fetch('./profile.json')).json();
const P = PROFILE;
const EN = P.en;

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Skill rows use .skills-row.panel-level with data-level; the first level
// is visible, the others hidden — world.js wireSkillTabs() toggles them.
const LEVELS = Object.keys(P.skills);
const skillRows = LEVELS.map(
  (lvl, i) => `
      <div class="skills-row panel-level" data-level="${lvl}"${i ? ' style="display:none;"' : ''}>
        ${Object.entries(P.skills[lvl])
          .map(
            ([key, value]) =>
              `<div class="skill-box"><h3>${esc(EN.categories[key])}</h3><p>${esc(value)}</p></div>`
          )
          .join('')}
      </div>`
).join('');

export const PANELS = {
  about: {
    title: 'ABOUT',
    html: `
      <img src="${P.avatar}" alt="Profile" class="panel-img" />
      <p>${EN.about}</p>
      <p class="panel-quote">&gt; ${EN.goal}</p>
    `
  },
  profile: {
    title: 'PROFILE',
    html: `
      <div class="panel-terminal">
        <div><span class="p-prompt">$</span> <span class="p-cmd">whoami</span></div>
        <div class="p-out">${esc(P.name)}</div>
        <div><span class="p-prompt">$</span> <span class="p-cmd">work --current</span></div>
        <div class="p-out">${esc(P.employer)}</div>
        <div><span class="p-prompt">$</span> <span class="p-cmd">certifications</span></div>
        <div class="p-out">${esc(EN.certification)}</div>
        <div><span class="p-prompt">$</span> <span class="p-cmd">education</span></div>
        <div class="p-out">${esc(EN.education)}</div>
      </div>
    `
  },
  skills: {
    title: 'SKILLS',
    html: `
      <div class="skills-levels panel-levels">
        ${LEVELS.map(
          (lvl, i) =>
            `<button class="skills-level-btn${i ? '' : ' active'}" data-level="${lvl}">${esc(P.levels[lvl])}</button>`
        ).join('')}
      </div>
      ${skillRows}
    `
  },
  contacts: {
    title: 'CONTACTS',
    html: `
      <div class="panel-contacts">
        <a href="${P.github.url}" target="_blank" rel="noopener" class="panel-link">[ GitHub ]&nbsp;&nbsp;github.com/${esc(P.github.handle)}</a>
        <a href="${P.linkedin.url}" target="_blank" rel="noopener" class="panel-link">[ LinkedIn ]&nbsp;&nbsp;${esc(P.linkedin.label)}</a>
      </div>
    `
  },
  obelisco: {
    title: 'IL MONUMENTO',
    html: `
      <p>Monumento eretto in onore di <strong>tutti quelli che passano di qui</strong> ogni giorno.</p>
      <p class="panel-quote">&gt; "L'altezza non è tutto. Ma aiuta." — autore anonimo</p>
      <p>Ammirare da distanza di sicurezza. Non nutrire. Non arrampicarsi.</p>
    `
  }
};

// Street layout: the road runs along the z axis, skyscrapers line both
// sides. Info banners hang from brackets off the building facades (x=±7),
// elevated above head height; every sign faces -z so it is readable with
// the fixed camera orientation.
export const KIOSKS = [
  { id: 'about',    label: 'ABOUT',    jp: '概要',   x: -5.6, z: -24 },
  { id: 'profile',  label: 'PROFILE',  jp: '経歴',   x:  5.6, z:  -8 },
  { id: 'skills',   label: 'SKILLS',   jp: 'スキル', x: -5.6, z:   8 },
  { id: 'contacts', label: 'CONTACTS', jp: '連絡先', x:  5.6, z:  24 }
];

// Monument billboard at the north end of the street.
export const MONUMENT = {
  z: -52,
  lines: [P.name.toUpperCase(), EN.jobTitle.toUpperCase()]
};

// Easter-egg monument standing in the middle of the pedestrian street.
export const OBELISK = { x: 0, z: 0 };

// Street extents used for ground, colliders and building placement.
export const STREET = {
  halfWidth: 4,      // narrow asphalt strip — the street is pedestrian-only
  walkOuter: 7,      // outer edge of the sidewalks (buildings start here)
  minZ: -64,
  maxZ: 64
};
