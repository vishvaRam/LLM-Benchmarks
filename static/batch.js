document.addEventListener("DOMContentLoaded", () => {
  const endpointSelect = document.getElementById("endpointSelect");
  const modelInput = document.getElementById("modelInput");
  const modelChips = document.getElementById("modelChips");
  const concurrencyInput = document.getElementById("concurrencyInput");
  const maxTokens = document.getElementById("maxTokens");
  const thinkingToggle = document.getElementById("thinkingToggle");
  const thinkingBudget = document.getElementById("thinkingBudget");
  const reasoningEffort = document.getElementById("reasoningEffort");
  const batchSystemPrompt = document.getElementById("batchSystemPrompt");

  const hfDataset = document.getElementById("hfDataset");
  const hfConfig = document.getElementById("hfConfig");
  const hfSplit = document.getElementById("hfSplit");
  const hfColumn = document.getElementById("hfColumn");
  const numSamples = document.getElementById("numSamples");
  const shuffleToggle = document.getElementById("shuffleToggle");
  const hfSeed = document.getElementById("hfSeed");
  const startBatchBtn = document.getElementById("startBatchBtn");

  const progressSection = document.getElementById("progressSection");
  const batchStatusText = document.getElementById("batchStatusText");
  const batchProgressCount = document.getElementById("batchProgressCount");
  const progressBar = document.getElementById("progressBar");

  const summaryCards = document.getElementById("summaryCards");
  const aggTtft = document.getElementById("aggTtft");
  const aggTps = document.getElementById("aggTps");
  const aggClusterTps = document.getElementById("aggClusterTps");
  const aggCounts = document.getElementById("aggCounts");
  const resultsTableBody = document.getElementById("resultsTableBody");

  let endpoints = [];

  // 1. Load endpoints from existing endpoints.json
  async function initEndpoints() {
    const res = await fetch("/endpoints/");
    endpoints = await res.json();
    endpointSelect.innerHTML = "";
    endpoints.forEach((ep) => {
      const opt = document.createElement("option");
      opt.value = ep.id;
      opt.textContent = `${ep.name} (${ep.base_url})`;
      endpointSelect.appendChild(opt);
    });

    if (endpoints.length > 0) {
      endpointSelect.value = endpoints[0].id;
      renderModelChips(endpoints[0]);
    }
  }

  function renderModelChips(ep) {
    modelChips.innerHTML = "";
    if (ep && ep.models && ep.models.length > 0) {
      modelInput.value = ep.models[0].id;
      thinkingToggle.checked = !!ep.models[0].supports_thinking;
      ep.models.forEach((m) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className =
          "text-[11px] bg-surface-700 hover:bg-surface-600 text-slate-300 px-2 py-0.5 rounded border border-surface-600 flex items-center gap-1";
        btn.innerHTML = `
          <span>${m.display_name || m.id}</span>
          ${m.supports_thinking ? '<span class="text-[9px] text-purple-400 font-mono bg-purple-950/80 px-1 rounded border border-purple-800/60">think</span>' : ""}
        `;
        btn.onclick = () => {
          modelInput.value = m.id;
          thinkingToggle.checked = !!m.supports_thinking;
        };
        modelChips.appendChild(btn);
      });
    }
  }

  endpointSelect.addEventListener("change", (e) => {
    const ep = endpoints.find((item) => item.id === e.target.value);
    renderModelChips(ep);
  });

  // 2. Dataset Quick Presets
  const PRESET_IDLE_CLASS =
    "hf-preset text-[11px] bg-surface-700 hover:bg-surface-600 border border-surface-600 px-2 py-0.5 rounded text-indigo-300 transition";
  const PRESET_ACTIVE_CLASS =
    "hf-preset text-[11px] bg-indigo-600 hover:bg-indigo-500 border border-indigo-400 px-2 py-0.5 rounded text-white font-semibold shadow transition";

  // Highlights the preset matching the current dataset fields, so it is clear
  // which one is in effect and when the fields no longer match any of them.
  function markActivePreset() {
    document.querySelectorAll(".hf-preset").forEach((btn) => {
      const isActive =
        btn.dataset.ds === hfDataset.value.trim() &&
        btn.dataset.cfg === hfConfig.value.trim() &&
        btn.dataset.split === hfSplit.value.trim() &&
        btn.dataset.col === hfColumn.value.trim();
      btn.className = isActive ? PRESET_ACTIVE_CLASS : PRESET_IDLE_CLASS;
      btn.setAttribute("aria-pressed", String(isActive));
    });
  }

  document.querySelectorAll(".hf-preset").forEach((btn) => {
    btn.onclick = () => {
      hfDataset.value = btn.dataset.ds;
      hfConfig.value = btn.dataset.cfg;
      hfSplit.value = btn.dataset.split;
      hfColumn.value = btn.dataset.col;
      markActivePreset();
    };
  });

  // Editing the fields by hand clears or moves the highlight to match reality.
  [hfDataset, hfConfig, hfSplit, hfColumn].forEach((el) => {
    if (el) el.addEventListener("input", markActivePreset);
    if (el) el.addEventListener("change", markActivePreset);
  });

  // 3. Run Batch Run
  startBatchBtn.addEventListener("click", async () => {
    const epId = endpointSelect.value;
    const model = modelInput.value.trim();

    if (!epId || !model) return alert("Select endpoint & specify model.");

    startBatchBtn.disabled = true;
    progressSection.classList.remove("hidden");
    summaryCards.classList.add("hidden");
    resultsTableBody.innerHTML = "";
    progressBar.style.width = "0%";
    batchStatusText.textContent = "Connecting...";

    const rawSeed = hfSeed?.value.trim();
    const seedVal =
      rawSeed !== "" && !isNaN(parseInt(rawSeed)) ? parseInt(rawSeed) : null;

    const payload = {
      endpoint_id: epId,
      reasoning_effort: reasoningEffort ? reasoningEffort.value : null,
      parameters: {
        model: model,
        stream: true,
        enable_thinking: thinkingToggle.checked,
        thinking_budget_tokens: thinkingBudget?.value
          ? parseInt(thinkingBudget.value)
          : null,
        max_tokens: parseInt(maxTokens.value),
        temperature: 0.7,
        top_p: 0.95,
        warmup_requests:
          parseInt(document.getElementById("warmupRequests")?.value || "0") ||
          0,
      },
      concurrency_limit: parseInt(concurrencyInput.value),
      dataset: {
        dataset_name: hfDataset.value.trim(),
        config: hfConfig.value.trim(),
        split: hfSplit.value.trim(),
        prompt_column: hfColumn.value.trim(),
        num_samples: parseInt(numSamples.value),
        system_prompt: batchSystemPrompt?.value.trim() || null,
        shuffle: shuffleToggle ? shuffleToggle.checked : true,
        seed: seedVal,
      },
    };

    try {
      const response = await fetch("/batch/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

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

            if (data.type === "status") {
              batchStatusText.textContent = data.message;
              if (data.total)
                batchProgressCount.textContent = `0 / ${data.total}`;
            } else if (data.type === "sample_completed") {
              const res = data.result;
              const pct = (data.completed / data.total) * 100;
              progressBar.style.width = `${pct}%`;
              batchProgressCount.textContent = `${data.completed} / ${data.total}`;
              batchStatusText.textContent = `Processed sample ${res.index}`;

              // Append Table Row. A thinking sample can spend its whole budget on
              // reasoning and return no answer, so say that instead of showing a
              // blank cell that looks like a failure.
              const outputText = res.output || "";
              const shown = outputText || res.error_message || "";
              const cellBody = outputText
                ? escapeHtml(outputText)
                : `<span class="text-amber-400">${escapeHtml(res.note || "No output")}</span>`;
              const row = document.createElement("tr");
              row.className = "hover:bg-surface-700/50 transition";
              row.innerHTML = `
                <td class="p-2.5 text-slate-400 font-bold">${res.index}</td>
                <td class="p-2.5 text-slate-300 truncate" title="${escapeHtml(res.prompt)}">${escapeHtml(res.prompt)}</td>
                <td class="p-2.5 text-slate-200 truncate" title="${escapeHtml(shown)}">${cellBody}${res.thinking_trace ? ' <span class="text-[9px] text-purple-400" title="This sample produced a reasoning trace">think</span>' : ""}</td>
                <td class="p-2.5 text-emerald-400 text-right whitespace-nowrap">${res.ttft_ms} ms</td>
                <td class="p-2.5 text-sky-400 text-right whitespace-nowrap">${res.throughput_tokens_per_sec}</td>
                <td class="p-2.5 text-purple-300 text-right whitespace-nowrap" title="${res.token_source === "usage" ? "server-reported usage" : "estimated from stream chunks"}${res.reasoning_tokens ? ` · ${res.reasoning_tokens} reasoning` : ""}">${res.output_tokens}${res.token_source === "usage" ? "" : " ~"}</td>
                <td class="p-2.5 text-center"><span class="px-2 py-0.5 rounded text-[10px] ${res.status === "success" ? "bg-emerald-950 text-emerald-400 border border-emerald-800" : "bg-red-950 text-red-400 border border-red-800"}">${res.status}</span></td>
              `;
              resultsTableBody.appendChild(row);
            } else if (data.type === "batch_finished") {
              const s = data.summary;
              batchStatusText.textContent = `Batch finished in ${s.total_elapsed_sec}s!`;
              summaryCards.classList.remove("hidden");
              aggTtft.textContent = `${s.avg_ttft_ms} ms`;
              aggTtft.title = `p50 ${s.p50_ttft_ms} ms · p95 ${s.p95_ttft_ms} ms`;
              aggTps.textContent = `${s.avg_throughput_tok_per_sec} tok/s`;
              aggClusterTps.textContent = `${s.overall_throughput_tok_per_sec} tok/s`;
              aggClusterTps.title =
                `prompt ${s.total_prompt_tokens} tok · cached ${s.total_cached_tokens} tok` +
                (s.warmup_requests
                  ? ` · ${s.warmup_requests} warmup discarded`
                  : "");
              aggCounts.textContent = `${s.successful_samples} / ${s.failed_samples}`;
              aggCounts.title = s.empty_outputs
                ? `${s.empty_outputs} sample(s) returned no answer — Max Tokens ran out during reasoning. Raise Max Tokens or set a Thinking Budget.`
                : "successful / failed";
              if (s.empty_outputs) {
                batchStatusText.textContent += ` · ${s.empty_outputs} sample(s) had no answer (Max Tokens ran out during reasoning)`;
              }
            } else if (data.type === "error") {
              alert(data.message);
              batchStatusText.textContent = `Error: ${data.message}`;
            }
          } catch (e) {
            console.error("Batch SSE parse error", e);
          }
        }
      }
    } catch (err) {
      alert("Batch execution failed: " + err.message);
    } finally {
      startBatchBtn.disabled = false;
    }
  });

  function escapeHtml(str) {
    if (!str) return "";
    return (
      String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        // Quotes too: this output is used inside title="..." attributes, where a
        // bare double quote would end the attribute and corrupt the cell.
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;")
    );
  }

  initEndpoints();
  markActivePreset();
});
