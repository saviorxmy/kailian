(function () {
  const { PARTS, GEARS, PLANS, EXERCISES } = window.KAI;
  const app = document.getElementById("app");
  const gearName = Object.fromEntries(GEARS.map((g) => [g.id, g.name]));
  const partName = Object.fromEntries(PARTS.map((p) => [p.id, p.name]));
  partName.full = "全身";

  let plan = load("kailian-plan", { part: "chest", gear: "any", picks: {} });
  let session = load("kailian-session", null);
  let weights = load("kailian-weight", {});
  let favs = load("kailian-fav", []);
  let clock = 0;

  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }
  function save(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function exercise(id) { return EXERCISES.find((item) => item.id === id); }
  function stopClock() { if (clock) clearInterval(clock); clock = 0; }

  function options(slot, part, gear) {
    const all = EXERCISES.filter((item) => item.slot === slot && item.part === part)
      .sort((a, b) => a.rank - b.rank);
    if (gear === "any") return { list: all, fallback: false };
    const matched = all.filter((item) => item.equipment === gear);
    return matched.length ? { list: matched, fallback: false } : { list: all, fallback: true };
  }

  function buildPlan() {
    const spec = PLANS[plan.part];
    const used = new Set();
    return spec.map((entry, index) => {
      const slot = typeof entry === "string" ? entry : entry.slot;
      const part = typeof entry === "string" ? plan.part : entry.part;
      const key = `${plan.part}:${plan.gear}:${index}`;
      const found = options(slot, part, plan.gear);
      let list = found.list.filter((item) => !used.has(item.id));
      let fallback = found.fallback;
      if (!list.length) {
        list = EXERCISES.filter((item) => item.slot === slot && item.part === part && !used.has(item.id));
        fallback = true;
      }
      const pick = plan.picks[key] || 0;
      const choice = list[pick % Math.max(list.length, 1)];
      if (choice) used.add(choice.id);
      return {
        key,
        choice,
        fallback: Boolean(choice && (fallback || choice.equipment !== plan.gear) && plan.gear !== "any"),
        count: Math.max(list.length, 1),
      };
    });
  }

  function parse() {
    const raw = location.hash.replace(/^#\/?/, "");
    const [name, id] = raw.split("/").filter(Boolean);
    if (!name) return { name: "home" };
    return { name, id };
  }

  function render() {
    stopClock();
    const route = parse();
    document.querySelectorAll("nav a").forEach((link) => {
      const current = route.name === "move" ? "atlas" : route.name === "session" ? "home" : route.name;
      link.setAttribute("aria-current", link.dataset.nav === current ? "page" : "false");
    });
    if (route.name === "atlas") renderAtlas(route.id);
    else if (route.name === "move") renderMove(route.id);
    else if (route.name === "saved") renderSaved();
    else if (route.name === "session") renderSession();
    else renderHome();
  }

  function frames(ex) {
    return `<div class="pair">
      <figure class="frame">${window.KaiDraw.svg(ex, 0)}<figcaption><span>起点 · ${esc(ex.viewLabel)}</span>${esc(ex.aLabel)}</figcaption></figure>
      <figure class="frame">${window.KaiDraw.svg(ex, 1)}<figcaption><span>终点</span>${esc(ex.bLabel)}</figcaption></figure>
    </div>`;
  }

  function renderHome() {
    document.title = "今日训练 · 开练";
    const items = buildPlan();
    const days = [{ id: "full", name: "全身" }, ...PARTS];
    app.innerHTML = `
      <p class="kicker">${esc(partName[plan.part])} · ${esc(gearName[plan.gear])}</p>
      <h1>今日训练</h1>
      <p class="lede">按 01 到 04 的顺序完成。每项可换成同类动作。</p>
      <label class="field">部位</label>
      <div class="choices" id="parts">
        ${days.map((part) => `<button type="button" data-part="${part.id}" aria-pressed="${plan.part === part.id}">${esc(part.name)}</button>`).join("")}
      </div>
      <label class="field">器械</label>
      <div class="choices" id="gears">
        ${GEARS.map((gear) => `<button type="button" data-gear="${gear.id}" aria-pressed="${plan.gear === gear.id}">${esc(gear.name)}</button>`).join("")}
      </div>
      <ol class="plan">
        ${items.map((item, index) => {
          const ex = item.choice;
          if (!ex) return "";
          const gear = item.fallback
            ? `<span class="fallback">没有匹配的${esc(gearName[plan.gear])}，用了${esc(gearName[ex.equipment])}</span>`
            : esc(gearName[ex.equipment]);
          return `<li>
            <span class="num">${String(index + 1).padStart(2, "0")}</span>
            <div>
              <h2>${esc(ex.name)}</h2>
              <p>${esc(partName[ex.part])} · ${gear} · ${ex.sets} 组 × ${esc(ex.reps)}</p>
            </div>
            <button class="swap" type="button" data-swap="${item.key}" ${item.count < 2 ? "disabled" : ""}>换一个</button>
          </li>`;
        }).join("")}
      </ol>
      <button class="go" id="start" type="button">开始本节</button>
      ${offlineNote()}`;

    app.querySelectorAll("[data-part]").forEach((button) => {
      button.addEventListener("click", () => {
        plan.part = button.dataset.part;
        plan.picks = {};
        save("kailian-plan", plan);
        render();
      });
    });
    app.querySelectorAll("[data-gear]").forEach((button) => {
      button.addEventListener("click", () => {
        plan.gear = button.dataset.gear;
        plan.picks = {};
        save("kailian-plan", plan);
        render();
      });
    });
    app.querySelectorAll("[data-swap]").forEach((button) => {
      button.addEventListener("click", () => {
        plan.picks[button.dataset.swap] = (plan.picks[button.dataset.swap] || 0) + 1;
        save("kailian-plan", plan);
        render();
      });
    });
    document.getElementById("start").addEventListener("click", () => {
      session = {
        part: plan.part,
        items: items.map((item) => item.choice.id),
        index: 0,
        set: 1,
        phase: "work",
        restUntil: 0,
      };
      save("kailian-session", session);
      location.hash = "#/session";
    });
  }

  function renderSession() {
    if (!session || !session.items || !session.items.length) {
      location.hash = "#/";
      return;
    }
    if (session.phase === "done" || session.index >= session.items.length) {
      renderDone();
      return;
    }
    const ex = exercise(session.items[session.index]);
    document.title = `${ex.name} · 开练`;
    const resting = session.phase === "rest";
    app.innerHTML = `
      <div class="session-top">
        <a href="#/">返回今日</a>
        <span>${session.index + 1} / ${session.items.length}</span>
        <span>第 ${session.set} 组 / 共 ${ex.sets} 组</span>
      </div>
      <p class="kicker">${esc(partName[ex.part])} · ${esc(ex.viewLabel)}</p>
      <h1>${esc(ex.name)}</h1>
      <p class="feel">${esc(ex.cue)}</p>
      ${frames(ex)}
      ${resting ? `<div class="rest"><p>休息</p><strong id="clock">--</strong><button class="ghost" id="skip" type="button">跳过休息</button></div>` : `
        <div class="work">
          <p class="meta">这一组做 ${esc(ex.reps)}</p>
          ${ex.equipment === "body" ? "" : `<label>重量，公斤<input id="kg" inputmode="decimal" value="${esc(weights[ex.id] || "")}" /></label>`}
          <button class="go" id="did" type="button">本组完成</button>
        </div>`}`;

    const kg = document.getElementById("kg");
    if (kg) {
      kg.addEventListener("input", () => {
        weights[ex.id] = kg.value;
        save("kailian-weight", weights);
      });
    }
    const did = document.getElementById("did");
    if (did) did.addEventListener("click", completeSet);
    const skip = document.getElementById("skip");
    if (skip) skip.addEventListener("click", afterRest);
    if (resting) tick();
  }

  function completeSet() {
    const ex = exercise(session.items[session.index]);
    const last = session.set >= ex.sets && session.index >= session.items.length - 1;
    if (last) {
      session.phase = "done";
      session.index = session.items.length;
    } else {
      session.phase = "rest";
      session.restUntil = Date.now() + ex.rest * 1000;
    }
    save("kailian-session", session);
    render();
  }

  function afterRest() {
    const ex = exercise(session.items[session.index]);
    if (session.set >= ex.sets) {
      session.index += 1;
      session.set = 1;
    } else {
      session.set += 1;
    }
    session.phase = session.index >= session.items.length ? "done" : "work";
    save("kailian-session", session);
    render();
  }

  function tick() {
    const node = document.getElementById("clock");
    const paint = () => {
      const left = Math.max(0, session.restUntil - Date.now());
      const total = Math.ceil(left / 1000);
      const m = Math.floor(total / 60);
      const s = String(total % 60).padStart(2, "0");
      if (node) node.textContent = `${m}:${s}`;
      if (left <= 0) afterRest();
    };
    paint();
    clock = setInterval(paint, 250);
  }

  function renderDone() {
    document.title = "本节完成 · 开练";
    const names = (session.items || []).map((id) => exercise(id)).filter(Boolean);
    app.innerHTML = `
      <p class="kicker">${esc(partName[session.part] || "")}</p>
      <h1>本节完成</h1>
      <p class="lede">重量已记在这台设备上。</p>
      <ol class="done-list">
        ${names.map((ex) => `<li>${esc(ex.name)}${weights[ex.id] ? ` · 上次 ${esc(weights[ex.id])} 公斤` : ""}</li>`).join("")}
      </ol>
      <div class="row-actions">
        <button class="go" id="again" type="button">再做一遍</button>
        <a class="ghost" href="#/">回今天</a>
      </div>`;
    document.getElementById("again").addEventListener("click", () => {
      session.index = 0;
      session.set = 1;
      session.phase = "work";
      save("kailian-session", session);
      render();
    });
  }

  function renderAtlas(partId) {
    document.title = "图鉴 · 开练";
    const list = partId ? EXERCISES.filter((ex) => ex.part === partId) : EXERCISES;
    app.innerHTML = `
      <p class="kicker">图鉴</p>
      <h1>${esc(partId ? partName[partId] : "全部动作")}</h1>
      <div class="choices">
        <a class="ghost" href="#/atlas" ${partId ? "" : 'aria-current="page"'}>全部</a>
        ${PARTS.map((part) => `<a class="ghost" href="#/atlas/${part.id}" ${partId === part.id ? 'aria-current="page"' : ""}>${esc(part.name)}</a>`).join("")}
      </div>
      <input class="search" id="find" placeholder="搜索，例如深蹲、背阔" />
      <div class="move-list" id="list">${list.map(card).join("")}</div>`;
    const find = document.getElementById("find");
    const box = document.getElementById("list");
    find.addEventListener("input", () => {
      const q = find.value.trim().toLowerCase();
      const shown = list.filter((ex) => `${ex.name} ${ex.muscles.join(" ")} ${gearName[ex.equipment]}`.toLowerCase().includes(q));
      box.innerHTML = shown.map(card).join("") || `<p class="lede">没有找到。</p>`;
    });
  }

  function card(ex) {
    return `<a href="#/move/${ex.id}">
      <div class="thumb">${window.KaiDraw.svg(ex, 1)}</div>
      <div>
        <h2>${esc(ex.name)}</h2>
        <p class="meta">${esc(partName[ex.part])} · ${esc(gearName[ex.equipment])} · ${esc(ex.viewLabel)}</p>
      </div>
      <span class="meta">${favs.includes(ex.id) ? "已收藏" : ""}</span>
    </a>`;
  }

  function renderMove(id) {
    const ex = exercise(id);
    if (!ex) { location.hash = "#/atlas"; return; }
    document.title = `${ex.name} · 开练`;
    const on = favs.includes(ex.id);
    app.innerHTML = `
      <div class="crumb"><a href="#/atlas/${ex.part}">${esc(partName[ex.part])}</a><span>${esc(gearName[ex.equipment])}</span></div>
      <div class="session-top">
        <h1>${esc(ex.name)}</h1>
        <button class="star" id="fav" type="button" aria-pressed="${on}">${on ? "★" : "☆"}</button>
      </div>
      <p class="feel">${esc(ex.cue)}</p>
      ${frames(ex)}
      <div class="prose">
        <section>
          <h2>怎么做</h2>
          <ol>${ex.steps.map((step) => `<li>${esc(step)}</li>`).join("")}</ol>
        </section>
        <section>
          <h2>组数</h2>
          <p>${ex.sets} 组 × ${esc(ex.reps)}</p>
          <p class="meta">组间大约 ${ex.rest >= 60 ? Math.round(ex.rest / 60) + " 分钟" : ex.rest + " 秒"}</p>
          <h2>练到</h2>
          <div class="chips">${ex.muscles.map((m) => `<span>${esc(m)}</span>`).join("")}</div>
          <h2>容易做错</h2>
          <ul>${ex.mistakes.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>
        </section>
      </div>`;
    document.getElementById("fav").addEventListener("click", () => {
      favs = favs.includes(ex.id) ? favs.filter((item) => item !== ex.id) : favs.concat(ex.id);
      save("kailian-fav", favs);
      render();
    });
  }

  function renderSaved() {
    document.title = "收藏 · 开练";
    const list = favs.map(exercise).filter(Boolean);
    app.innerHTML = `
      <p class="kicker">本机</p>
      <h1>收藏的动作</h1>
      ${list.length ? `<div class="move-list">${list.map(card).join("")}</div>` : `<p class="lede">在图鉴里点星号。收藏保存在这台设备上。</p>`}`;
  }

  function offlineNote() {
    const online = location.protocol === "http:" || location.protocol === "https:";
    if (online) {
      return `<p class="offline"><a href="./开练.html" download="开练.html">下载离线版</a>保存到电脑或手机，断网后直接打开。</p>`;
    }
    return `<p class="offline">离线版。重量和收藏保存在这台设备。</p>`;
  }

  window.addEventListener("hashchange", render);
  render();
})();
