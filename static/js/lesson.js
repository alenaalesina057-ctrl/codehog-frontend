// Task checks and the hedgehog tutor. All dynamic text is escaped before rendering.
(() => {
  const API_BASE_URL = window.API_BASE_URL || "/codehog/hog";
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>]/g, (char) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[char]));

  async function postJson(url, body) {
    const response = await fetch(url, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) throw responseError(response, data);
    return data;
  }

  function showReward(reward) {
    document.getElementById("reward-text").textContent = [
      t("lesson.reward_text", { xp: reward.xp, coins: reward.coins, streak: reward.streak }),
      reward.spins ? t("lesson.reward_spins", { spins: reward.spins }) : "",
      reward.capped ? t("lesson.reward_capped") : "",
    ].filter(Boolean).join(" ");
    const memeFigure = document.getElementById("reward-meme");
    if (reward.meme) {
      memeFigure.querySelector("img").src = window.publicAsset
        ? window.publicAsset(reward.meme.url)
        : reward.meme.url;
      memeFigure.querySelector("figcaption").textContent = reward.meme.caption || "";
      memeFigure.style.display = "block";
    }
    const medals = reward.medals || [];
    const medalList = document.getElementById("reward-medals");
    medalList.innerHTML = medals.map((medal) =>
      `<div class="medal"><span class="icon">${escapeHtml(medal.icon)}</span>` +
      `<span class="name">${escapeHtml(medal.title)}</span></div>`).join("");
    medalList.style.display = medals.length ? "grid" : "none";
    document.getElementById("reward-modal").classList.add("visible");
  }

  function describeResult(result) {
    const lines = [];
    lines.push(result.correct
      ? `<span class="ok">${escapeHtml(t("lesson.correct"))}</span>`
      : `<span class="bad">${escapeHtml(t("lesson.incorrect"))}</span>`);
    if (result.correct && result.explanation) lines.push(escapeHtml(result.explanation));
    if (result.error) lines.push(`<span class="bad">${escapeHtml(result.error)}</span>`);
    if (result.output) lines.push(`${t("lesson.output")}\n${escapeHtml(result.output)}`);
    (result.checks || []).forEach((check) => {
      const mark = check.passed ? '<span class="ok">✓</span>' : '<span class="bad">✗</span>';
      lines.push(`${mark} ${escapeHtml(check.call)} → ${t("lesson.expected")} ${escapeHtml(JSON.stringify(check.expected))}` +
        (check.passed ? "" : `, ${t("lesson.received")} ${escapeHtml(JSON.stringify(check.got))}`) +
        (check.error ? ` (${escapeHtml(check.error)})` : ""));
    });
    return lines.join("\n");
  }

  document.querySelectorAll(".task").forEach((card) => {
    const taskId = card.dataset.id;
    const kind = card.dataset.kind;
    const output = card.querySelector(".output");
    const assistantOutput = card.querySelector(".assistant-output");
    const checkButton = card.querySelector(".check-btn");
    const hintButton = card.querySelector(".hint-btn");
    const questionInput = card.querySelector(".assistant-question");
    let selectedOption = null;
    let hintStep = 1;

    card.querySelectorAll(".option").forEach((button) => {
      button.onclick = () => {
        card.querySelectorAll(".option").forEach((other) => other.classList.remove("selected"));
        button.classList.add("selected");
        selectedOption = button.dataset.value;
      };
    });
    const editorCode = () => card.querySelector(".editor")?.value || "";
    const collectAnswer = () => {
      if (kind === "quiz") return { answer: selectedOption || "" };
      if (kind === "predict") return { answer: card.querySelector(".answer-input").value };
      return { code: editorCode() };
    };
    const showOutput = (html) => {
      output.style.display = "block";
      output.innerHTML = html;
    };

    checkButton.onclick = async () => {
      checkButton.disabled = true;
      showOutput(escapeHtml(t("lesson.checking")));
      try {
        const result = await postJson(`${API_BASE_URL}/tasks/${taskId}/check`, collectAnswer());
        showOutput(describeResult(result));
        if (result.correct) card.classList.add("correct");
        if (result.lesson_done) showReward(result.lesson_done);
      } catch (error) {
        showOutput(`<span class="bad">${escapeHtml(errorText(error))}</span>`);
      } finally {
        checkButton.disabled = false;
      }
    };

    hintButton.onclick = async () => {
      hintButton.disabled = true;
      assistantOutput.style.display = "block";
      assistantOutput.textContent = t("lesson.assistant_thinking");
      try {
        const result = await postJson(`${API_BASE_URL}/tasks/${taskId}/assistant`, {
          question: questionInput.value,
          code: kind === "code" ? editorCode() : "",
          hint_step: hintStep,
        });
        assistantOutput.textContent = `🦔 ${result.message}`;
        questionInput.value = "";
        if (result.can_request_more) {
          hintStep += 1;
          hintButton.textContent = t("lesson.assistant_more");
        } else {
          hintButton.textContent = t("lesson.assistant_done");
          hintButton.disabled = true;
          return;
        }
      } catch (error) {
        assistantOutput.textContent = `🦔 ${errorText(error)}`;
      }
      hintButton.disabled = false;
    };
  });
})();
