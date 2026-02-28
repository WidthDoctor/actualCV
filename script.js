const experienceContainer = document.getElementById("experience-list");
const tabsContainer = document.querySelector(".tabs");
const skillsPanel = document.getElementById("skills-panel");
const actionButtons = document.querySelectorAll(".action-btn[data-action]");
const prefersReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;
let cvData = null;
let currentSkillCategory = null;
let savedSkillCategoryBeforePrint = null;
let lastHapticAt = 0;

const profileMeta = {
  name: "Anton Popov",
  phone: "+48 500 560 146",
  email: "anton.popov.dev@gmail.com",
  github: "https://github.com/WidthDoctor",
  linkedin: "https://www.linkedin.com/in/anton-popov/",
  languages: "Polski, Rosyjski, Angielski",
  availability: "Zmiany, pełen etat",
};

const labels = {
  frontend: "Frontend",
  backend: "Backend",
  tools: "Narzędzia",
};

function triggerHaptic(kind = "light") {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.vibrate !== "function"
  ) {
    return;
  }

  const now = Date.now();
  if (now - lastHapticAt < 90) {
    return;
  }
  lastHapticAt = now;

  const patterns = {
    light: 10,
    medium: 18,
    strong: [20, 30, 20],
  };

  const pattern = patterns[kind] || patterns.light;
  navigator.vibrate(pattern);
}

function createExperienceItem(item, index) {
  const card = document.createElement("article");
  card.className = "experience-card";
  card.setAttribute("role", "listitem");

  const bodyId = `exp-body-${index}`;

  card.innerHTML = `
    <div class="exp__header">
      <div>
        <h3 class="exp__title">${item.position} • ${item.company}</h3>
        <p class="exp__meta">${item.period}</p>
      </div>
      <button class="exp__toggle" aria-expanded="false" aria-controls="${bodyId}">Pokaż</button>
    </div>
    <div class="exp__body" id="${bodyId}" hidden>
      <ul>
        ${item.responsibilities.map((entry) => `<li>${entry}</li>`).join("")}
      </ul>
    </div>
  `;

  const toggle = card.querySelector(".exp__toggle");
  const body = card.querySelector(".exp__body");
  card.tabIndex = 0;

  const openBody = () => {
    if (!body.hidden && toggle.getAttribute("aria-expanded") === "true") {
      return;
    }

    body.hidden = false;
    body.classList.add("is-open");

    if (prefersReducedMotion) {
      body.style.maxHeight = "none";
      body.style.opacity = "1";
      return;
    }

    body.style.maxHeight = "0px";
    body.style.opacity = "0";

    requestAnimationFrame(() => {
      body.style.maxHeight = `${body.scrollHeight}px`;
      body.style.opacity = "1";
    });

    const onOpenEnd = (event) => {
      if (event.propertyName !== "max-height") {
        return;
      }

      body.style.maxHeight = "none";
      body.removeEventListener("transitionend", onOpenEnd);
    };

    body.addEventListener("transitionend", onOpenEnd);
  };

  const closeBody = () => {
    if (body.hidden) {
      return;
    }

    if (prefersReducedMotion) {
      body.classList.remove("is-open");
      body.style.maxHeight = "0px";
      body.style.opacity = "0";
      body.hidden = true;
      return;
    }

    body.style.maxHeight = `${body.scrollHeight}px`;
    body.style.opacity = "1";

    requestAnimationFrame(() => {
      body.classList.remove("is-open");
      body.style.maxHeight = "0px";
      body.style.opacity = "0";
    });

    const onCloseEnd = (event) => {
      if (event.propertyName !== "max-height") {
        return;
      }

      body.hidden = true;
      body.removeEventListener("transitionend", onCloseEnd);
    };

    body.addEventListener("transitionend", onCloseEnd);
  };

  const setExpandedState = (expand) => {
    toggle.setAttribute("aria-expanded", String(expand));
    toggle.textContent = expand ? "Ukryj" : "Pokaż";

    if (expand) {
      openBody();
      return;
    }

    closeBody();
  };

  const toggleExpandedState = () => {
    const expanded = toggle.getAttribute("aria-expanded") === "true";
    setExpandedState(!expanded);
    triggerHaptic(expanded ? "light" : "medium");
  };

  toggle.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleExpandedState();
  });

  card.addEventListener("click", () => {
    toggleExpandedState();
  });

  card.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggleExpandedState();
    }
  });

  return card;
}

function renderSkillsTabs(skillsData) {
  const categories = Object.keys(skillsData);

  categories.forEach((category, index) => {
    const button = document.createElement("button");
    button.className = "tab";
    button.type = "button";
    button.setAttribute("role", "tab");
    button.setAttribute("aria-selected", index === 0 ? "true" : "false");
    button.dataset.category = category;
    button.textContent = `${labels[category] || category} (${skillsData[category].length})`;

    button.addEventListener("click", () =>
      setActiveCategory(category, skillsData),
    );
    button.addEventListener("click", () => {
      triggerHaptic("light");
    });
    tabsContainer.appendChild(button);
  });

  setActiveCategory(categories[0], skillsData);
}

function setActiveCategory(category, skillsData) {
  currentSkillCategory = category;
  const tabs = tabsContainer.querySelectorAll(".tab");

  tabs.forEach((tab) => {
    const isActive = tab.dataset.category === category;
    tab.setAttribute("aria-selected", String(isActive));
  });

  skillsPanel.innerHTML = `
    <h3>${labels[category] || category}</h3>
    <ul>${skillsData[category].map((skill) => `<li>${skill}</li>`).join("")}</ul>
  `;
}

function renderAllSkillsForPrint(skillsData) {
  const html = Object.entries(skillsData)
    .map(
      ([category, items]) =>
        `<h3>${labels[category] || category}</h3><ul>${items
          .map((skill) => `<li>${skill}</li>`)
          .join("")}</ul>`,
    )
    .join("");

  skillsPanel.innerHTML = html;
}

function buildATSText(data) {
  const experiences = data.experience
    .map(
      (item) =>
        `${item.position} | ${item.company} | ${item.period}\n${item.responsibilities
          .map((entry) => `- ${entry}`)
          .join("\n")}`,
    )
    .join("\n\n");

  const skills = Object.entries(data.skills)
    .map(
      ([category, items]) =>
        `${labels[category] || category}: ${items.join(", ")}`,
    )
    .join("\n");

  return `${profileMeta.name}\nTelefon: ${profileMeta.phone}\nEmail: ${profileMeta.email}\nGitHub: ${profileMeta.github}\nLinkedIn: ${profileMeta.linkedin}\nJęzyki: ${profileMeta.languages}\nDyspozycyjność: ${profileMeta.availability}\n\nDOŚWIADCZENIE\n${experiences}\n\nUMIEJĘTNOŚCI\n${skills}`;
}

function downloadATSText() {
  if (!cvData) {
    return;
  }

  const content = buildATSText(cvData);
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "Anton-Popov-CV-ATS.txt";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

actionButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const action = button.dataset.action;

    if (action === "pdf") {
      triggerHaptic("strong");
      window.print();
      return;
    }

    if (action === "ats") {
      triggerHaptic("medium");
      downloadATSText();
    }
  });
});

document.querySelectorAll(".hero__nav a").forEach((link) => {
  link.addEventListener("click", () => {
    triggerHaptic("light");
  });
});

window.addEventListener("beforeprint", () => {
  if (!cvData) {
    return;
  }

  savedSkillCategoryBeforePrint = currentSkillCategory;
  renderAllSkillsForPrint(cvData.skills);
});

window.addEventListener("afterprint", () => {
  if (!cvData || !savedSkillCategoryBeforePrint) {
    return;
  }

  setActiveCategory(savedSkillCategoryBeforePrint, cvData.skills);
  savedSkillCategoryBeforePrint = null;
});

async function initializeCV() {
  try {
    const response = await fetch("skills.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error("Nie udało się pobrać danych CV.");
    }

    const data = await response.json();
    cvData = data;

    data.experience.forEach((item, index) => {
      experienceContainer.appendChild(createExperienceItem(item, index));
    });

    renderSkillsTabs(data.skills);
  } catch (error) {
    experienceContainer.innerHTML =
      "<p>Wystąpił problem podczas wczytywania doświadczenia.</p>";
    skillsPanel.innerHTML =
      "<p>Wystąpił problem podczas wczytywania umiejętności.</p>";
    console.error(error);
  }
}

initializeCV();
