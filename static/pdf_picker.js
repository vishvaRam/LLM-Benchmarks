/**
 * PDF page picker shared by the playground and decisions pages.
 *
 * Uploading a PDF reads its page count, then renders only the pages inside the
 * chosen From/To range through the host page's process endpoint. The rendered
 * pages are sent in document order.
 */
function createPdfPicker(opts) {
  const {
    root,
    fileInput,
    endpoint,
    fileField = "file",
    accent = "emerald",
    onChange = () => {},
  } = opts;

  const grid = root.querySelector("[data-pdf-grid]");
  const status = root.querySelector("[data-pdf-status]");
  const dpiSelect = root.querySelector("[data-pdf-dpi]");
  const fromInput = root.querySelector("[data-pdf-from]");
  const toInput = root.querySelector("[data-pdf-to]");
  const allBtn = root.querySelector("[data-pdf-select-all]");
  const applyBtn = root.querySelector("[data-pdf-apply]");
  const clearBtn = root.querySelector("[data-pdf-clear]");

  const ACCENTS = {
    emerald: {
      text: "text-emerald-400",
    },
    purple: {
      text: "text-purple-400",
    },
  }[accent];

  let file = null;
  let pageCount = 0;
  let renderedDpi = null;
  let pages = []; // rendered page numbers, in document order
  let thumbnails = new Map();
  let externalImages = null; // images supplied by a preset / image URL
  let externalPages = [];
  let storedByPage = new Map(); // every page of a stored selection, by page number
  let imageOnly = false; // stored media with no page numbers behind it
  let runToken = 0;

  function setStatus(text, tone = "muted") {
    status.textContent = text;
    status.className = {
      muted: "text-slate-400",
      busy: `${ACCENTS?.text || "text-slate-300"} animate-pulse`,
      error: "text-red-400",
    }[tone];
  }

  function clampRange() {
    const total = Math.max(pageCount, 1);
    let from = parseInt(fromInput.value) || 1;
    let to = parseInt(toInput.value) || total;
    from = Math.min(Math.max(from, 1), total);
    to = Math.min(Math.max(to, from), total);
    fromInput.value = from;
    toInput.value = to;
    return { from, to };
  }

  function renderGrid() {
    grid.innerHTML = "";
    pages.forEach((pageNo) => {
      const cell = document.createElement("div");
      cell.className = "rounded border border-surface-600 bg-surface-900 p-1";
      cell.innerHTML = `
        <img src="${thumbnails.get(pageNo)}" alt="Page ${pageNo}"
          class="h-20 w-full object-contain rounded">
        <span class="block text-center text-[10px] font-mono text-slate-400 mt-0.5">p${pageNo}</span>
      `;
      grid.appendChild(cell);
    });
  }

  async function renderRange() {
    if (!file) return;
    const { from, to } = clampRange();
    const dpi = parseInt(dpiSelect.value) || 200;
    const token = ++runToken;

    const range = [];
    for (let p = from; p <= to; p += 1) range.push(p);

    setStatus(`Rendering pages ${from}–${to} at ${dpi} DPI...`, "busy");

    const formData = new FormData();
    formData.append(fileField, file);
    formData.append("pages", range.join(","));
    formData.append("dpi", dpi);

    try {
      const res = await fetch(endpoint, { method: "POST", body: formData });
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      const data = await res.json();
      if (token !== runToken) return;

      const numbers = data.page_numbers?.length
        ? data.page_numbers
        : (data.images || []).map((_, i) => from + i);

      pages = numbers;
      thumbnails = new Map(numbers.map((n, i) => [n, data.images[i]]));
      renderedDpi = dpi;
      externalImages = null;
      externalPages = [];
      storedByPage = new Map();
      imageOnly = false;
      setSourceNote(file.name);

      renderGrid();
      setStatus(
        `Rendered ${pages.length} page${pages.length === 1 ? "" : "s"} (${from}–${to}) at ${dpi} DPI.`,
      );
      onChange(pages.slice());
    } catch (err) {
      if (token !== runToken) return;
      setStatus(`PDF error: ${err.message}`, "error");
    }
  }

  function renderPdfVisibility() {
    root.classList.toggle("hidden", !file);
  }

  function setControlsEnabled(enabled) {
    [fromInput, toInput, dpiSelect, applyBtn, allBtn].forEach((el) => {
      if (!el) return;
      el.disabled = !enabled;
      el.classList.toggle("opacity-50", !enabled);
      el.classList.toggle("cursor-not-allowed", !enabled);
    });
  }

  /** Short note under the grid saying where the attachment came from. */
  function setSourceNote(text) {
    const note = root.querySelector("[data-pdf-source]");
    if (note) {
      note.textContent = text;
      note.classList.toggle("hidden", !text);
    }
  }

  function setHeaderLabel(text, showPdfBadge = true) {
    const header = root.querySelector("[data-pdf-header]");
    if (header) header.textContent = text;
    const badge = root.querySelector("[data-pdf-badge]");
    if (badge) badge.classList.toggle("hidden", !showPdfBadge);
  }

  /** Narrow the stored selection to whatever falls inside the chosen range. */
  function applyRangeToSelection() {
    const { from, to } = clampRange();
    const kept = externalPages.filter((p) => p >= from && p <= to);

    if (kept.length === 0) {
      setStatus(`No stored pages between ${from} and ${to}.`, "error");
      return;
    }

    selectExternalPages(kept);
  }

  /** Send every stored page again. */
  function applyFullSelection() {
    if (imageOnly) {
      setStatus("");
      onChange([]);
      return;
    }
    selectExternalPages(externalPages.slice());
  }

  /** Point the payload at `chosen`, keeping the full stored set for "All". */
  function selectExternalPages(chosen) {
    pages = chosen;
    externalImages = chosen.map((p) => storedByPage.get(p));
    thumbnails = new Map(chosen.map((p, i) => [p, externalImages[i]]));
    renderGrid();
    setStatus(
      `Sending pages ${formatRanges(pages)} (${pages.length} page${pages.length === 1 ? "" : "s"}).`,
    );
    onChange(pages.slice());
  }

  allBtn?.addEventListener("click", () => {
    // Preset / image selections have no file to re-render, so "All" just resends
    // everything that was stored.
    if (!file) {
      applyFullSelection();
      return;
    }
    if (!pageCount) return;
    fromInput.value = 1;
    toInput.value = pageCount;
    renderRange();
  });

  applyBtn?.addEventListener("click", () => {
    if (file) renderRange();
    else applyRangeToSelection();
  });

  [fromInput, toInput].forEach((input) => {
    input?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (file) renderRange();
        else applyRangeToSelection();
      }
    });
  });

  clearBtn?.addEventListener("click", reset);

  dpiSelect?.addEventListener("change", () => {
    if (file) renderRange();
  });

  fileInput.addEventListener("change", async (e) => {
    const picked = e.target.files[0];
    if (!picked) return;

    // The input also accepts plain images, which the host page handles itself.
    const isPdf =
      picked.type === "application/pdf" ||
      picked.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      root.classList.add("hidden");
      return;
    }

    file = picked;
    pageCount = 0;
    pages = [];
    thumbnails = new Map();
    renderedDpi = null;
    externalImages = null;
    externalPages = [];
    storedByPage = new Map();
    imageOnly = false;
    setSourceNote(picked.name);

    root.classList.remove("hidden");
    grid.innerHTML = "";
    setControlsEnabled(true);
    setHeaderLabel("Choose the page range to send");

    const probe = new FormData();
    probe.append(fileField, picked);
    probe.append("count_only", "true");

    setStatus("Reading PDF...", "busy");
    try {
      const res = await fetch(endpoint, { method: "POST", body: probe });
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      const data = await res.json();
      pageCount = data.total_pages || 0;
      if (!pageCount) throw new Error("PDF has no pages.");
    } catch (err) {
      setStatus(`PDF error: ${err.message}`, "error");
      return;
    }

    fromInput.value = 1;
    toInput.value = pageCount;
    if (fromInput) fromInput.max = pageCount;
    if (toInput) toInput.max = pageCount;

    await renderRange();
  });

  /**
   * Supply images the picker did not render itself — preset media or an image URL.
   * With `pageNumbers` they are treated as PDF pages of a stored document; without
   * them they are plain images, which the picker only displays.
   * `sourceNote` overrides the note describing where the media came from.
   */
  function setSelection(images, pageNumbers = [], sourceNote = "") {
    if (!images || images.length === 0) {
      reset();
      return;
    }
    file = null;
    externalImages = images.slice();
    externalPages = pageNumbers.slice(0, images.length);
    imageOnly = externalPages.length === 0;
    if (imageOnly) setSourceNote(sourceNote || "From the selected preset");

    pages = externalPages.slice();
    thumbnails = new Map(pages.map((n, i) => [n, externalImages[i]]));
    storedByPage = new Map(thumbnails);
    pageCount = pages.length;
    fromInput.value = pages.length ? pages[0] : 1;
    toInput.value = pages.length ? pages[pages.length - 1] : 1;

    renderGrid();
    root.classList.remove("hidden");
    setControlsEnabled(!imageOnly);
    setHeaderLabel(
      imageOnly ? "Attached image" : "Choose the stored page range to send",
      !imageOnly,
    );

    if (imageOnly) {
      const cell = document.createElement("div");
      cell.className = "rounded border border-surface-600 bg-surface-900 p-1";
      cell.innerHTML = `
        <img src="${externalImages[0]}" alt="Attachment"
          class="h-20 w-full object-contain rounded">
      `;
      grid.appendChild(cell);
      setStatus("");
      onChange([]);
      return;
    }

    setStatus(
      `Sending pages ${formatRanges(pages)} (${pages.length} page${pages.length === 1 ? "" : "s"}).`,
    );
    onChange(pages.slice());
  }

  /** Collapse page numbers into "1, 3–5" for status text. */
  function formatRanges(numbers) {
    const sorted = [...numbers].sort((a, b) => a - b);
    const parts = [];
    let start = sorted[0];
    let prev = sorted[0];

    for (let i = 1; i <= sorted.length; i += 1) {
      const current = sorted[i];
      if (current === prev + 1) {
        prev = current;
        continue;
      }
      if (start !== undefined) {
        parts.push(start === prev ? `${start}` : `${start}–${prev}`);
        start = current;
        prev = current;
      }
    }
    return parts.join(", ");
  }

  function getChosenImages() {
    return (
      externalImages || pages.map((p) => thumbnails.get(p)).filter(Boolean)
    );
  }

  function getChosenPages() {
    return pages.slice();
  }

  /** True for an uploaded PDF or a preset whose pages were stored as PDF pages. */
  function isPdf() {
    return Boolean(file) || (!imageOnly && externalPages.length > 0);
  }

  function reset() {
    file = null;
    pageCount = 0;
    pages = [];
    thumbnails = new Map();
    renderedDpi = null;
    externalImages = null;
    externalPages = [];
    storedByPage = new Map();
    imageOnly = false;
    setSourceNote("");
    if (fileInput) fileInput.value = "";
    if (grid) grid.innerHTML = "";
    setControlsEnabled(true);
    setHeaderLabel("Choose the page range to send");
    renderPdfVisibility();
    setStatus("");
    onChange([]);
  }

  renderPdfVisibility();
  setStatus("");

  return { getChosenImages, getChosenPages, setSelection, reset, isPdf };
}
