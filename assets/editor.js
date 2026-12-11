"use strict";

const personFields = { title: "Name", details: "Degree, research topic, role or affiliation", url: "Profile URL (optional)", photo: "Profile photo" };
const sections = {
  students: ["Current students", personFields],
  alumni: ["Alumni", personFields],
  collaborators: ["Collaborators", personFields],
  supervisor: ["Supervisor photo", { photo: "Profile photo" }],
  research: ["Research themes", { title: "Theme", description: "Description", icon: "Icon" }],
  dashboards: ["Dashboards", { title: "Dashboard title", details: "Description", url: "Share link", photo: "Dashboard thumbnail" }],
  publications: ["Publications", { title: "Paper title", details: "Authors", venue: "Journal", year: "Year", url: "DOI or paper URL" }],
  news: ["News", { title: "Headline", details: "Summary", date: "Date", url: "More information URL (optional)" }]
};
const data = structuredClone(window.LAB_CONTENT);
const picker = document.getElementById("section-picker");
const entries = document.getElementById("entries");
const status = document.getElementById("status");
const add = document.getElementById("add");
const contentForm = document.getElementById("content-form");
const download = contentForm.querySelector('button[type="submit"]');
const importFile = document.getElementById("import");
let pendingPhotos = 0;

function make(tag, value) {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  return node;
}

function option(value, label) {
  const node = make("option", label);
  node.value = value;
  return node;
}

function editPhoto(item, label) {
  const area = make("div");
  area.className = "photo-editor";
  const wrapper = make("label", label + " (optional, JPG, PNG or WebP)");
  const input = make("input");
  input.type = "file";
  input.accept = "image/jpeg,image/png,image/webp";
  wrapper.append(input);
  const preview = make("img");
  preview.alt = label + " preview";
  const remove = make("button", "Remove image");
  remove.type = "button";
  function update() {
    preview.hidden = remove.hidden = !item.photo;
    if (item.photo) preview.src = item.photo;
    else preview.removeAttribute("src");
  }
  remove.addEventListener("click", () => {
    item.photo = "";
    update();
    input.focus();
  });
  input.addEventListener("change", async () => {
    const file = input.files[0];
    if (!file) return;
    pendingPhotos += 1;
    input.disabled = download.disabled = importFile.disabled = true;
    try {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 12 * 1024 * 1024) {
        throw new Error("Unsupported image");
      }
      const image = await createImageBitmap(file);
      try {
        const scale = Math.min(1, 800 / Math.max(image.width, image.height));
        const canvas = make("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d", { alpha: false });
        context.fillStyle = "#f7fbfc";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        item.photo = canvas.toDataURL("image/jpeg", .84);
      } finally {
        image.close();
      }
      status.textContent = "Image added to this draft.";
    } catch {
      status.textContent = "Choose a readable JPG, PNG or WebP image under 12 MB.";
    } finally {
      input.value = "";
      input.disabled = false;
      pendingPhotos -= 1;
      download.disabled = importFile.disabled = pendingPhotos > 0;
      update();
      if (!area.isConnected) render();
    }
  });
  area.append(wrapper, preview, remove);
  update();
  return area;
}

function render() {
  const items = data[picker.value];
  const [, fields] = sections[picker.value];
  const supervisor = picker.value === "supervisor";
  add.hidden = supervisor;
  entries.replaceChildren();
  if (!items.length) entries.append(make("p", "No entries yet."));
  items.forEach((item, index) => {
    const card = make("fieldset");
    card.append(make("legend", item.title || "New entry"));
    for (const [key, label] of Object.entries(fields)) {
      if (key === "photo") {
        card.append(editPhoto(item, label));
        continue;
      }
      const wrapper = make("label", label);
      const input = make(key === "icon" ? "select" : ["details", "description"].includes(key) ? "textarea" : "input");
      if (key === "icon") {
        input.append(option("twin", "Digital twin"), option("geo", "Geospatial"), option("risk", "Hazards"), option("climate", "Environment"));
      }
      if (key === "url") input.type = "url";
      if (key === "date") input.placeholder = "e.g. 12 December 2026";
      if (key === "title") input.required = true;
      input.dataset.field = key;
      input.value = item[key] || (key === "icon" ? "geo" : "");
      input.addEventListener("input", () => {
        item[key] = input.value;
        if (key === "title") card.firstElementChild.textContent = input.value || "New entry";
      });
      wrapper.append(input);
      card.append(wrapper);
    }
    const remove = make("button", "Remove entry");
    remove.type = "button";
    remove.addEventListener("click", () => {
      items.splice(index, 1);
      render();
      (entries.children[index]?.querySelector("input") || add).focus();
      status.textContent = "Entry removed from this draft.";
    });
    if (!supervisor) card.append(remove);
    entries.append(card);
  });
}

Object.entries(sections).forEach(([key, [label]]) => picker.append(option(key, label)));
picker.addEventListener("change", render);
add.addEventListener("click", () => {
  const item = picker.value === "research" ? { title: "", icon: "geo" } : { title: "" };
  data[picker.value].push(item);
  render();
  entries.lastElementChild.querySelector("input").focus();
});

function parseEditorContent(source) {
  const imported = JSON.parse(source.trim().replace(/^window\.LAB_CONTENT\s*=\s*/, "").replace(/;$/, ""));
  const normalized = {};
  for (const [key, [, fields]] of Object.entries(sections)) {
    if (!(key in imported) && ["dashboards", "supervisor"].includes(key)) {
      normalized[key] = structuredClone(window.LAB_CONTENT[key]);
      continue;
    }
    if (!Array.isArray(imported[key]) || (key === "supervisor" && imported[key].length !== 1)) throw new Error("Missing section");
    normalized[key] = imported[key].map((entry) => {
      if (!entry || typeof entry.title !== "string") throw new Error("Invalid entry");
      const clean = Object.fromEntries(Object.keys(fields).map((field) => [field, typeof entry[field] === "string" ? entry[field] : ""]));
      if (clean.photo && !/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(clean.photo)) clean.photo = "";
      return { ...clean, title: entry.title };
    });
  }
  return normalized;
}

function replaceEditorContent(source) {
  Object.assign(data, parseEditorContent(source));
  render();
}

let importingContent = false;
importFile.addEventListener("change", async () => {
  if (!importFile.files.length) return;
  importingContent = true;
  try {
    replaceEditorContent(await importFile.files[0].text());
    status.textContent = "File imported into this draft.";
  } catch {
    status.textContent = "Choose a valid lab content file exported by this editor.";
  } finally {
    importingContent = false;
    importFile.value = "";
  }
});

function serializeEditorContent() {
  if (pendingPhotos || importingContent) {
    status.textContent = "Wait for the file to finish loading.";
    return;
  }
  for (const [key, items] of Object.entries(data)) {
    const invalid = items.findIndex(({ title, url }) => {
      if (!title.trim()) return true;
      if (!url?.trim()) return key === "dashboards";
      try { return !["https:", "http:"].includes(new URL(url).protocol); }
      catch { return true; }
    });
    if (invalid !== -1) {
      picker.value = key;
      render();
      entries.children[invalid].querySelector('[data-field="title"]').focus();
      status.textContent = key === "dashboards"
        ? "Every dashboard needs a title and a share link starting with https:// or http://."
        : "Each entry needs a title or name. Website links must start with https:// or http://.";
      return;
    }
  }
  const cleaned = Object.fromEntries(Object.entries(data).map(([key, items]) => [
    key,
    items.map((item) => Object.fromEntries(Object.entries(item).map(([field, value]) => [field, value.trim()])))
  ]));
  status.textContent = "";
  return "window.LAB_CONTENT = " + JSON.stringify(cleaned, null, 2) + ";\n";
}

contentForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const source = serializeEditorContent();
  if (!source) return;
  const blob = new Blob([source], { type: "text/javascript" });
  const href = URL.createObjectURL(blob);
  const link = make("a");
  link.href = href;
  link.download = "content.js";
  link.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
  status.textContent = "Backup download started.";
});

render();
