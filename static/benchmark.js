document.addEventListener("DOMContentLoaded", () => {
  const endpointSelect = document.getElementById("endpointSelect");
  const modelInput = document.getElementById("modelInput");
  const modelChips = document.getElementById("modelChips");
  const templateChips = document.getElementById("templateChips");
  const promptInput = document.getElementById("promptInput");
  const systemPrompt = document.getElementById("systemPrompt");
  const imageUrl = document.getElementById("imageUrl");
  const imageFileInput = document.getElementById("imageFileInput");
  const uploadLabel = document.getElementById("uploadLabel");
  const clearImageBtn = document.getElementById("clearImageBtn");
  const imagePreviewContainer = document.getElementById(
    "imagePreviewContainer",
  );
  const previewThumbs = document.getElementById("previewThumbs");
  const imageMeta = document.getElementById("imageMeta");
  const templateBadge = document.getElementById("templateBadge");
  const pageCountBadge = document.getElementById("pageCountBadge");

  const temperature = document.getElementById("temperature");
  const topP = document.getElementById("topP");
  const maxTokens = document.getElementById("maxTokens");
  const thinkingBudget = document.getElementById("thinkingBudget");
  const warmupRequests = document.getElementById("warmupRequests");
  const statPrefill = document.getElementById("statPrefill");
  const statPromptTokens = document.getElementById("statPromptTokens");
  const statPromptNote = document.getElementById("statPromptNote");
  const statOutputTokens = document.getElementById("statOutputTokens");
  const statThinkingTokens = document.getElementById("statThinkingTokens");
  const statThinkingNote = document.getElementById("statThinkingNote");
  const statContentTokens = document.getElementById("statContentTokens");
  const statContentNote = document.getElementById("statContentNote");
  const tokenSourceBadge = document.getElementById("tokenSourceBadge");
  const streamToggle = document.getElementById("streamToggle");
  const thinkingToggle = document.getElementById("thinkingToggle");
  const reasoningEffort = document.getElementById("reasoningEffort");

  const runBtn = document.getElementById("runBtn");
  const btnSpinner = document.getElementById("btnSpinner");
  const btnText = document.getElementById("btnText");
  const runStatus = document.getElementById("runStatus");

  const statTtft = document.getElementById("statTtft");
  const statThroughput = document.getElementById("statThroughput");
  const statLatency = document.getElementById("statLatency");
  const statItlAvg = document.getElementById("statItlAvg");
  const statItlPercentiles = document.getElementById("statItlPercentiles");

  const thinkingContainer = document.getElementById("thinkingContainer");
  const thinkingOutput = document.getElementById("thinkingOutput");
  const responseOutput = document.getElementById("responseOutput");
  const finishBadge = document.getElementById("finishBadge");
  const rightPanel = document.querySelector("section.lg\\:col-span-8");

  // Modal elements
  const configModal = document.getElementById("configModal");
  const openConfigModalBtn = document.getElementById("openConfigModalBtn");
  const closeConfigModalBtn = document.getElementById("closeConfigModalBtn");
  const saveEndpointBtn = document.getElementById("saveEndpointBtn");
  const deleteBtn = document.getElementById("deleteEndpointBtn");

  // PDF controls & State
  let currentImages = []; // Array of base64 data URIs
  const pdfOptionsContainer = document.getElementById("pdfOptionsContainer");

  // Template Modal Elements
  const templateModal = document.getElementById("templateModal");
  const openTemplateModalBtn = document.getElementById("openTemplateModalBtn");
  const closeTemplateModalBtn = document.getElementById(
    "closeTemplateModalBtn",
  );
  const saveTemplateBtn = document.getElementById("saveTemplateBtn");
  const modalTemplatesList = document.getElementById("modalTemplatesList");

  let activeEndpoints = [];
  let selectedTemplateId = null;
  let editingEndpointId = null;
  let editingTemplateId = null;

  const CHIP_IDLE_CLASS =
    "text-xs bg-surface-700 hover:bg-surface-600 border border-surface-600 px-2.5 py-1 rounded text-slate-300 transition";
  const CHIP_ACTIVE_CLASS =
    "text-xs bg-emerald-600 hover:bg-emerald-500 border border-emerald-400 px-2.5 py-1 rounded text-white font-semibold shadow transition";

  // Highlights the active preset chip; the badge stays a plain "Preset Loaded" marker.
  function markActiveTemplate(id) {
    document
      .querySelectorAll("#templateChips [data-template-id]")
      .forEach((el) => {
        const isActive = el.dataset.templateId === id;
        el.className = isActive ? CHIP_ACTIVE_CLASS : CHIP_IDLE_CLASS;
        el.setAttribute("aria-pressed", String(isActive));
      });

    if (id) {
      templateBadge.classList.remove("hidden");
    } else {
      templateBadge.classList.add("hidden");
    }
  }

  // Template Sample Media Attachment Elements
  let tplAttachedImages = [];
  const tplFileInput = document.getElementById("tplFileInput");
  const tplImageUrl = document.getElementById("tplImageUrl");
  const tplUploadLabel = document.getElementById("tplUploadLabel");
  const tplClearMediaBtn = document.getElementById("tplClearMediaBtn");
  const tplMediaPreview = document.getElementById("tplMediaPreview");
  const tplMediaMeta = document.getElementById("tplMediaMeta");

  const copyOutputBtn = document.getElementById("copyOutputBtn");
  const copyOutputText = document.getElementById("copyOutputText");

  if (copyOutputBtn && responseOutput) {
    copyOutputBtn.addEventListener("click", async () => {
      const textToCopy = responseOutput.textContent || "";
      if (!textToCopy || textToCopy === "Benchmark results will appear here...")
        return;

      try {
        await navigator.clipboard.writeText(textToCopy);
        if (copyOutputText) copyOutputText.textContent = "Copied!";
        setTimeout(() => {
          if (copyOutputText) copyOutputText.textContent = "Copy";
        }, 1500);
      } catch (err) {
        // Fallback for non-secure contexts
        const textarea = document.createElement("textarea");
        textarea.value = textToCopy;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
        if (copyOutputText) copyOutputText.textContent = "Copied!";
        setTimeout(() => {
          if (copyOutputText) copyOutputText.textContent = "Copy";
        }, 1500);
      }
    });
  }

  if (rightPanel) {
    rightPanel.scrollTop = rightPanel.scrollHeight;
  }

  // --- Image & PDF Thumbnail Renderer ---
  function renderThumbnails(images) {
    const container = document.getElementById("previewThumbs");
    if (!container) return;
    container.innerHTML = "";

    if (!images || images.length === 0) {
      imagePreviewContainer.classList.add("hidden");
      imagePreviewContainer.classList.remove("flex");
      return;
    }

    images.forEach((imgSrc, idx) => {
      const wrapper = document.createElement("div");
      wrapper.className = "flex flex-col items-center gap-1 shrink-0";
      wrapper.innerHTML = `
        <img src="${imgSrc}" alt="Page ${idx + 1}" class="h-20 w-auto max-w-[120px] object-contain rounded border border-surface-600 bg-surface-950 shadow-sm" />
        ${images.length > 1 ? `<span class="text-[9px] text-slate-400 font-mono">P. ${idx + 1}</span>` : ""}
      `;
      container.appendChild(wrapper);
    });

    imagePreviewContainer.classList.remove("hidden");
    imagePreviewContainer.classList.add("flex");
  }

  // --- PDF page picker (upload once, choose a From/To page range) ---
  let activeFileName = "";
  const mainPdfPicker = createPdfPicker({
    root: pdfOptionsContainer,
    fileInput: imageFileInput,
    endpoint: "/benchmark/process-pdf",
    accent: "emerald",
    onChange: (pages) => {
      // The picker already shows the rendered pages, so the preview strip stays
      // for images only — opening it here duplicated the same page twice.
      const pickedPdf = Boolean(imageFileInput.files?.[0]);
      if (pickedPdf) {
        imagePreviewContainer.classList.add("hidden");
        imagePreviewContainer.classList.remove("flex");
        if (pageCountBadge) pageCountBadge.classList.add("hidden");
        clearImageBtn.classList.remove("hidden");
        uploadLabel.textContent = "Change PDF";
      }
    },
  });

  // --- Template Modal Open / Close & Fresh Loading ---
  if (openTemplateModalBtn) {
    openTemplateModalBtn.onclick = async () => {
      templateModal.classList.remove("hidden");
      exitTemplateEdit();
      await loadTemplates();
    };
  }
  if (closeTemplateModalBtn) {
    closeTemplateModalBtn.onclick = () => {
      templateModal.classList.add("hidden");
      exitTemplateEdit();
    };
  }

  // --- Preset edit mode ---
  const templateModalTitle = document.getElementById("templateModalTitle");
  const cancelTplEditBtn = document.getElementById("cancelTplEditBtn");
  const cancelTplEditBtn2 = document.getElementById("cancelTplEditBtn2");
  const tplEditBanner = document.getElementById("tplEditBanner");
  let tplAllTemplates = [];

  function clearTemplateForm() {
    document.getElementById("tplName").value = "";
    document.getElementById("tplCategory").value = "";
    document.getElementById("tplSystemPrompt").value = "";
    document.getElementById("tplTemplate").value = "";
    resetTplMedia();
  }

  function exitTemplateEdit() {
    editingTemplateId = null;
    if (tplEditBanner) tplEditBanner.classList.add("hidden");
    if (cancelTplEditBtn2) cancelTplEditBtn2.classList.add("hidden");
    if (templateModalTitle)
      templateModalTitle.textContent = "Manage Presets (JSON)";
    if (saveTemplateBtn)
      saveTemplateBtn.textContent = "Save to data/templates.json";
    clearTemplateForm();
  }

  // Built-in presets live in code, so only their wording can be overridden by a
  // user copy in templates.json; their sample media stays read-only.
  const BUILTIN_PRESET_IDS = [
    "vlm_cat_detection",
    "vlm_spatial_reasoning",
    "vlm_multilingual_ocr",
    "vlm_document_summary",
    "vlm_data_extraction",
    "vlm_security_audit",
    "hard_math",
    "html_page",
    "system_design",
    "long_form_guide",
  ];

  function presetSampleMedia(t) {
    return t.sample_images || (t.sample_image_url ? [t.sample_image_url] : []);
  }

  function editTemplate(templateId) {
    const t = tplAllTemplates.find((item) => item.id === templateId);
    if (!t) return;

    const isBuiltin = BUILTIN_PRESET_IDS.includes(t.id);
    editingTemplateId = t.id;

    document.getElementById("tplName").value = t.name || t.id;
    document.getElementById("tplCategory").value = t.category || "";
    document.getElementById("tplSystemPrompt").value = t.system_prompt || "";
    document.getElementById("tplTemplate").value = t.template || "";

    resetTplMedia();
    if (!isBuiltin) {
      tplAttachedImages = presetSampleMedia(t).slice();
      tplSelectedPages = (t.sample_pages || []).slice();
      tplSelectedPdfName = t.sample_pdf_name || null;
      if (tplAttachedImages.length > 0) {
        // Show the stored sample in the picker grid, pages and all.
        tplPdfPicker.setSelection(tplAttachedImages, tplSelectedPages);
        tplMediaMeta.textContent = tplSelectedPages.length
          ? `PDF sample: ${tplSelectedPdfName || "file"} — pages ${tplSelectedPages.join(", ")}`
          : `${tplAttachedImages.length} sample page(s) stored`;
        tplMediaPreview.classList.remove("hidden");
        tplClearMediaBtn.classList.remove("hidden");
      }
    }

    if (tplEditBanner) tplEditBanner.classList.remove("hidden");
    if (document.getElementById("tplEditBannerText")) {
      document.getElementById("tplEditBannerText").textContent = isBuiltin
        ? `Editing default preset: ${t.name} (saved as your own copy)`
        : `Editing: ${t.name}`;
    }
    if (cancelTplEditBtn2) cancelTplEditBtn2.classList.remove("hidden");
    if (templateModalTitle) templateModalTitle.textContent = "Edit Preset";
    if (saveTemplateBtn) saveTemplateBtn.textContent = "Update preset";
    templateModal.classList.remove("hidden");
  }

  [cancelTplEditBtn, cancelTplEditBtn2].forEach((btn) => {
    btn?.addEventListener("click", exitTemplateEdit);
  });

  // --- Template Attachment Handling (preset samples: images or multi-page PDF) ---
  // Pages chosen for the preset's PDF sample; persisted so the run page can
  // show the same page numbers instead of only the rendered images.
  let tplSelectedPages = [];
  let tplSelectedPdfName = null;

  const tplPdfPicker = createPdfPicker({
    root: document.getElementById("tplPdfContainer"),
    fileInput: tplFileInput,
    endpoint: "/benchmark/process-pdf",
    accent: "emerald",
    onChange: (pages) => {
      tplAttachedImages = tplPdfPicker.getChosenImages();
      const pickedPdf = Boolean(tplFileInput.files?.[0]);
      if (pickedPdf && pages.length > 0) {
        tplSelectedPages = pages.slice();
        tplSelectedPdfName = tplFileInput.files[0]?.name || tplSelectedPdfName;
        tplMediaMeta.textContent = `PDF sample: ${tplSelectedPdfName || "file"} — pages ${pages.join(", ")}`;
        tplMediaPreview.classList.remove("hidden");
        tplClearMediaBtn.classList.remove("hidden");
      } else if (pickedPdf) {
        tplSelectedPages = [];
        tplMediaMeta.textContent = "PDF sample: no pages selected";
        tplClearMediaBtn.classList.add("hidden");
      }
    },
  });

  if (tplFileInput) {
    tplFileInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const isPdf =
        file.type === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf");
      if (isPdf) {
        // Picker handles rendering and page selection.
        tplImageUrl.value = "";
        tplAttachedImages = [];
        tplSelectedPages = [];
        tplSelectedPdfName = file.name;
        tplMediaPreview.classList.remove("hidden");
        return;
      }

      tplPdfPicker.reset();
      tplSelectedPages = [];
      tplSelectedPdfName = null;
      const reader = new FileReader();
      reader.onload = (event) => {
        tplAttachedImages = [event.target.result];
        tplMediaMeta.textContent = `Image attached: ${file.name}`;
        tplMediaPreview.classList.remove("hidden");
        tplClearMediaBtn.classList.remove("hidden");
      };
      reader.readAsDataURL(file);
    });
  }

  if (tplImageUrl) {
    tplImageUrl.addEventListener("input", () => {
      const val = tplImageUrl.value.trim();
      if (val) {
        tplPdfPicker.reset();
        tplSelectedPages = [];
        tplSelectedPdfName = null;
        tplAttachedImages = [val];
        tplMediaMeta.textContent = "Image URL linked";
        tplMediaPreview.classList.remove("hidden");
        tplClearMediaBtn.classList.remove("hidden");
      } else {
        resetTplMedia();
      }
    });
  }

  if (tplClearMediaBtn) {
    tplClearMediaBtn.addEventListener("click", resetTplMedia);
  }

  function resetTplMedia() {
    if (tplFileInput) tplFileInput.value = "";
    if (tplImageUrl) tplImageUrl.value = "";
    tplPdfPicker.reset();
    tplAttachedImages = [];
    tplSelectedPages = [];
    tplSelectedPdfName = null;
    if (tplMediaPreview) tplMediaPreview.classList.add("hidden");
    if (tplClearMediaBtn) tplClearMediaBtn.classList.add("hidden");
  }

  // --- Load Templates & Render Chips ---
  async function loadTemplates() {
    try {
      const res = await fetch("/templates/");
      const templates = await res.json();
      templateChips.innerHTML = "";

      templates.forEach((t) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.templateId = t.id;
        btn.textContent = t.name;
        btn.onclick = () => selectTemplate(t);
        templateChips.appendChild(btn);
      });

      // Keep the highlight in sync after a reload (e.g. a saved preset) or deletion.
      if (selectedTemplateId) {
        const stillExists = templates.some((t) => t.id === selectedTemplateId);
        markActiveTemplate(stillExists ? selectedTemplateId : null);
        if (!stillExists) {
          selectedTemplateId = null;
          systemPrompt.value = "";
        }
      } else {
        markActiveTemplate(null);
      }

      renderModalTemplateList(templates);
    } catch (err) {
      console.error("Failed to load templates:", err);
    }
  }

  // --- Render Modal Template List (Delete Button Only For User Presets) ---
  function renderModalTemplateList(templates) {
    if (!modalTemplatesList) return;
    modalTemplatesList.innerHTML = "";

    if (!templates || templates.length === 0) {
      tplAllTemplates = templates || [];
      modalTemplatesList.innerHTML =
        '<span class="text-xs text-slate-500">No presets found.</span>';
      return;
    }

    tplAllTemplates = templates;

    templates.forEach((t) => {
      const isUserPreset = !BUILTIN_PRESET_IDS.includes(t.id);
      const row = document.createElement("div");
      row.className =
        "flex items-center justify-between bg-surface-900 border border-surface-700 px-3 py-2 rounded text-xs";

      row.innerHTML = `
        <div class="truncate mr-2 flex items-center gap-2">
          <span class="text-slate-200 font-medium">${t.name}</span>
          <span class="text-slate-500 font-mono text-[10px]">(${t.category || "Custom"})</span>
          ${t.sample_images?.length || t.sample_image_url ? '<span class="text-[9px] bg-emerald-950 text-emerald-400 border border-emerald-800 px-1 rounded">media</span>' : ""}
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button data-id="${t.id}" class="edit-tpl-btn text-slate-400 hover:text-emerald-400 transition px-1" title="Edit preset">Edit</button>
          ${
            isUserPreset
              ? `
            <button data-id="${t.id}" class="delete-tpl-btn text-slate-400 hover:text-red-400 transition font-bold text-base px-1.5 leading-none" title="Delete custom preset">&times;</button>
          `
              : `
            <span class="text-[10px] text-slate-600 font-mono">default</span>
          `
          }
        </div>
      `;
      modalTemplatesList.appendChild(row);
    });

    modalTemplatesList.querySelectorAll(".edit-tpl-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        editTemplate(e.currentTarget.getAttribute("data-id"));
      });
    });

    modalTemplatesList.querySelectorAll(".delete-tpl-btn").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const id = e.currentTarget.getAttribute("data-id");
        if (!confirm(`Are you sure you want to delete custom preset "${id}"?`))
          return;

        try {
          const res = await fetch(`/templates/${encodeURIComponent(id)}`, {
            method: "DELETE",
          });
          if (res.ok) {
            if (editingTemplateId === id) exitTemplateEdit();
            await loadTemplates();
          } else {
            const err = await res.json();
            alert(`Error: ${err.detail || "Failed to delete preset"}`);
          }
        } catch (err) {
          alert(`Network error: ${err.message}`);
        }
      });
    });
  }

  // --- Save Preset to data/templates.json ---
  if (saveTemplateBtn) {
    saveTemplateBtn.onclick = async () => {
      const name = document.getElementById("tplName").value.trim();
      const category =
        document.getElementById("tplCategory").value.trim() || "Custom";
      const system_prompt =
        document.getElementById("tplSystemPrompt").value.trim() || null;
      const template = document.getElementById("tplTemplate").value.trim();

      if (!name || !template) {
        return alert("Display Name and Template prompt are required.");
      }

      // Editing keeps the stored id so the preset is updated, not duplicated.
      let id = editingTemplateId;
      if (!id) {
        id =
          name
            .toLowerCase()
            .replace(/[^a-z0-9_-]/g, "_")
            .replace(/_+/g, "_")
            .replace(/^_+|_+$/g, "") || `tpl_${Date.now()}`;

        const clash = tplAllTemplates.find((item) => item.id === id);
        if (clash) {
          return alert(
            `A preset with the id "${id}" already exists. Open it with Edit to change it, or pick a different display name.`,
          );
        }
      }

      const existing = editingTemplateId
        ? tplAllTemplates.find((item) => item.id === editingTemplateId)
        : null;

      const payload = {
        id,
        name,
        category,
        system_prompt,
        template,
        sample_image_url: tplAttachedImages[0] || null,
        sample_images: tplAttachedImages.length > 0 ? tplAttachedImages : null,
        // Only a PDF sample has page numbers; kept in the same order as the images.
        sample_pages:
          tplSelectedPages.length > 0 ? tplSelectedPages.slice() : null,
        sample_pdf_name:
          tplSelectedPages.length > 0 ? tplSelectedPdfName : null,
        default_variables: existing?.default_variables || {},
      };

      const res = await fetch("/templates/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        exitTemplateEdit();
        templateModal.classList.add("hidden");
        await loadTemplates();
      } else {
        alert("Failed to save preset to JSON.");
      }
    };
  }

  // --- Select Preset ---
  function selectTemplate(t) {
    selectedTemplateId = t.id;
    systemPrompt.value = t.system_prompt || "";

    let text = t.template;
    for (const [key, val] of Object.entries(t.default_variables || {})) {
      text = text.replace(new RegExp(`{${key}}`, "g"), val);
    }
    promptInput.value = text;

    const mediaList =
      t.sample_images || (t.sample_image_url ? [t.sample_image_url] : []);
    if (mediaList.length > 0) {
      // Show the stored pages (and their original page numbers) in the picker grid.
      currentImages = mediaList.slice();
      mainPdfPicker.setSelection(mediaList, t.sample_pages || []);
      imageUrl.value = mediaList[0];
      if (pageCountBadge) pageCountBadge.classList.add("hidden");
      imagePreviewContainer.classList.add("hidden");
      imagePreviewContainer.classList.remove("flex");
      clearImageBtn.classList.remove("hidden");
      uploadLabel.textContent = "Upload Image or PDF";
    } else {
      resetImageInputs();
    }

    markActiveTemplate(t.id);
  }

  promptInput.addEventListener("input", () => {
    if (!selectedTemplateId) return;
    selectedTemplateId = null;
    markActiveTemplate(null);
  });

  // --- Main Playground File Input (Image / PDF) ---
  imageFileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    activeFileName = file.name;

    if (
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf")
    ) {
      // The shared picker owns PDF rendering, page ticking and thumbnails.
      imageUrl.value = "";
      currentImages = [];
      uploadLabel.textContent = "Change PDF";
      return;
    }

    mainPdfPicker.reset();
    if (pageCountBadge) pageCountBadge.classList.add("hidden");
    uploadLabel.textContent = "Change Image";

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64Data = event.target.result;
      imageUrl.value = base64Data;
      currentImages = [base64Data];
      imageMeta.textContent = `${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
      mainPdfPicker.setSelection(currentImages, [], file.name);
      clearImageBtn.classList.remove("hidden");
    };
    reader.readAsDataURL(file);
  });

  imageUrl.addEventListener("input", () => {
    const val = imageUrl.value.trim();
    if (val) {
      mainPdfPicker.reset();
      activeFileName = "";
      if (pageCountBadge) pageCountBadge.classList.add("hidden");
      currentImages = [val];
      imageMeta.textContent = "Image URL linked";
      mainPdfPicker.setSelection(currentImages, [], "From the image URL");
      clearImageBtn.classList.remove("hidden");
    } else {
      resetImageInputs();
    }
  });

  clearImageBtn.addEventListener("click", () => {
    resetImageInputs();
  });

  function resetImageInputs() {
    imageUrl.value = "";
    currentImages = [];
    activeFileName = "";
    mainPdfPicker.reset();

    if (pageCountBadge) pageCountBadge.classList.add("hidden");

    renderThumbnails([]);
    clearImageBtn.classList.add("hidden");
    uploadLabel.textContent = "Upload Image or PDF";
  }

  // --- Endpoints Configuration Modal ---
  async function loadEndpoints() {
    try {
      const res = await fetch("/endpoints/");
      activeEndpoints = await res.json();
      endpointSelect.innerHTML =
        '<option value="" disabled selected>Select an endpoint...</option>';

      activeEndpoints.forEach((ep) => {
        const opt = document.createElement("option");
        opt.value = ep.id;
        opt.textContent = ep.name || ep.id; // Only Display Name
        endpointSelect.appendChild(opt);
      });

      renderModalEndpointList(activeEndpoints);

      if (activeEndpoints.length > 0) {
        endpointSelect.value = activeEndpoints[0].id;
        onEndpointSelected(activeEndpoints[0].id);
      } else {
        modelInput.value = "";
        modelChips.innerHTML = "";
      }
    } catch (err) {
      console.error("Failed to load endpoints:", err);
    }
  }

  endpointSelect.addEventListener("change", (e) => {
    onEndpointSelected(e.target.value);
  });

  function onEndpointSelected(endpointId) {
    const ep = activeEndpoints.find((item) => item.id === endpointId);
    modelChips.innerHTML = "";
    if (ep && ep.models && ep.models.length > 0) {
      modelInput.value = ep.models[0].id;
      thinkingToggle.checked = !!ep.models[0].supports_thinking;
      ep.models.forEach((m) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className =
          "text-[11px] bg-surface-700 hover:bg-surface-600 text-slate-300 px-2 py-0.5 rounded border border-surface-600 flex items-center gap-1";
        chip.innerHTML = `
          <span>${m.display_name || m.id}</span>
          ${m.supports_thinking ? '<span class="text-[9px] text-purple-400 font-mono bg-purple-950/80 px-1 rounded border border-purple-800/60">think</span>' : ""}
          ${m.is_vlm ? '<span class="text-[9px] text-emerald-400 font-mono bg-emerald-950/80 px-1 rounded border border-emerald-800/60">vlm</span>' : ""}
        `;
        chip.onclick = () => {
          modelInput.value = m.id;
          thinkingToggle.checked = !!m.supports_thinking;
        };
        modelChips.appendChild(chip);
      });
    }
  }

  openConfigModalBtn.onclick = () => {
    configModal.classList.remove("hidden");
    exitEndpointEdit();
  };
  closeConfigModalBtn.onclick = () => {
    configModal.classList.add("hidden");
    exitEndpointEdit();
  };

  // --- Endpoint edit mode (the store overwrites by id, so saving updates in place) ---
  const configModalTitle = document.getElementById("configModalTitle");
  const cancelEpEditBtn = document.getElementById("cancelEpEditBtn");
  const cancelEpEditBtn2 = document.getElementById("cancelEpEditBtn2");
  const epEditBanner = document.getElementById("epEditBanner");

  function clearEndpointForm() {
    document.getElementById("epName").value = "";
    document.getElementById("epBaseUrl").value = "";
    document.getElementById("epApiKey").value = "";
    document.getElementById("epModels").value = "";
    document.getElementById("epContextWindow").value = "32768";
    document.getElementById("epSupportsThinking").checked = true;
    document.getElementById("epIsVlm").checked = true;
  }

  function exitEndpointEdit() {
    editingEndpointId = null;
    if (epEditBanner) epEditBanner.classList.add("hidden");
    if (cancelEpEditBtn2) cancelEpEditBtn2.classList.add("hidden");
    if (configModalTitle)
      configModalTitle.textContent = "Save Endpoint to JSON";
    saveEndpointBtn.textContent = "Save to data/endpoints.json";
    clearEndpointForm();
  }

  function editEndpoint(endpointId) {
    const ep = activeEndpoints.find((item) => item.id === endpointId);
    if (!ep) return;

    editingEndpointId = ep.id;
    const models = ep.models || [];
    const first = models[0] || {};

    document.getElementById("epName").value = ep.name || ep.id;
    document.getElementById("epBaseUrl").value = ep.base_url || "";
    // Stored placeholder keys are not worth re-prompting for.
    document.getElementById("epApiKey").value =
      ep.api_key && ep.api_key !== "none" && ep.api_key !== "EMPTY"
        ? ep.api_key
        : "";
    document.getElementById("epModels").value = models
      .map((m) => m.id)
      .join(", ");
    document.getElementById("epContextWindow").value =
      first.context_window || 32768;
    // Flags apply to newly added models; existing ones keep their own values on save.
    document.getElementById("epSupportsThinking").checked =
      !!first.supports_thinking;
    document.getElementById("epIsVlm").checked = !!first.is_vlm;

    if (epEditBanner) epEditBanner.classList.remove("hidden");
    if (document.getElementById("epEditBannerText")) {
      document.getElementById("epEditBannerText").textContent =
        `Editing: ${ep.name || ep.id}`;
    }
    if (cancelEpEditBtn2) cancelEpEditBtn2.classList.remove("hidden");
    if (configModalTitle) configModalTitle.textContent = "Edit Endpoint";
    saveEndpointBtn.textContent = "Update endpoint";
    configModal.classList.remove("hidden");
  }

  [cancelEpEditBtn, cancelEpEditBtn2].forEach((btn) => {
    btn?.addEventListener("click", exitEndpointEdit);
  });

  saveEndpointBtn.onclick = async () => {
    const supportsThinking =
      document.getElementById("epSupportsThinking")?.checked ?? true;
    const isVlm = document.getElementById("epIsVlm")?.checked ?? false;
    const contextWindow =
      parseInt(document.getElementById("epContextWindow")?.value) || 32768;

    const name = document.getElementById("epName").value.trim();
    if (!name) {
      return alert("Display Name is required.");
    }

    // Editing keeps the stored id so the record is updated, not duplicated.
    let endpointId = editingEndpointId;
    if (!endpointId) {
      endpointId =
        name
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, "-")
          .replace(/-+/g, "-")
          .replace(/^-|-$/g, "") || `ep-${Date.now()}`;

      const clash = activeEndpoints.find((item) => item.id === endpointId);
      if (clash) {
        return alert(
          `An endpoint with the id "${endpointId}" already exists. Open it with Edit to change it, or pick a different display name.`,
        );
      }
    }

    const previousModels = editingEndpointId
      ? activeEndpoints.find((item) => item.id === editingEndpointId)?.models ||
        []
      : [];

    const modelsList = document
      .getElementById("epModels")
      .value.split(",")
      .map((m) => m.trim())
      .filter(Boolean)
      .map((m) => {
        // The popup's Context Window / Thinking / VLM fields apply to every model
        // on the endpoint, so an edit can change them for models that already exist.
        const existing = previousModels.find((pm) => pm.id === m);
        return {
          id: m,
          display_name: existing?.display_name || m,
          supports_thinking: supportsThinking,
          is_vlm: isVlm,
          context_window: contextWindow,
        };
      });

    let rawBaseUrl = document
      .getElementById("epBaseUrl")
      .value.trim()
      .replace(/\/+$/, "");
    if (rawBaseUrl && !rawBaseUrl.endsWith("/v1")) {
      rawBaseUrl += "/v1";
    }

    if (!rawBaseUrl) {
      return alert("Base URL is required.");
    }

    const payload = {
      id: endpointId,
      name: name,
      base_url: rawBaseUrl,
      api_key: document.getElementById("epApiKey").value.trim() || "none",
      models: modelsList,
    };

    const res = await fetch("/endpoints/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      exitEndpointEdit();
      configModal.classList.add("hidden");
      await loadEndpoints();
      endpointSelect.value = endpointId;
      onEndpointSelected(endpointId);
    } else {
      alert("Failed to save endpoint to JSON file.");
    }
  };
  async function deleteEndpoint(endpointId) {
    if (!confirm(`Are you sure you want to delete endpoint "${endpointId}"?`)) {
      return;
    }

    try {
      const res = await fetch(`/endpoints/${encodeURIComponent(endpointId)}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Failed to delete endpoint");
      }

      if (endpointSelect.value === endpointId) {
        modelInput.value = "";
        modelChips.innerHTML = "";
      }

      // The form would otherwise try to update a record that no longer exists.
      if (editingEndpointId === endpointId) exitEndpointEdit();

      await loadEndpoints();
    } catch (error) {
      alert(`Error deleting endpoint: ${error.message}`);
    }
  }

  if (deleteBtn && endpointSelect) {
    deleteBtn.addEventListener("click", () => {
      const selectedId = endpointSelect.value;
      if (!selectedId) {
        alert("Please select an endpoint to delete.");
        return;
      }
      deleteEndpoint(selectedId);
    });
  }

  function renderModalEndpointList(endpoints) {
    const container = document.getElementById("modalEndpointsList");
    if (!container) return;

    container.innerHTML = "";
    if (endpoints.length === 0) {
      container.innerHTML =
        '<span class="text-xs text-slate-500">No endpoints found.</span>';
      return;
    }

    endpoints.forEach((ep) => {
      const row = document.createElement("div");
      row.className =
        "flex items-center justify-between bg-surface-900 border border-surface-700 px-2.5 py-1.5 rounded text-xs";

      const modelsBadges = (ep.models || [])
        .map(
          (m) => `
        <span class="inline-flex items-center gap-1 bg-surface-800 text-slate-300 px-1.5 py-0.5 rounded text-[10px] border border-surface-700">
          <span>${m.display_name || m.id}</span>
          ${m.supports_thinking ? '<span class="text-purple-400 font-mono text-[9px]">think</span>' : ""}
          ${m.is_vlm ? '<span class="text-emerald-400 font-mono text-[9px]">vlm</span>' : ""}
        </span>
      `,
        )
        .join(" ");

      row.innerHTML = `
        <div class="truncate mr-2 flex flex-col gap-0.5">
          <div>
            <span class="text-slate-200 font-medium">${ep.name || ep.id}</span>
          </div>
          <div class="flex flex-wrap gap-1 mt-0.5">${modelsBadges}</div>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button
            data-id="${ep.id}"
            class="edit-ep-btn text-slate-400 hover:text-emerald-400 transition px-1"
            title="Edit"
          >
            Edit
          </button>
          <button
            data-id="${ep.id}"
            class="delete-ep-btn text-slate-400 hover:text-red-400 transition px-1 text-base leading-none"
            title="Delete"
          >
            &times;
          </button>
        </div>
      `;
      container.appendChild(row);
    });

    container.querySelectorAll(".edit-ep-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        editEndpoint(e.currentTarget.getAttribute("data-id"));
      });
    });

    container.querySelectorAll(".delete-ep-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        deleteEndpoint(e.currentTarget.getAttribute("data-id"));
      });
    });
  }

  // --- Execute Benchmark ---
  runBtn.addEventListener("click", async () => {
    const endpointId = endpointSelect.value;
    const model = modelInput.value.trim();

    if (!endpointId) return alert("Please select an endpoint.");
    if (!model) return alert("Please specify a model.");

    runBtn.disabled = true;
    btnSpinner.classList.remove("hidden");
    btnText.textContent = "Benchmarking...";
    if (runStatus) runStatus.textContent = "";
    responseOutput.textContent = "";
    thinkingContainer.classList.add("hidden");
    thinkingOutput.textContent = "";

    statTtft.textContent = "--";
    statThroughput.textContent = "--";
    statLatency.textContent = "--";
    statItlAvg.textContent = "--";
    statItlPercentiles.textContent = "-- / --";
    if (statPromptTokens) statPromptTokens.textContent = "--";
    if (statOutputTokens) statOutputTokens.textContent = "--";
    if (statThinkingTokens) statThinkingTokens.textContent = "--";
    if (statContentTokens) statContentTokens.textContent = "--";
    if (statPrefill) statPrefill.textContent = "--";
    if (tokenSourceBadge) tokenSourceBadge.classList.add("hidden");
    finishBadge.textContent = "";

    const activeImage = imageUrl.value.trim() || null;

    if (mainPdfPicker.isPdf() && mainPdfPicker.getChosenImages().length === 0) {
      runBtn.disabled = false;
      btnSpinner.classList.add("hidden");
      btnText.textContent = "Execute Benchmark";
      return alert("Choose a PDF page range to send first.");
    }

    // The picker holds the current choice (a preset's stored pages can be
    // narrowed by its range controls), so it wins over the raw attachment.
    const images =
      mainPdfPicker.getChosenImages().length > 0
        ? mainPdfPicker.getChosenImages()
        : currentImages;
    const payload = {
      endpoint_id: endpointId,
      reasoning_effort: reasoningEffort ? reasoningEffort.value : null,
      image_url: images[0] || activeImage || null,
      image_urls: images.length > 0 ? images : activeImage ? [activeImage] : [],
      parameters: {
        model: model,
        stream: streamToggle.checked,
        enable_thinking: thinkingToggle.checked,
        thinking_budget_tokens: thinkingBudget.value
          ? parseInt(thinkingBudget.value)
          : null,
        temperature: parseFloat(temperature.value),
        top_p: parseFloat(topP.value),
        max_tokens: parseInt(maxTokens.value),
        warmup_requests: parseInt(warmupRequests?.value || "0") || 0,
      },
    };

    if (selectedTemplateId) {
      payload.template_id = selectedTemplateId;
    } else {
      payload.prompt_payload = {
        system_prompt: systemPrompt.value.trim() || null,
        prompt: promptInput.value.trim(),
        image_url: payload.image_url,
      };
    }

    try {
      const response = await fetch("/benchmark/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Server returned status ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop();

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.replace("data: ", "").trim();
          if (!jsonStr) continue;

          try {
            const data = JSON.parse(jsonStr);

            if (data.type === "thinking") {
              thinkingContainer.classList.remove("hidden");
              thinkingContainer.open = true;
              thinkingOutput.textContent += data.delta;
              // Auto-scroll reasoning trace to the bottom as it streams
              thinkingOutput.scrollTop = thinkingOutput.scrollHeight;
            } else if (data.type === "content") {
              responseOutput.textContent += data.delta;
              // Auto-scroll model output to the bottom as it streams
              responseOutput.scrollTop = responseOutput.scrollHeight;
            } else if (data.type === "metrics") {
              const m = data.metrics;
              statTtft.textContent = `${Math.round(m.ttft_ms)} ms`;
              statThroughput.textContent = `${m.throughput_tokens_per_sec.toFixed(1)} tok/s`;
              statLatency.textContent = `${(m.total_latency_ms / 1000).toFixed(2)} s`;
              statItlAvg.textContent = `${m.inter_token_latency_avg_ms.toFixed(1)} ms`;
              statItlPercentiles.textContent = `${m.inter_token_latency_p50_ms.toFixed(1)} / ${m.inter_token_latency_p95_ms.toFixed(1)} ms`;
              if (statPromptTokens) {
                statPromptTokens.textContent =
                  m.prompt_tokens > 0 ? `${m.prompt_tokens} tok` : "--";
                statPromptNote.textContent =
                  m.cached_tokens > 0
                    ? `Input tokens read · ${m.cached_tokens} from prefix cache`
                    : "Input tokens the model read";
              }
              if (statOutputTokens)
                statOutputTokens.textContent = `${m.output_tokens} tok`;
              if (statThinkingTokens)
                statThinkingTokens.textContent = `${m.thinking_tokens} tok`;
              if (statThinkingNote)
                statThinkingNote.textContent =
                  m.reasoning_source === "usage"
                    ? "Part of generated · reported by server"
                    : "Part of generated · estimated from stream";
              if (statContentTokens)
                statContentTokens.textContent = `${m.content_tokens} tok`;
              if (statContentNote)
                statContentNote.textContent =
                  m.reasoning_source === "usage"
                    ? "Generated − reasoning"
                    : "Generated − reasoning (reasoning estimated)";
              if (statPrefill) {
                statPrefill.textContent =
                  m.prompt_tokens > 0
                    ? `${Math.round(m.prefill_tokens_per_sec)} tok/s`
                    : "--";
                statPrefill.title = `Prompt read speed: ${m.prompt_tokens} prompt tokens processed in the ${Math.round(m.ttft_ms)} ms before the first output token`;
              }
              if (tokenSourceBadge) {
                const estimated = m.token_source !== "usage";
                tokenSourceBadge.classList.toggle("hidden", !estimated);
                tokenSourceBadge.textContent = estimated
                  ? "token counts estimated from stream chunks"
                  : "";
              }
              // Server field names mean nothing to a reader; say what happened.
              const stopLabels = {
                stop: "Finished normally",
                length: "Cut off at Max Tokens",
                content_filter: "Blocked by content filter",
                tool_calls: "Requested a tool call",
              };
              const reason = m.finish_reason || "stop";
              finishBadge.textContent =
                stopLabels[reason] || `Stopped: ${reason}`;
            } else if (data.type === "status") {
              runBtn.disabled = true;
              if (data.phase === "measuring") {
                // Warmup is over; the timed request is running.
                btnText.textContent = "Measuring...";
                if (runStatus) runStatus.textContent = "";
              } else {
                btnText.textContent = data.message;
                if (runStatus) runStatus.textContent = data.message;
              }
            } else if (data.type === "error") {
              responseOutput.textContent = `Error: ${data.message}`;
            }
          } catch (parseErr) {
            console.error("SSE parse error:", parseErr, jsonStr);
          }
        }
      }
    } catch (err) {
      responseOutput.textContent = `Error: ${err.message}`;
    } finally {
      runBtn.disabled = false;
      btnSpinner.classList.add("hidden");
      btnText.textContent = "Execute Benchmark";
    }
  });

  // Initial loads
  loadEndpoints();
  loadTemplates();
});
