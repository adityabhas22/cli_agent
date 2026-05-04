const programData = {
  software: {
    audience: "For engineers building apps & systems",
    title: "Modern Software & AI Engineering",
    rating: "4.8+ ★",
    ratings: "(25K+ ratings)",
    items: [
      "Strong engineering fundamentals: DSA, system design, backend architecture, and product-grade problem solving.",
      "AI woven into labs and assignments with an assistant that hints, critiques, and pair-programs.",
      "Generative AI specialization where you build, evaluate, and ship production AI features."
    ],
    role: "Forward deployed engineers embed with teams to build AI solutions inside real customer workflows."
  },
  data: {
    audience: "For engineers moving into data and ML",
    title: "Modern Data Science and ML with Specialisation in AI",
    rating: "4.7+ ★",
    ratings: "(15K+ ratings)",
    items: [
      "SQL, Python, statistics, machine learning, and MLOps taught as one connected system from raw data to deployed model.",
      "AI-native workflows integrated into labs so you learn to generate, validate, and refine AI outputs responsibly.",
      "Generative AI and AI engineering projects where you build, evaluate, and deploy useful production systems."
    ],
    role: "AI data scientists combine modeling, business judgment, and automation to convert messy data into decisions."
  },
  devops: {
    audience: "For engineers building scalable platforms",
    title: "DevOps, Cloud & AI Platform Engineering",
    rating: "4.7+ ★",
    ratings: "(8K+ ratings)",
    items: [
      "Linux, Kubernetes, CI/CD, Terraform, and AWS taught through practical deployment workflows.",
      "AI-native operations: observability, anomaly detection, and agentic automation for resilient systems.",
      "Build AI-powered infrastructure using modern cloud tooling, MLOps patterns, and security-first practices."
    ],
    role: "AIOps platform engineers design self-healing systems that monitor, automate, and optimize complex infrastructure."
  },
  aiml: {
    audience: "For engineers specializing in agentic AI",
    title: "Advanced AIML with Specialisation in Agentic AI",
    rating: "4.6+ ★",
    ratings: "(4K+ ratings)",
    items: [
      "Move from ML fundamentals to deep learning, NLP, computer vision, RAG, fine-tuning, and production deployment.",
      "Practice agentic system design with orchestration concepts, evaluation loops, guardrails, and tool use.",
      "Own the complete AI lifecycle end to end, from problem framing to monitoring deployed AI experiences."
    ],
    role: "AI engineers build intelligent product features, choose the right AI pattern, and integrate systems safely."
  }
};

const navToggle = document.querySelector("#navToggle");
const navMenu = document.querySelector("#navMenu");
const header = document.querySelector("#header");
const tabs = document.querySelectorAll(".program-tab");
const title = document.querySelector("#programTitle");
const audience = document.querySelector("#programAudience");
const buildList = document.querySelector("#programBuildList");
const role = document.querySelector("#programRole");
const rating = document.querySelector(".rating");
const callbackButtons = document.querySelectorAll(".callback-trigger");
const callbackForm = document.querySelector("#callbackForm");
const formNote = document.querySelector("#formNote");
const toast = document.querySelector("#toast");
const backToTop = document.querySelector("#backToTop");

function setMenu(open) {
  if (!navToggle || !navMenu) return;
  navToggle.classList.toggle("active", open);
  navMenu.classList.toggle("open", open);
  document.body.classList.toggle("menu-open", open);
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}

navToggle?.addEventListener("click", () => {
  setMenu(!navMenu.classList.contains("open"));
});

navMenu?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => setMenu(false));
});

window.addEventListener("scroll", () => {
  header?.classList.toggle("scrolled", window.scrollY > 8);
});

function renderProgram(key) {
  const program = programData[key];
  if (!program) return;

  tabs.forEach((tab) => {
    const active = tab.dataset.program === key;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });

  audience.textContent = program.audience;
  title.textContent = program.title;
  rating.innerHTML = `${program.rating} <small>${program.ratings}</small>`;
  buildList.innerHTML = program.items.map((item) => `<li>${item}</li>`).join("");
  role.textContent = program.role;
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => renderProgram(tab.dataset.program));
});

let toastTimer;
function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
}

callbackButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const form = document.querySelector("#masterclass");
    form?.scrollIntoView({ behavior: "smooth", block: "center" });
    showToast("Great choice. Share your details and we’ll arrange a callback.");
    setMenu(false);
  });
});

callbackForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(callbackForm);
  const name = String(data.get("name") || "").trim();
  const phone = String(data.get("phone") || "").trim();

  if (phone.replace(/\D/g, "").length < 8) {
    formNote.textContent = "Please enter a valid phone number.";
    formNote.style.color = "#ffd6d6";
    showToast("Please check the phone number before submitting.");
    return;
  }

  formNote.textContent = `Thanks${name ? `, ${name}` : ""}. A learning advisor will contact you soon.`;
  formNote.style.color = "#b8ffd7";
  callbackForm.reset();
  showToast("Callback request submitted successfully.");
});

backToTop?.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setMenu(false);
});

renderProgram("software");
