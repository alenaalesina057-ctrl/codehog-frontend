// Independent static SPA client. The backend URL is explicit runtime configuration.
(() => {
  const config = window.CODEHOG_CONFIG || {};
  const API_BASE_URL = (config.apiBaseUrl || "/codehog/hog").replace(/\/$/, "");
  const FRONTEND_BASE_PATH = (config.basePath || "").replace(/\/$/, "");
  window.API_BASE_URL = API_BASE_URL;
  window.publicAsset = (url) => {
    if (/^https?:\/\//.test(url)) return url;
    const path = url.startsWith("/codehog/static/") ? url.slice(8) : url;
    return `${FRONTEND_BASE_PATH}${path}`;
  };

  const app = document.getElementById("app");
  const header = document.getElementById("site-header");
  const footer = document.getElementById("site-footer");
  const bonusArea = document.getElementById("bonus-area");
  let bootstrap = null;

  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[char]));
  const asset = (path) => `${FRONTEND_BASE_PATH}/static/${path}`;
  const routeLink = (path) => `#${path}`;

  async function api(path, options = {}) {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: "include",
      headers: options.body
        ? { "Content-Type": "application/json", ...(options.headers || {}) }
        : options.headers,
    });
    const data = await response.json();
    if (!response.ok) {
      if (response.status === 401 && !path.startsWith("/auth/")) {
        location.hash = "#/login";
      }
      throw responseError(response, data);
    }
    return data;
  }

  function loadScript(name) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = asset(`js/${name}`);
      script.onload = resolve;
      script.onerror = reject;
      document.body.appendChild(script);
    });
  }

  function hedgehog(equipped = {}, height = 220) {
    const candidate = equipped.skin || "1-1";
    const skin = /^[1-6]-[1-9]$/.test(candidate) ? candidate : "1-1";
    return `<div class="hedgehog" style="--height:${height}px">
      <img src="${asset(`img/skins/${skin}.webp`)}" alt="${esc(t("alt.hedgehog"))}" loading="lazy">
    </div>`;
  }

  function renderChrome() {
    const user = bootstrap.user;
    const languageLinks = Object.entries(bootstrap.languages).map(([code, label]) =>
      `<a href="#/" data-lang="${esc(code)}" class="${code === bootstrap.language ? "selected" : ""}">${esc(label)}</a>`
    ).join("");
    header.innerHTML = `
      <a class="logo" href="${routeLink(user ? "/app" : "/")}">
        <img src="${asset("img/logo/logo-64.webp")}" alt="" width="34" height="34">
        Code<span>Hogwarts</span>
      </a>
      <nav class="metrics">
        <span class="languages">${languageLinks}</span>
        ${user ? `
          <span class="metric coins">🪙 <b id="balance">${esc(user.balance_display)}</b></span>
          <span class="metric streak">🔥 ${esc(user.streak_current)}</span>
          <span class="metric">⭐ ${esc(user.xp)}</span>
          <a class="metric" href="#/profile">${esc(t("header.profile"))}</a>
          <a class="metric" href="#/shop">${esc(t("header.shop"))}</a>
          ${user.is_admin ? `<a class="metric" href="#/admin">${esc(t("header.admin"))}</a>` : ""}
          <a class="metric" href="#/login" id="logout-link">${esc(t("header.logout"))}</a>
        ` : `<a class="metric" href="#/login">${esc(t("header.login"))}</a>`}
      </nav>`;
    footer.innerHTML = `${esc(t("footer.tagline"))}<br>
      <a href="#/terms">${esc(t("footer.terms"))}</a>
      <a href="#/privacy">${esc(t("footer.privacy"))}</a>`;
    header.querySelectorAll("[data-lang]").forEach((link) => {
      link.onclick = async (event) => {
        event.preventDefault();
        await api("/preferences/language", {
          method: "PUT", body: JSON.stringify({ code: link.dataset.lang }),
        });
        location.reload();
      };
    });
    const logout = document.getElementById("logout-link");
    if (logout) logout.onclick = async (event) => {
      event.preventDefault();
      await api("/auth/logout", { method: "POST" });
      location.hash = "#/";
      location.reload();
    };
  }

  function landingView() {
    document.title = t("meta.title");
    app.innerHTML = `
      <section class="hero">
        <div>
          <h1>${esc(t("hero.title1"))}<br>${esc(t("hero.title2"))} <em>${esc(t("hero.accent"))}</em>.</h1>
          <p class="subtitle">${esc(t("hero.subtitle"))}</p>
          <a class="btn large" href="#/test">${esc(t("hero.button"))}</a>
          <div class="hero-note">${esc(t("hero.note"))}</div>
        </div>
        <div class="stage">
          <span class="tag" style="position:absolute;top:20px;left:20px">${esc(t("landing.helper_tag"))}</span>
          <img src="${asset("img/skins/1-1.webp")}" width="440" height="356" alt="${esc(t("alt.laptop"))}">
        </div>
      </section>
      <section style="padding-bottom:8px"><div class="showcase" id="showcase">
        ${[["1-1", "01", "landing.start", "landing.start_caption"],
           ["3-6", "02", "landing.level3", "landing.level3_caption"],
           ["5-7", "03", "landing.level6", "landing.level6_caption"]].map(([skin, number, title, caption], index) => `
          <figure class="showcase-item ${index === 0 ? "active" : ""}">
            <img src="${asset(`img/skins/${skin}.webp`)}" alt="${esc(t(title))}">
            <figcaption><span class="tag">${number} / ${esc(t(title))}</span><span class="muted">${esc(t(caption))}</span></figcaption>
          </figure>`).join("")}
      </div></section>
      <div class="steps">
        <div class="step"><b>01</b> ${esc(t("step.test"))}</div><div class="step">→</div>
        <div class="step"><b>02</b> ${esc(t("step.course"))}</div><div class="step">→</div>
        <div class="step"><b>03</b> ${esc(t("step.practice"))}</div>
      </div>
      <section class="grid three" style="padding-bottom:56px">
        ${[["card.course.title", "card.course.text"], ["card.code.title", "card.code.text"],
           ["card.coins.title", "card.coins.text"]].map(([title, text]) => `
          <div class="card"><h3 style="margin-top:0">${esc(t(title))}</h3><p class="muted">${esc(t(text))}</p></div>`).join("")}
      </section>`;
    return loadScript("landing.js");
  }

  function testView(data) {
    document.title = t("test.title");
    window.QUESTIONS = data.questions;
    app.innerHTML = `<div class="container narrow" style="padding:40px 0">
      <div id="experience"><div class="card"><h2 style="margin-top:0">${esc(t("test.experience_title"))}</h2>
        <p class="muted">${esc(t("test.experience_text"))}</p><div class="options">
          <button class="option" data-experience="none">${esc(t("test.experience_none"))}</button>
          <button class="option" data-experience="other">${esc(t("test.experience_other"))}</button>
          <button class="option" data-experience="python">${esc(t("test.experience_python"))}</button>
        </div></div></div>
      <div id="test-flow" style="display:none">
        <div class="muted" id="question-counter">${esc(t("test.question", { count: 1 }))}</div><div class="progress"><i id="progress-bar" style="width:0%"></i></div>
        <div class="card"><h2 id="question-text" style="margin-top:0"></h2>
          <pre class="code-block" id="question-code"></pre><div class="options" id="question-options"></div>
          <div style="margin-top:20px;display:flex;gap:10px;align-items:center">
            <button class="btn" id="answer-btn" disabled>${esc(t("test.answer"))}</button><button class="btn ghost" id="skip-btn">${esc(t("test.skip"))}</button>
          </div></div></div>
      <div id="test-result" style="display:none"><div class="card center">
        <img src="${asset("img/logo/logo-128.webp")}" width="72" height="72" alt="">
        <h2>${esc(t("test.your_level"))} <span id="result-level" style="color:var(--accent)"></span></h2>
        <p class="muted" id="result-score"></p><div id="result-gaps" class="muted"></div>
        <a class="btn large" id="continue-link" href="#/register">${esc(t("test.continue"))}</a></div>
        <div class="card" id="review-card" style="margin-top:16px"><h3>${esc(t("test.review"))}</h3><div id="review"></div></div>
      </div></div>`;
    return loadScript("placement.js");
  }

  async function registerView() {
    const options = await api("/registration/options");
    document.title = t("register.title");
    app.innerHTML = `<div class="container narrow" style="padding:44px 0"><div class="card">
      <h2 style="margin-top:0">${esc(t("register.heading"))}</h2>
      ${options.level ? `<div class="alert-success">${esc(t("test.your_level"))} <b>${esc(options.level_label)}</b></div>` :
        `<p class="muted">${esc(t("register.test_missing"))} <a href="#/test">${esc(t("register.take_test"))}</a>${esc(t("register.test_missing_end"))}</p>`}
      <div id="form-error" class="alert-error" style="display:none"></div>
      <form id="register-form">
        <label for="username">${esc(t("register.username"))}</label><input id="username" name="username" required minlength="2" maxlength="64" autocomplete="nickname">
        <label for="email">${esc(t("register.email"))}</label><input id="email" name="email" type="email" required autocomplete="email">
        <label>${esc(t("register.choose_hedgehog"))}</label><div class="starter-picker">
          ${options.starter_skins.map((skin, index) => `<label title="${esc(skin.name)}">
            <input type="radio" name="skin" value="${esc(skin.sku)}" ${index === 0 ? "checked" : ""}>
            <img src="${asset(`img/skins/${skin.asset_key}.webp`)}" alt="${esc(skin.name)}"></label>`).join("")}
        </div>
        <label for="password">${esc(t("register.password"))}</label><input id="password" name="password" type="password" required minlength="8" maxlength="128" autocomplete="new-password">
        <p class="muted">${esc(t("register.legal_age"))} <a href="#/terms">${esc(t("register.terms"))}</a> ${esc(t("register.and"))} <a href="#/privacy">${esc(t("register.privacy"))}</a>.</p>
        <button class="btn large" type="submit" style="width:100%">${esc(t("register.submit"))}</button>
      </form><p class="muted center">${esc(t("register.have_account"))} <a href="#/login">${esc(t("register.login"))}</a></p>
    </div></div>`;
    document.getElementById("register-form").onsubmit = async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const error = document.getElementById("form-error");
      error.style.display = "none";
      try {
        await api("/auth/register", { method: "POST", body: JSON.stringify({
          username: form.username.value,
          email: form.email.value,
          password: form.password.value,
          level: options.level || "beginner",
          skin: new FormData(form).get("skin"),
        }) });
        location.hash = "#/app";
        location.reload();
      } catch (err) {
        error.textContent = errorText(err);
        error.style.display = "block";
      }
    };
  }

  function loginView() {
    document.title = t("login.title");
    app.innerHTML = `<div class="container narrow" style="padding:44px 0"><div class="card">
      <h2 style="margin-top:0">${esc(t("login.heading"))}</h2><div id="form-error" class="alert-error" style="display:none"></div>
      <form id="login-form"><label for="identifier">${esc(t("login.identifier"))}</label>
        <input id="identifier" name="identifier" required autocomplete="username">
        <label for="password">${esc(t("login.password"))}</label><input id="password" name="password" type="password" required autocomplete="current-password">
        <button class="btn large" type="submit" style="width:100%">${esc(t("login.submit"))}</button></form>
      <p class="muted center">${esc(t("login.no_account"))} <a href="#/test">${esc(t("login.take_test"))}</a></p></div></div>`;
    document.getElementById("login-form").onsubmit = async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      try {
        await api("/auth/login", { method: "POST", body: JSON.stringify({
          identifier: form.identifier.value, password: form.password.value,
        }) });
        location.hash = "#/app";
        location.reload();
      } catch (err) {
        const error = document.getElementById("form-error");
        error.textContent = errorText(err);
        error.style.display = "block";
      }
    };
  }

  function wheelMarkup(sectors, spins) {
    // Keep the wheel geometry proportional to the actual reward weights.
    // Small-probability rewards are listed below the wheel instead of forcing
    // unreadable labels into narrow sectors.
    const colors = ["#20B8A6", "#438DEB", "#9466C8", "#F2A93B", "#E76578"];
    const total = sectors.reduce((sum, sector) => sum + Number(sector.weight || 0), 0);
    const pointOnCircle = (radius, degrees) => {
      const radians = degrees * Math.PI / 180;
      return {
        x: 100 + radius * Math.cos(radians),
        y: 100 + radius * Math.sin(radians),
      };
    };

    let offset = 0;
    const centers = [];
    const arcs = sectors.map((sector, index) => {
      const weight = Math.max(0, Number(sector.weight || 0));
      const share = total > 0 ? weight * 360 / total : 360 / Math.max(1, sectors.length);
      const start = -90 + offset;
      const end = start + share;
      const middle = start + share / 2;
      centers.push(middle);

      const from = pointOnCircle(94, start);
      const to = pointOnCircle(94, end);
      const largeArc = share > 180 ? 1 : 0;

      // Keep labels horizontal and centred. Very narrow sectors use the
      // colour-coded legend below, where every reward remains readable.
      let label = "";
      if (share >= 30) {
        const labelPoint = pointOnCircle(57, middle);
        label = `<text class="wheel-sector-label" x="${labelPoint.x.toFixed(2)}" y="${(labelPoint.y + 4).toFixed(2)}" text-anchor="middle">${esc(sector.coins)}</text>`;
      }

      offset += share;
      return `<path d="M 100 100 L ${from.x.toFixed(3)} ${from.y.toFixed(3)} A 94 94 0 ${largeArc} 1 ${to.x.toFixed(3)} ${to.y.toFixed(3)} Z"
        fill="${colors[index % colors.length]}" stroke="#172329" stroke-width="1.8" stroke-linejoin="round"/>${label}`;
    }).join("");

    const legend = sectors.map((sector, index) =>
      `<span class="wheel-legend-item"><i aria-hidden="true" style="--sector-color:${colors[index % colors.length]}"></i><b>${esc(sector.coins)}</b><span>монет</span></span>`
    ).join("");

    return `<div class="modal" id="wheel-modal"><div class="dialog wheel-dialog" role="dialog" aria-modal="true" aria-labelledby="wheel-heading">
      <div class="wheel-heading"><span class="wheel-kicker">CODEHOGWARTS</span><h2 id="wheel-heading">${esc(t("wheel.title"))}</h2>
        <p class="wheel-subtitle">${esc(t("wheel.available"))} <b>${spins}</b></p></div>
      <div class="wheel-wrap"><div class="pointer" aria-hidden="true"></div><svg class="wheel" id="wheel" viewBox="0 0 200 200" role="img" aria-label="Колесо с наградами" data-sector-centers="${centers.join(",")}">
        <circle cx="100" cy="100" r="98" fill="#111C22" stroke="#F3BE57" stroke-width="2.5"/>
        ${arcs}
        <circle cx="100" cy="100" r="27" fill="#19272E" stroke="#F3BE57" stroke-width="3"/>
        <circle cx="100" cy="100" r="21" fill="#263941" stroke="#FFFFFF" stroke-opacity=".18" stroke-width="1"/>
        <image href="${asset("img/logo/logo-128.webp")}" x="82" y="82" width="36" height="36" preserveAspectRatio="xMidYMid meet"/>
      </svg></div>
      <div class="wheel-legend" aria-label="Возможные награды">${legend}</div>
      <p class="wheel-result" id="wheel-result">${esc(t("wheel.available"))} <b>${spins}</b></p>
      <button class="btn wheel-spin-btn" id="spin-btn" ${spins ? "" : "disabled"}>${esc(t("wheel.spin"))}</button>
      <button class="btn ghost wheel-close-btn" id="close-wheel">${esc(t("common.close"))}</button>
    </div></div>`;
  }

  function dashboardView(data) {
    document.title = t("dashboard.title");
    bootstrap.user = data.user;
    renderChrome();
    bonusArea.innerHTML = data.bonuses.map((bonus) => `<div class="alert-success">🎁 +${bonus.amount} 🪙 — ${esc(bonus.comment)}</div>`).join("");
    app.innerHTML = `<section class="grid two" style="padding:24px 0;align-items:start">
      <div class="card"><h2>${esc(data.course.title)}</h2><p class="muted">${esc(data.course.summary)}</p>
        <div class="progress"><i style="width:${data.course.progress}%"></i></div>
        <div class="muted">${esc(t("dashboard.progress", { progress: data.course.progress, rank: data.user.rank }))}</div></div>
      <div class="card center">${hedgehog(data.equipped, 200)}<b>${esc(data.user.username)}</b>
        <div class="muted">🔥 ${esc(t("dashboard.streak", { current: data.user.streak_current, best: data.user.streak_best }))}</div>
        <div style="margin-top:14px"><a class="btn ghost" href="#/shop">${esc(t("dashboard.shop"))}</a>
          <button class="btn" id="open-wheel" ${data.spins ? "" : "disabled"}>${esc(t("dashboard.wheel", { count: data.spins }))}</button></div></div>
      </section><section style="padding-bottom:40px">
        ${data.course.modules.map((module, moduleIndex) => `<div class="module"><h3>${moduleIndex + 1}. ${esc(module.title)}</h3>
          <p>${esc(module.description)}</p><div class="lessons">${module.lessons.map((lesson, index) => lesson.is_open ?
            `<a class="lesson ${lesson.is_completed ? "done" : ""}" href="#/lesson/${lesson.id}"><b>${lesson.is_completed ? "✓" : index + 1}</b><span>${esc(lesson.title)}</span></a>` :
            `<div class="lesson locked"><b>🔒</b><span>${esc(lesson.title)}</span></div>`).join("")}</div></div>`).join("")}
      </section>${wheelMarkup(data.sectors, data.spins)}`;
    return loadScript("wheel.js");
  }

  function safeTheory(text) {
    let safe = esc(text);
    safe = safe.replace(/`([^`\n]+?)`/g, "<code>$1</code>");
    safe = safe.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    safe = safe.replace(/(^|\s)\*([^*\n]+?)\*(?=\s|$)/g, "$1<em>$2</em>");
    return `<p>${safe.replace(/\n\n/g, "</p><p>").replace(/\n/g, "<br>")}</p>`;
  }

  function lessonView(data) {
    document.title = `${data.title} — CodeHogwarts`;
    app.innerHTML = `<div style="padding:24px 0 8px"><a class="muted" href="#/app">${esc(t("lesson.back"))}</a>
      <h1>${esc(data.title)}</h1><div class="muted">${esc(data.module_title)} · +${data.xp_reward} XP · +${data.coin_reward} 🪙</div></div>
      <div class="card" style="display:flex;gap:18px;align-items:center;margin-bottom:20px">
        ${hedgehog(data.equipped, 110)}<div><h3 style="margin:0">${esc(t("lesson.assistant_name"))}</h3>
        <p class="muted" style="margin:6px 0 0">${esc(t("lesson.assistant_description"))}</p></div></div>
      ${data.theory ? `<div class="card theory" style="margin-bottom:20px">${safeTheory(data.theory)}</div>` : ""}
      ${data.tasks.map((task, index) => `<div class="card task ${task.is_completed ? "correct" : ""}" data-id="${task.id}" data-kind="${esc(task.kind)}" style="margin-bottom:16px">
        <div class="tag">${esc(t("lesson.task_number", { current: index + 1, total: data.tasks.length }))}</div><h3>${esc(task.prompt)}</h3>
        ${["predict", "quiz"].includes(task.kind) && task.starter_code ? `<pre class="code-block">${esc(task.starter_code)}</pre>` : ""}
        ${task.kind === "quiz" ? `<div class="options">${task.options.map((option) => `<button class="option" data-value="${esc(option)}">${esc(option)}</button>`).join("")}</div>` : ""}
        ${task.kind === "predict" ? `<label>${esc(t("lesson.predict_label"))}</label><input class="answer-input" placeholder="${esc(t("lesson.predict_placeholder"))}">` : ""}
        ${!["quiz", "predict"].includes(task.kind) ? `<label>${esc(t("lesson.solution_label"))}</label><textarea class="editor" spellcheck="false">${esc(task.starter_code)}</textarea>` : ""}
        <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap"><button class="btn check-btn">${esc(t("lesson.check"))}</button></div>
        <div class="console output" style="margin-top:14px;display:none"></div>
        <div style="margin-top:16px;border-top:1px solid var(--border);padding-top:14px">
          <label>${esc(t("lesson.assistant_question"))}</label><input class="assistant-question" maxlength="1000" placeholder="${esc(t("lesson.assistant_placeholder"))}">
          <button class="btn ghost hint-btn" style="margin-top:8px">${esc(t("lesson.assistant_button"))}</button>
          <div class="console assistant-output" style="margin-top:10px;display:none"></div>
        </div></div>`).join("")}
      <div class="modal" id="reward-modal"><div class="dialog">${hedgehog(data.equipped, 130)}
        <h2>${esc(t("lesson.reward_title"))}</h2><p id="reward-text" class="muted"></p>
        <figure id="reward-meme" style="display:none"><img src="" alt="${esc(t("alt.meme"))}"><figcaption class="muted"></figcaption></figure>
        <div class="medals" id="reward-medals" style="display:none"></div><a class="btn large" href="#/app">${esc(t("lesson.reward_next"))}</a></div></div>`;
    return loadScript("lesson.js");
  }

  function skinCard(skin, unlocked, user) {
    const canBuy = !skin.owned && unlocked && (user.is_admin || user.coins >= skin.effective_price);
    return `<div class="card product skin-card ${skin.owned ? "owned" : ""} ${skin.is_equipped ? "active" : ""}" data-sku="${esc(skin.sku)}">
      <img src="${asset(`img/skins/${skin.asset_key}.webp`)}" alt="${esc(skin.name)}" loading="lazy">
      <h3>${esc(skin.name)}</h3><p class="muted">${esc(skin.description)}</p>
      ${skin.is_equipped ? `<button class="btn ghost" disabled>${esc(t("shop.active"))}</button>` :
        skin.owned ? `<button class="btn ghost equip-btn">${esc(t("shop.equip"))}</button>` :
        !unlocked ? `<button class="btn" disabled>🔒 ${skin.price} 🪙</button>` :
        canBuy ? `<button class="btn buy-btn">${skin.effective_price ? esc(t("shop.buy", { price: skin.effective_price })) : esc(t("shop.free"))}</button>` :
        `<button class="btn" disabled>${esc(t("shop.insufficient", { count: skin.effective_price - user.coins }))}</button>`}
      <div class="muted message"></div></div>`;
  }

  function shopView(data) {
    document.title = t("shop.title");
    app.innerHTML = `<section class="grid two" style="padding:30px 0;align-items:start">
      <div class="card center">${hedgehog(data.equipped)}<p class="muted">${esc(t("shop.current"))}</p></div>
      <div class="card"><h2>${esc(t("shop.balance", { balance: data.user.balance_display }))}</h2>
        ${data.free_starter ? `<div class="alert-success">${esc(t("shop.first_free"))}</div>` : ""}
        <p class="muted">${esc(t("shop.tiers_note"))}</p></div></section>
      ${data.tiers.map(({ tier, skins }) => `<section class="skin-tier ${tier <= data.unlocked_tier ? "" : "locked"}">
        <div class="skin-tier-header"><h2>${esc(t("shop.tier", { tier }))}</h2><span class="badge">${tier <= data.unlocked_tier ? esc(t("shop.open")) : esc(t("shop.locked_after", { module: tier - 1 }))}</span></div>
        <div class="skins">${skins.map((skin) => skinCard(skin, tier <= data.unlocked_tier, data.user)).join("")}</div></section>`).join("")}`;
    return loadScript("shop.js");
  }

  function profileView(data) {
    document.title = t("profile.title");
    const stats = [["🪙", "profile.coins_now", data.user.balance_display], ["🔥", "profile.streak_days", data.user.streak_current],
      ["🏆", "profile.best_streak", data.user.streak_best], ["⭐", "profile.xp", data.user.xp]];
    app.innerHTML = `<section class="grid two" style="padding:28px 0;align-items:start">
      <div class="card center">${hedgehog(data.equipped)}<h2>${esc(data.user.username)}</h2><div class="muted">${esc(data.user.level_label)} · ${esc(t("profile.rank", { rank: data.user.rank }))}</div></div>
      <div><div class="card"><h3>${esc(t("profile.stats"))}</h3><div class="grid" style="grid-template-columns:repeat(2,1fr);gap:12px">
        ${stats.map(([icon, caption, value]) => `<div class="stat"><span class="icon">${icon}</span><b>${esc(value)}</b><span class="muted">${esc(t(caption))}</span></div>`).join("")}</div></div>
        ${data.course ? `<div class="card"><h3>${esc(data.course.title)}</h3><div class="progress"><i style="width:${data.course.progress}%"></i></div>
          <a class="btn ghost" href="#/app">${esc(t("profile.to_course"))}</a></div>` : ""}</div></section>
      <h2>${esc(t("profile.collection"))} <span class="muted">${esc(t("profile.of", { current: data.collection.length, total: 54 }))}</span></h2>
      <div class="skins">${data.collection.map((skin) => skinCard(skin, true, data.user)).join("")}</div>
      <h2>${esc(t("profile.medals"))} <span class="muted">${esc(t("profile.of", { current: data.medals.filter((medal) => medal.earned).length, total: data.medals.length }))}</span></h2>
      <div class="medals" style="margin-bottom:50px">${data.medals.map((medal) => `<div class="medal ${medal.earned ? "" : "locked"}" title="${esc(medal.description)}">
        <span class="icon">${esc(medal.icon)}</span><span class="name">${esc(medal.title)}</span>
        <span class="tag">${medal.earned ? esc(t("profile.earned")) : `${medal.current}/${medal.target}`}</span></div>`).join("")}</div>`;
    return loadScript("shop.js");
  }

  function adminView(data) {
    document.title = t("admin.title");
    app.innerHTML = `<div style="padding:28px 0"><h1>${esc(t("admin.heading"))}</h1>
      <section class="grid three"><div class="card">${esc(t("admin.users"))}<h2>${data.total_users}</h2><p class="muted">${esc(t("admin.users_activity", { today: data.active_today, week: data.active_week }))}</p></div>
        <div class="card">${esc(t("admin.funnel"))}<h2>${Math.round(data.registration_rate)}%</h2><p class="muted">${esc(t("admin.funnel_text", { tests: data.tests_taken, registered: data.registered_after_test }))}</p></div>
        <div class="card">${esc(t("admin.success"))}<h2>${Math.round(data.success_rate)}%</h2><p class="muted">${esc(t("admin.attempts", { count: data.code_attempts }))}</p></div></section>
      <section class="grid two"><div class="card"><h3>${esc(t("admin.economy"))}</h3><p>${esc(t("admin.economy_text", { issued: data.coins_issued, spent: data.coins_spent, spins: data.spins }))}</p>
        ${Object.entries(data.by_level).map(([level, count]) => `<p>${esc(level)}: <b>${count}</b></p>`).join("")}</div>
        <div class="card"><h3>${esc(t("admin.bonus_all"))}</h3><form id="bonus-form"><label>${esc(t("admin.coins"))}</label><input name="amount" type="number" min="1" max="100000" value="100">
          <label>${esc(t("admin.reason"))}</label><input name="comment" maxlength="255"><button class="btn">${esc(t("admin.grant"))}</button></form></div></section>
      <section class="card"><h3>${esc(t("admin.quick_actions"))}</h3><button class="btn ghost" data-admin-action="unlock">${esc(t("admin.unlock"))}</button>
        <button class="btn ghost" data-admin-action="complete">${esc(t("admin.complete"))}</button><button class="btn ghost" data-admin-action="reset">${esc(t("admin.reset"))}</button></section>
      <section class="card"><h3>${esc(t("admin.user_count", { count: data.users.length }))}</h3><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse">
        <thead><tr><th>#</th><th>${esc(t("admin.name"))}</th><th>${esc(t("admin.email"))}</th><th>${esc(t("admin.level"))}</th><th>${esc(t("admin.stage"))}</th><th>${esc(t("admin.lessons"))}</th><th>${esc(t("admin.coins"))}</th><th></th></tr></thead>
        <tbody>${data.users.map((user) => `<tr><td>${user.id}</td><td>${esc(user.username)}</td><td>${esc(user.email)}</td><td>${esc(user.level)}</td>
          <td>${esc(user.stage)}</td><td>${user.lessons_done}/${user.total_lessons}</td><td>${user.coins}</td>
          <td><button class="badge" data-reset-user="${user.id}">${esc(t("admin.reset_short"))}</button></td></tr>`).join("")}</tbody></table></div></section></div>`;
    document.getElementById("bonus-form").onsubmit = async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      await api("/admin/bonus", { method: "POST", body: JSON.stringify({ amount: Number(form.amount.value), comment: form.comment.value }) });
      showError(t("admin.bonus_saved"));
    };
    document.querySelectorAll("[data-admin-action]").forEach((button) => button.onclick = async () => {
      await api(`/admin/${button.dataset.adminAction}`, { method: "POST" });
      location.reload();
    });
    document.querySelectorAll("[data-reset-user]").forEach((button) => button.onclick = async () => {
      await api(`/admin/reset/${button.dataset.resetUser}`, { method: "POST" });
      location.reload();
    });
  }

  function legalView(privacy = false) {
    const title = t(privacy ? "legal.privacy_title" : "legal.terms_title");
    document.title = title;
    app.innerHTML = `<div class="container narrow" style="padding:40px 0"><div class="card">
      <h1>${esc(title)}</h1>
      ${privacy ? `<p>${esc(t("legal.privacy_1"))}</p>
        <p>${esc(t("legal.privacy_2"))}</p>
        <p>${esc(t("legal.privacy_3"))}</p>
        ${bootstrap.contact_email ? `<p>${esc(t("legal.contact"))} <b>${esc(bootstrap.contact_email)}</b></p>` : ""}` :
        `<p>${esc(t("legal.terms_1"))}</p>
        <p>${esc(t("legal.terms_2"))}</p>
        <p>${esc(t("legal.terms_3"))}</p>`}
    </div></div>`;
  }

  async function route() {
    const path = location.hash.replace(/^#/, "") || "/";
    app.innerHTML = `<p class="muted center">${esc(t("common.loading"))}</p>`;
    bonusArea.innerHTML = "";
    try {
      if (path === "/") {
        if (bootstrap.user) return dashboardView(await api("/course"));
        return landingView();
      }
      if (path === "/test") return testView(await api("/test/questions"));
      if (path === "/register") return registerView();
      if (path === "/login") return loginView();
      if (path === "/app") return dashboardView(await api("/course"));
      const lessonMatch = path.match(/^\/lesson\/(\d+)$/);
      if (lessonMatch) return lessonView(await api(`/lessons/${lessonMatch[1]}`));
      if (path === "/shop") return shopView(await api("/shop"));
      if (path === "/profile") return profileView(await api("/profile"));
      if (path === "/admin") return adminView(await api("/admin/stats"));
      if (path === "/terms") return legalView(false);
      if (path === "/privacy") return legalView(true);
      location.hash = "#/";
    } catch (error) {
      if (error.status !== 401) {
        app.innerHTML = `<div class="card center"><h2>${esc(t("common.page_error"))}</h2><p class="muted">${esc(errorText(error))}</p>
          <a class="btn" href="#/">${esc(t("common.home"))}</a></div>`;
      }
    }
  }

  async function init() {
    bootstrap = await api("/bootstrap");
    setTranslations(bootstrap.language, bootstrap.translations);
    document.title = t("meta.title");
    document.querySelector('meta[name="description"]').content = t("meta.description");
    renderChrome();
    window.addEventListener("hashchange", route);
    await route();
  }

  init().catch((error) => {
    app.innerHTML = `<div class="card center"><h2>${esc(t("common.no_connection"))}</h2><p>${esc(errorText(error))}</p></div>`;
  });
})();
