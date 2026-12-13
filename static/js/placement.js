// Placement test: questions are shown in stages, the server checks the answers.
(() => {
  const API_BASE_URL = window.API_BASE_URL || "/codehog/hog";
  const byId = (id) => document.getElementById(id);

  let queue = [...window.QUESTIONS];
  const answers = [];
  let currentQuestion = null;
  let selectedOption = null;
  let shownCount = 0;
  let experience = "";

  function showQuestion(question) {
    currentQuestion = question;
    selectedOption = null;
    shownCount += 1;
    byId("question-counter").textContent = t("test.question", { count: shownCount });
    byId("progress-bar").style.width = Math.min(100, (shownCount - 1) * 100 / 6) + "%";
    byId("question-text").textContent = question.text;
    byId("question-code").textContent = question.code || "";
    byId("question-code").style.display = question.code ? "block" : "none";
    byId("answer-btn").disabled = true;

    const container = byId("question-options");
    container.innerHTML = "";
    question.options.forEach((option) => {
      const button = document.createElement("button");
      button.className = "option";
      button.textContent = option;
      button.onclick = () => {
        container.querySelectorAll(".option").forEach((other) => other.classList.remove("selected"));
        button.classList.add("selected");
        selectedOption = option;
        byId("answer-btn").disabled = false;
      };
      container.appendChild(button);
    });
  }

  async function submitStage() {
    let data;
    try {
      const response = await fetch(`${API_BASE_URL}/test/submit`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers, experience }),
      });
      data = await response.json();
      if (!response.ok) throw responseError(response, data);
    } catch (error) {
      showError(errorText(error), submitStage);
      return;
    }
    if (!data.done) {
      queue = data.questions;
      showQuestion(queue.shift());
      return;
    }
    showResult(data);
  }

  function showResult(result) {
    byId("test-flow").style.display = "none";
    byId("test-result").style.display = "block";
    byId("result-level").textContent = result.level_label;
    if (result.from_zero) {
      byId("result-score").textContent = t("test.from_zero");
      byId("result-gaps").textContent = t("test.from_zero_gaps");
      byId("review-card").style.display = "none";
    } else {
      byId("result-score").textContent = t("test.score", {
        correct: result.correct, total: result.total,
      });
      byId("result-gaps").textContent = (result.weak_topics.length
        ? t("test.weak_topics", { topics: result.weak_topics.join(", ") })
        : t("test.no_gaps"))
        + (experience === "other" ? ` ${t("test.other_language")}` : "");
    }
    byId("continue-link").href = "#/register";

    const review = byId("review");
    review.innerHTML = "";
    result.explanations.forEach((item) => {
      const line = document.createElement("p");
      line.textContent = `${item.correct ? "✅" : "❌"} ${item.text}`;
      review.appendChild(line);
    });
  }

  function acceptAnswer(value) {
    answers.push({ id: currentQuestion.id, answer: value });
    if (queue.length) {
      showQuestion(queue.shift());
    } else {
      submitStage();
    }
  }

  byId("answer-btn").onclick = () => selectedOption && acceptAnswer(selectedOption);
  byId("skip-btn").onclick = () => acceptAnswer("");

  document.querySelectorAll("[data-experience]").forEach((button) => {
    button.onclick = () => {
      experience = button.dataset.experience;
      byId("experience").style.display = "none";
      if (experience === "none") {
        submitStage();
      } else {
        byId("test-flow").style.display = "block";
        showQuestion(queue.shift());
      }
    };
  });
})();
