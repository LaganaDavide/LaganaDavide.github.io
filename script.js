// Personal info comes from profile.json (single source of truth, shared
// with world-3d.html, 2d.html and index.html). The DOM is populated before
// the event wiring below runs, so dynamically created elements (skill
// buttons/boxes) are handled like the static ones.
async function loadProfile() {
  const res = await fetch('profile.json');
  if (!res.ok) throw new Error('Impossibile caricare profile.json: ' + res.status);
  return res.json();
}

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function populateClassic(P) {
  const EN = P.en;

  document.title = `${P.name} ${EN.heroTitle} ${EN.heroTitleAccent} Portfolio`;
  document.getElementById('siteLogo').textContent = P.name;
  document.getElementById('heroTitle').innerHTML =
    `${esc(EN.heroTitle)} <span>${esc(EN.heroTitleAccent)}</span>`;
  document.getElementById('heroGoal').innerHTML = EN.goal;
  document.getElementById('socialGithub').href = P.github.url;
  document.getElementById('socialLinkedin').href = P.linkedin.url;

  const termLines = [
    ['whoami', P.name],
    ['work --current', P.employer],
    ['certifications', EN.certification],
    ['education', EN.education],
  ];
  document.getElementById('terminalWhoami').innerHTML = termLines
    .map(([cmd, out]) =>
      `<span class="terminal-prompt">$</span> <span class="terminal-cmd">${esc(cmd)}</span>\n` +
      `<span class="terminal-output">${esc(out)}</span>`)
    .join('\n');
  document.getElementById('profileImg').src = P.avatar;

  document.getElementById('skillsIntro').innerHTML = EN.about;

  const levels = Object.keys(P.skills);
  document.getElementById('skillsLevels').innerHTML = levels
    .map((lvl, i) =>
      `<button class="skills-level-btn${i ? '' : ' active'}" data-level="${lvl}">${esc(P.levels[lvl])}</button>`)
    .join('\n      ');
  document.getElementById('skillsRows').innerHTML = levels
    .map((lvl, i) => {
      const boxes = Object.entries(P.skills[lvl])
        .map(([key, value]) =>
          `<div class="skill-box"><h3>${esc(EN.categories[key])}</h3><p>${esc(value)}</p></div>`)
        .join('\n        ');
      return `<div class="skills-row" data-level="${lvl}"${i ? ' style="display:none;"' : ''}>\n        ${boxes}\n      </div>`;
    })
    .join('\n    ');
}

document.addEventListener('DOMContentLoaded', async function() {
  populateClassic(await loadProfile());

  // Mobile navigation (hamburger menu)
  const navToggle = document.getElementById('navToggle');
  const navMenu = document.getElementById('navMenu');

  function closeMobileMenu() {
    document.body.classList.remove('nav-open');
    if (navToggle) {
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', 'Apri menu');
      navToggle.textContent = '☰';
    }
  }

  if (navToggle) {
    navToggle.addEventListener('click', function() {
      const isOpen = document.body.classList.toggle('nav-open');
      navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      navToggle.setAttribute('aria-label', isOpen ? 'Chiudi menu' : 'Apri menu');
      navToggle.textContent = isOpen ? '✕' : '☰';
    });
  }

  // Close the mobile menu when returning to the desktop layout
  window.addEventListener('resize', function() {
    if (window.innerWidth > 768) {
      closeMobileMenu();
    }
  });

  // Smooth scrolling for navigation links
  const navLinks = document.querySelectorAll('nav a');

  navLinks.forEach(link => {
    link.addEventListener('click', function(e) {
      // Close the mobile menu when a link is clicked
      closeMobileMenu();

      const href = this.getAttribute('href');
      if (href && href.startsWith('#')) {
        if (href.length > 1) {
          const target = document.querySelector(href);
          if (target) {
            e.preventDefault();
            target.scrollIntoView({ behavior: 'smooth' });
          }
        } else {
          e.preventDefault();
        }
        return;
      }
      // Non-anchor link (e.g. Mondo 3D): let the browser navigate
    });
  });
  
  const projectsBtn = document.querySelector('.projects-btn');
  if (projectsBtn) {
    projectsBtn.addEventListener('click', function() {
      const terminalWork = document.querySelector('.terminal-work');
      if (terminalWork) {
        const profileImg = terminalWork.querySelector('.terminal-profile-img');
        const isVisible = terminalWork.style.display === 'block';
        if (isVisible) {
          terminalWork.style.display = 'none';
          if (profileImg) profileImg.style.display = 'none';
        } else {
          terminalWork.style.display = 'block';
          if (profileImg) profileImg.style.display = 'block';
          terminalWork.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    });
  }
  
  // Language toggle (desktop and mobile copies inside the hamburger menu)
  const langToggles = document.querySelectorAll('.lang');
  langToggles.forEach(langToggle => {
    langToggle.addEventListener('click', function() {
      // Toggle between languages, keeping both copies in sync
      const currentText = this.textContent;
      const nextText = currentText.includes('En | It') ? 'It | En' : 'En | It';
      langToggles.forEach(el => {
        el.textContent = nextText;
      });
      console.log(nextText === 'It | En' ? 'Switched to Italian' : 'Switched to English');
    });
  });

  // Cyberpunk theme toggle (desktop and mobile copies)
  const cyberpunkBtns = document.querySelectorAll('#cyberpunk-toggle, #cyberpunk-toggle-mobile');
  cyberpunkBtns.forEach(cyberpunkBtn => {
    cyberpunkBtn.addEventListener('click', function() {
      document.body.classList.toggle('cyberpunk-theme');

      // Change button text on both copies based on theme
      const isCyberpunk = document.body.classList.contains('cyberpunk-theme');
      cyberpunkBtns.forEach(btn => {
        btn.textContent = isCyberpunk ? 'DEFAULT' : 'CYBERPUNK';
        btn.title = isCyberpunk ? 'Switch to Default Theme' : 'Switch to Cyberpunk Theme';
      });
    });
  });

  // Close the mobile menu when a control inside it is clicked
  // ('nav a' does not cover button/div controls)
  const cyberpunkToggleMobile = document.querySelector('#cyberpunk-toggle-mobile');
  if (cyberpunkToggleMobile) {
    cyberpunkToggleMobile.addEventListener('click', function() {
      closeMobileMenu();
    });
  }

  const mobileLangToggles = document.querySelectorAll('.lang.mobile-only');
  mobileLangToggles.forEach(langToggle => {
    langToggle.addEventListener('click', function() {
      closeMobileMenu();
    });
  });
  
  // Simple animation for hero section
  const heroSection = document.querySelector('.hero');
  if (heroSection) {
    // Add a subtle fade-in effect
    heroSection.style.opacity = '0';
    heroSection.style.transition = 'opacity 1s ease-in-out';
    
    setTimeout(() => {
      heroSection.style.opacity = '1';
    }, 300);
  }
  
  // Social media buttons
  const socialButtons = document.querySelectorAll('.socials button');
  socialButtons.forEach(button => {
    button.addEventListener('click', function() {
      // Toggle highlight class
      this.classList.toggle('highlight');
      
      const platform = this.textContent;
      const isHighlighted = this.classList.contains('highlight');
      console.log(`${platform} is ${isHighlighted ? 'highlighted' : 'unhighlighted'}`);
      
      // In a real implementation, we would redirect to the appropriate social media profile
      // Example: window.open('https://github.com/username', '_blank');
    });
  });
  
  // Skill box highlighting
  const skillBoxes = document.querySelectorAll('.skill-box');
  skillBoxes.forEach(box => {
    box.addEventListener('click', function() {
      // Remove 'dark' class from all skill boxes
      skillBoxes.forEach(b => b.classList.remove('dark'));
      // Add 'dark' class only to the clicked skill box
      this.classList.add('dark');
      // Log which skill was clicked and its state
      const skillTitle = this.querySelector('h3').textContent;
    });
  });
  
  // Work item highlighting
  const workItems = document.querySelectorAll('.work-item');
  workItems.forEach(item => {
    item.addEventListener('click', function() {
      // Toggle highlight class
      this.classList.toggle('highlight');
      
      // Get the company name (second span)
      const spans = this.querySelectorAll('span');
      const company = spans.length > 1 ? spans[1].textContent : 'Unknown';
      
      const isHighlighted = this.classList.contains('highlight');
    });
  });
  
  // Skills level switcher
  const skillsLevelBtns = document.querySelectorAll('.skills-level-btn');
  const skillsRows = document.querySelectorAll('.skills-row');
  skillsLevelBtns.forEach(btn => {
    btn.addEventListener('click', function() {
      // Set active button
      skillsLevelBtns.forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      // Show the selected skills row
      const level = this.getAttribute('data-level');
      skillsRows.forEach(row => {
        if (row.getAttribute('data-level') === level) {
          row.style.display = 'block';
        } else {
          row.style.display = 'none';
        }
      });
    });
  });
});
