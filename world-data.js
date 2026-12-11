// Content of the 3D portfolio world: info panels + buildings layout.
// All text comes from the original 2D site (index.html / classic.html).

export const PANELS = {
  about: {
    title: 'ABOUT',
    html: `
      <img src="./assets/avatar.jpg" alt="Profile" class="panel-img" />
      <p>Hello! I'm <strong>Davide</strong>, I'm a <strong>software engineer</strong>.<br/>
      More than <strong>5 years</strong> experience.</p>
      <p class="panel-quote">&gt; My goal is to <em>write maintainable, clean</em>, and
      <em>understandable code</em> to make the development process enjoyable.</p>
    `
  },
  profile: {
    title: 'PROFILE',
    html: `
      <div class="panel-terminal">
        <div><span class="p-prompt">$</span> <span class="p-cmd">whoami</span></div>
        <div class="p-out">Davide Lagan&agrave;</div>
        <div><span class="p-prompt">$</span> <span class="p-cmd">work --current</span></div>
        <div class="p-out">NTT DATA ITALIA - Software Engineer</div>
        <div><span class="p-prompt">$</span> <span class="p-cmd">certifications</span></div>
        <div class="p-out">Certified Azure Developer AZ-900 (Microsoft)</div>
        <div><span class="p-prompt">$</span> <span class="p-cmd">education</span></div>
        <div class="p-out">University of Pisa - BSc Computer Science</div>
      </div>
    `
  },
  skills: {
    title: 'SKILLS',
    html: `
      <div class="skills-levels panel-levels">
        <button class="skills-level-btn active" data-level="senior">Senior</button>
        <button class="skills-level-btn" data-level="junior">Junior</button>
        <button class="skills-level-btn" data-level="basic">Basic</button>
      </div>
      <div class="skills-row panel-level" data-level="senior">
        <div class="skill-box"><h3>Languages</h3><p>C# / Typescript / SQL</p></div>
        <div class="skill-box"><h3>Framework</h3><p>Angular / .Net</p></div>
        <div class="skill-box"><h3>Tools</h3><p>Azure / Git / Copilot / Visual Studio / Visual Studio Code / Microsoft SQL Server</p></div>
      </div>
      <div class="skills-row panel-level" data-level="junior" style="display:none;">
        <div class="skill-box"><h3>Languages</h3><p>Python</p></div>
        <div class="skill-box"><h3>Library</h3><p>Matplotlib / Numpy</p></div>
        <div class="skill-box"><h3>Tools</h3><p>Jupiter</p></div>
      </div>
      <div class="skills-row panel-level" data-level="basic" style="display:none;">
        <div class="skill-box"><h3>Languages</h3><p>Java / PHP</p></div>
        <div class="skill-box"><h3>Library</h3><p>PyTorch</p></div>
        <div class="skill-box"><h3>Tools</h3><p>AWS</p></div>
      </div>
    `
  },
  contacts: {
    title: 'CONTACTS',
    html: `
      <div class="panel-contacts">
        <a href="https://github.com/LaganaDavide" target="_blank" rel="noopener" class="panel-link">[ GitHub ]&nbsp;&nbsp;github.com/LaganaDavide</a>
        <a href="https://www.linkedin.com/in/davide-lagan%C3%A0-16789814a/?locale=en_US" target="_blank" rel="noopener" class="panel-link">[ LinkedIn ]&nbsp;&nbsp;davide-lagan&agrave;</a>
      </div>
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
  lines: ['DAVIDE LAGANÀ', 'SOFTWARE ENGINEER']
};

// Street extents used for ground, colliders and building placement.
export const STREET = {
  halfWidth: 4,      // narrow asphalt strip — the street is pedestrian-only
  walkOuter: 7,      // outer edge of the sidewalks (buildings start here)
  minZ: -64,
  maxZ: 64
};