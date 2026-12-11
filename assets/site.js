"use strict";

const content = window.LAB_CONTENT;
const icons = { twin: "▧", geo: "◎", risk: "◈", climate: "✳" };

function element(tag, value, className) {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  if (className) node.className = className;
  return node;
}

function safeLink(value) {
  try {
    const candidate = new URL(value);
    return ["https:", "http:"].includes(candidate.protocol) ? candidate.href : "";
  } catch {
    return "";
  }
}

function showPhoto(container, source) {
  if (!/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(source ?? "")) return;
  const image = element("img");
  image.alt = "";
  image.loading = "lazy";
  image.addEventListener("load", () => container.classList.add("has-photo"), { once: true });
  image.addEventListener("error", () => image.remove(), { once: true });
  container.append(image);
  image.src = source;
}

function renderRecords(targetId, entries, { empty, people = false } = {}) {
  const target = document.getElementById(targetId);
  if (!entries.length && empty) target.append(element("p", empty));
  entries.forEach((entry) => {
    const row = element("article", null, people ? "record member" : "record");
    const body = element("div");
    if (people) {
      const initials = entry.title.trim().split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("");
      const portrait = element("div", null, "member-photo");
      portrait.setAttribute("aria-hidden", "true");
      portrait.append(element("span", initials));
      showPhoto(portrait, entry.photo);
      row.append(portrait);
    }
    const metadata = [entry.venue, entry.year, entry.date].filter(Boolean).join(" · ");
    if (metadata) body.append(element("p", metadata, "eyebrow"));
    const title = element(people ? "h4" : "h3");
    const href = safeLink(entry.url);
    if (href) {
      const link = element("a", entry.title);
      link.href = href;
      title.append(link);
    } else {
      title.textContent = entry.title;
    }
    body.append(title);
    if (entry.details) body.append(element("p", entry.details));
    row.append(body);
    target.append(row);
  });
}

content.research.forEach((topic) => {
  const card = element("article", null, "theme");
  const icon = element("span", icons[topic.icon] || icons.geo, "theme-icon");
  icon.setAttribute("aria-hidden", "true");
  card.append(icon, element("h3", topic.title), element("p", topic.description));
  document.getElementById("themes").append(card);
});

showPhoto(document.getElementById("supervisor-photo"), content.supervisor?.[0]?.photo);
renderRecords("students", content.students, { empty: "Student profiles are pending.", people: true });
renderRecords("alumni", content.alumni, { empty: "Alumni profiles are pending.", people: true });
renderRecords("collaborators", content.collaborators, { people: true });
renderRecords("publications-list", content.publications);
renderRecords("news-list", content.news);

document.getElementById("collaborators-section").hidden = !content.collaborators.length;
document.getElementById("news").hidden = !content.news.length;
if (content.news.length) {
  const contact = document.querySelector('nav a[href="#contact"]');
  const link = element("a", "News");
  link.href = "#news";
  contact.before(link);
}

const dashboardList = document.getElementById("dashboard-list");
for (const dashboard of content.dashboards ?? []) {
  const href = safeLink(dashboard.url);
  if (!href) continue;
  const card = element("article", null, "dashboard-card");
  const graphic = element("div", null, "dashboard-art");
  graphic.setAttribute("aria-hidden", "true");
  showPhoto(graphic, dashboard.photo);
  const body = element("div", null, "dashboard-body");
  const title = element("h3", dashboard.title);
  const link = element("a", "Open dashboard", "text-link");
  link.href = href;
  link.setAttribute("aria-label", "Open " + dashboard.title);
  body.append(title);
  if (dashboard.details) body.append(element("p", dashboard.details));
  body.append(link);
  card.append(graphic, body);
  dashboardList.append(card);
}
document.getElementById("dashboard-empty").hidden = dashboardList.childElementCount > 0;
