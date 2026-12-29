// Capture the recovery marker before Supabase processes and may clean the URL hash.
const initialRecoveryHash = window.location.hash;
const seedPlayers = [
 {id:1,name:"Levkaaa",points:4490,avatar:"",role:"Admin",joined:"2026",bio:"the god",completions:["super mario star","Super Like","Tecno Circles","Atlas Circles","Thinking Space II","Chingishan circles","every end 2"],hardest:"Steam",verifiedLevels:["Steam"]},
 {id:2,name:"Snejniybarsik",points:2200,avatar:"",role:"Player",joined:"2026",bio:"",completions:[],hardest:"Tecno Circles",verifiedLevels:["Tecno Circles","Atlas Circles","Chingishan circles","Nightcapes","XLED","XLD"]},
 {id:3,name:"Bonkara",points:4250,avatar:"",role:"Player",joined:"2026",bio:"",completions:["Steam","Thinking Space II"],hardest:"Steam",verifiedLevels:["RNG BRUH","super mario star","Super Like","CT full"]},
 {id:4,name:"Keyplay",points:150,avatar:"",role:"Player",joined:"2026",bio:"",completions:[],hardest:"Tipical old demon",verifiedLevels:["Tipical old demon","Every end 2"]},
 {id:5,name:"Erogdps",points:150,avatar:"",role:"Player",joined:"2026",bio:"",completions:[],hardest:"Every end",verifiedLevels:["Every end"]},
 {id:6,name:"SWB",points:450,avatar:"",role:"Player",joined:"2026",bio:"",completions:[],hardest:"Thinking Space II",verifiedLevels:["Thinking Space II"]},
];

//{ id:, name:" ", points:, avatar:"", role:"Player", joined:"2026", bio:"", completions:[""], hardest:"", verifiedLevels:[""] },

const seedLevels = [
  {id:214,name:"Steam",creator:"Levkaaa",difficulty:"Extreme Demon",position:1,description:"",verifier:"Levkaaa",banner:"https://imgur.com/SPLfcQV.png"},
  {id:207,name:"RNG BRUH",creator:"Bonkara",difficulty:"Extreme Demon",position:2,description:"",verifier:"Bonkara",banner:"https://imgur.com/BlOP39u.png"},
  {id:246,name:"super mario star",creator:"Bonkara",difficulty:"Extreme Demon",position:3,description:"",verifier:"Bonkara",banner:"https://imgur.com/8RterDz.png"},
  {id:251,name:"Super Like",creator:"Bonkara",difficulty:"Hard Demon",position:4,description:"",verifier:"Bonkara",banner:""},
  {id:248,name:"Tecno Circles",creator:"Snejniybarsik",difficulty:"Insane Demon",position:5,description:"",verifier:"Snejniybarsik",banner:""},
  {id:198,name:"Atlas Circles",creator:"Snejniybarsik",difficulty:"Hard Demon",position:6,description:"",verifier:"Snejniybarsik",banner:""},
  {id:238,name:"Thinking Space II",creator:"SWB",difficulty:"Insane Demon",position:7,description:"",verifier:"SWB",banner:""},
  {id:268,name:"CT full",creator:"Snejniybarsik",difficulty:"Hard Demon",position:8,description:"",verifier:"Bonkara",banner:""},
  {id:259,name:"Chingishan circles",creator:"Snejniybarsik",difficulty:"Medium Demon",position:9,description:"",verifier:"Snejniybarsik",banner:""},
  {id:220,name:"Nightcapes",creator:"Snejniybarsik",difficulty:"Medium Demon",position:10,description:"",verifier:"Snejniybarsik",banner:""},
  {id:191,name:"XLED",creator:"Snejniybarsik",difficulty:"Medium Demon",position:11,description:"",verifier:"Snejniybarsik",banner:""},
  {id:190,name:"XLD",creator:"Snejniybarsik",difficulty:"Medium Demon",position:12,description:"",verifier:"Snejniybarsik",banner:""},
  {id:139,name:"Every end",creator:"Erogdps",difficulty:"Medium Demon",position:13,description:"",verifier:"Erogdps",banner:""},
  {id:115,name:"Tipical old demon",creator:"KeyPlay",difficulty:"Medium Demon",position:14,description:"",verifier:"KeyPlay",banner:""},
  {id:146,name:"Every end 2",creator:"Keyplay",difficulty:"Insane Demon",position:15,description:"",verifier:"Keyplay",banner:""},
];

//{ id:, name:"", creator:"", difficulty:" Demon", position:, description:"", verifier:"", banner:"" },

const SUPABASE_URL = "https://gjchtvefktrbxtdoqivb.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_p9Xz1wi0kdpPqk_bu3zl5w_JDRE1ETj";
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

let players = seedPlayers.map(x => ({...x}));
let levels = seedLevels.map(x => ({...x}));
let adminType = "players", editingId = null;
let moderatorSession = false;
let currentUser = null;

async function loadDatabase({throwOnError = false} = {}) {
  const [p, l] = await Promise.all([
    db.from("players").select("*").order("points", {ascending:false}),
    db.from("levels").select("*").order("position", {ascending:true})
  ]);

  if (p.error || l.error) {
    const error = p.error || l.error;
    console.error("Supabase load error", error);
    $("#connection-status").textContent = "ОШИБКА ПОДКЛЮЧЕНИЯ";

    if (throwOnError) throw error;
    return;
  }

  players = (p.data || []).map(x => ({
    ...x,
    completions: Array.isArray(x.completions) ? x.completions : []
  }));

  levels = l.data || [];
  renderAll();
  $("#connection-status").textContent = "БАЗА ПОДКЛЮЧЕНА";
}

async function saveRecord(table, record) {
  const {error} = await db.from(table).upsert(record);
  if (error) throw error;
}

async function deleteRecord(table, id) {
  const {error} = await db.from(table).delete().eq("id", Number(id));
  if (error) throw error;
}

async function checkModerator() {
  const {data:{session}} = await db.auth.getSession();
  currentUser = session?.user || null;
  moderatorSession = false;

  if (currentUser) {
    const {data, error} = await db
      .from("moderators")
      .select("username")
      .eq("user_id", currentUser.id)
      .maybeSingle();

    if (!error && data) {
      moderatorSession = true;
      $("#open-login").textContent = "Панель модератора";
    }
  }

  if (!moderatorSession) $("#open-login").textContent = "Войти";
  return moderatorSession;
}

const $ = s => document.querySelector(s);

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
}[c]));

const initials = n => String(n || "?").trim().slice(0, 2).toUpperCase();

const sortedPlayers = () =>
  [...players].sort((a, b) => Number(b.points) - Number(a.points));

const sortedLevels = () =>
  [...levels].sort((a, b) => Number(a.position) - Number(b.position));

function avatar(p, cls = "avatar") {
  return `<span class="${cls}">${
    p.avatar
      ? `<img src="${esc(p.avatar)}" alt="">`
      : esc(initials(p.name))
  }</span>`;
}

function completionEntry(value) {
  if (typeof value === "string") return {level:value, url:""};

  if (value && typeof value === "object") {
    return {
      level:String(value.level || value.name || ""),
      url:String(value.url || "")
    };
  }

  return {level:"", url:""};
}

function validExternalUrl(value) {
  try {
    const u = new URL(String(value || ""));
    return ["http:", "https:"].includes(u.protocol) ? u.href : "";
  } catch (_) {
    return "";
  }
}

function verifiedLevelNames(player) {
  return (Array.isArray(player.verifiedLevels) ? player.verifiedLevels : [])
    .map(x => typeof x === "string" ? x : String(x?.level || x?.name || ""))
    .filter(Boolean);
}

function difficultyClass(d) {
  return d === "Insane Demon" ? "insane"
    : d === "Hard Demon" ? "hard"
    : d === "Medium Demon" ? "medium"
    : d === "Easy Demon" ? "easy"
    : "";
}

function showPage(name) {
  if (name === "admin" && !moderatorSession) {
    name = "login";
  }

  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));

  const page = $("#page-" + name);
  if (page) page.classList.add("active");

  document.querySelectorAll(".nav-link").forEach(b =>
    b.classList.toggle("active", b.dataset.page === name)
  );

  $("#crumb").textContent = ({
    home:"Обзор",
    levels:"Список уровней",
    players:"Рейтинг игроков",
    about:"О проекте",
    admin:"Панель модерации",
    login:"Вход",
    recovery:"Восстановление пароля",
    profile:"Профиль игрока",
    "level-detail":"Информация об уровне"
  })[name] || "Обзор";

  window.scrollTo(0, 0);

  if (name === "admin") renderAdmin();
}

function playerRow(p, i) {
  const rank = i + 1;
  const medal = rank <= 3 ? " medal-" + rank : "";

  return `<div class="table-row player-head">
    <span class="rank${medal}">#${rank}</span>
    <div class="player-cell">
      ${avatar(p)}
      <div>
        <div class="player-name">${esc(p.name)}</div>
        <div class="subline">${esc(p.role || "Player")} · ID ${esc(p.id)}</div>
      </div>
    </div>
    <span class="points">${Number(p.points).toLocaleString("en-US")} <span style="color:#8b79c9">✦</span></span>
    <span><button class="profile-link" data-profile="${esc(p.id)}">Открыть профиль ↗</button></span>
  </div>`;
}

function levelRow(l) {
  const rank = Number(l.position) || 0;
  const medal = rank <= 3 ? " medal-" + rank : "";

  return `<div class="table-row level-head">
    <span class="rank${medal}">#${esc(l.position)}</span>
    <div class="level-cell">
      <span class="level-icon">◇</span>
      <div style="min-width:0">
        <div class="level-name">${esc(l.name)}</div>
      </div>
    </div>
    <span class="subline" style="font-size:10px">${esc(l.creator)}</span>
    <span><span class="difficulty ${difficultyClass(l.difficulty)}">${esc(l.difficulty)}</span></span>
    <span class="level-id">${esc(l.id)}</span>
    <span class="level-verifier">${esc(l.verifier || "—")}</span>
  </div>`;
}

function renderHome() {
  const sp = sortedPlayers();

  $("#stat-levels").textContent = levels.length;
  $("#stat-players").textContent = players.length;
  $("#stat-score").textContent = players
    .reduce((sum, p) => sum + (Number(p.points) || 0), 0)
    .toLocaleString("en-US");

  const scoreNote = document.querySelector("#stat-score")
    ?.parentElement?.querySelector("small");

  if (scoreNote) scoreNote.textContent = "Общее число очков";

  $("#level-count").textContent = levels.length;

  $("#home-players").innerHTML = sp
    .slice(0, 5)
    .map((p, i) => playerRow(p, i))
    .join("");

  $("#featured-levels").innerHTML = sortedLevels()
    .slice(0, 3)
    .map((l, i) => {
      const banner = validExternalUrl(l.banner);

      const art = banner
        ? `<div class="featured-art featured-banner" style="background-image:linear-gradient(0deg,#10152299,#10152222),url('${esc(banner)}')"></div>`
        : `<div class="featured-art">${["◈", "⬡", "◇"][i]}</div>`;

      return `<article class="featured-card" data-level="${l.id}">
        ${art}
        <h3>${esc(l.name)}</h3>
        <p>Автор: ${esc(l.creator)}</p>
        <div class="featured-meta">
          <span class="difficulty ${difficultyClass(l.difficulty)}">${esc(l.difficulty)}</span>
          <b>#${l.position}</b>
        </div>
      </article>`;
    })
    .join("") || '<div class="empty-state">Пока нет добавленных уровней.</div>';
}

function renderPlayers() {
  const q = $("#player-search").value.toLowerCase();

  const list = sortedPlayers().filter(p =>
    p.name.toLowerCase().includes(q)
  );

  $("#players-list").innerHTML = list
    .map(p => playerRow(p, sortedPlayers().findIndex(x => x.id === p.id)))
    .join("") || '<div class="empty-state">Игроки не найдены.</div>';

  const top = sortedPlayers()[0];

  $("#leader-name").textContent = top?.name || "—";
  $("#leader-score").textContent = top
    ? Number(top.points).toLocaleString("en-US")
    : "0";
}

function renderLevels() {
  const q = $("#level-search").value.toLowerCase();
  const d = $("#level-difficulty").value;

  const list = sortedLevels().filter(l =>
    (l.name + " " + l.creator + " " + l.verifier + " " + l.id)
      .toLowerCase().includes(q) &&
    (!d || l.difficulty === d)
  );

  const head = document.querySelector("#page-levels .table-head");

  if (head) {
    head.innerHTML = "<span>МЕСТО</span><span>УРОВЕНЬ</span><span>СОЗДАТЕЛЬ</span><span>СЛОЖНОСТЬ</span><span>ID</span><span>ВЕРИФИКАТОР</span>";
  }

  $("#levels-list").innerHTML = list.map(levelRow).join("")
    || '<div class="empty-state">Уровни не найдены.</div>';
}

function openProfile(id) {
  const p = players.find(x => String(x.id) === String(id));
  if (!p) return;

  const completions = (p.completions || [])
    .map(completionEntry)
    .filter(x => x.level);

  const verified = verifiedLevelNames(p);

  const hardestName = String(p.hardest || "").trim();

  const hardest = levels.find(l =>
    String(l.name).toLowerCase() === hardestName.toLowerCase() ||
    String(l.id) === hardestName
  );

  const hardestCard = hardestName
    ? `<div class="profile-stat hardest-card">
        <span>ХАРДЕСТ</span>
        <strong>${esc(hardest?.name || hardestName)}</strong>
        <small>Позиция в топе: ${hardest ? "#" + esc(hardest.position) : "—"} · ID уровня: ${hardest ? esc(hardest.id) : "—"}</small>
      </div>`
    : `<div class="profile-stat hardest-card">
        <span>ХАРДЕСТ</span>
        <strong>Не указан</strong>
        <small>Укажи название в app.js или панели модератора.</small>
      </div>`;

  const completionHtml = completions.map(c => {
    const url = validExternalUrl(c.url);

    return `<div class="completed-item">
      <span class="level-icon">◇</span>
      <div class="completed-info">
        <b>${esc(c.level)}</b>
        <small>Пройденный уровень</small>
      </div>
      ${url ? `<a class="completion-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Ссылка на прохождение ↗</a>` : ""}
    </div>`;
  }).join("") || '<div class="empty-state">Пока нет подтверждённых прохождений.</div>';

  const verifiedHtml = verified.map(name =>
    `<div class="completed-item">
      <span class="level-icon">✓</span>
      <div>
        <b>${esc(name)}</b>
        <small>Верифицированный уровень</small>
      </div>
    </div>`
  ).join("") || '<div class="empty-state">Пока нет верифицированных уровней.</div>';

  $("#profile-content").innerHTML = `
    <div class="profile-hero">
      ${avatar(p, "profile-avatar")}
      <div>
        <h1>${esc(p.name)}</h1>
        <p>${esc(p.role || "Player")} · В сообществе с ${esc(p.joined || "—")}</p>
      </div>
      <div class="profile-id">ID ИГРОКА<b>${esc(p.id)}</b></div>
    </div>

    <div class="profile-stats">
      <div class="profile-stat">
        <span>МЕСТО</span>
        <strong>#${sortedPlayers().findIndex(x => String(x.id) === String(p.id)) + 1}</strong>
      </div>
      <div class="profile-stat">
        <span>ОЧКИ СООБЩЕСТВА</span>
        <strong>${Number(p.points).toLocaleString("en-US")} ✦</strong>
      </div>
      <div class="profile-stat">
        <span>ПРОЙДЕНО УРОВНЕЙ</span>
        <strong>${completions.length}</strong>
      </div>
      ${hardestCard}
    </div>

    <div class="profile-section">
      <h2>Об игроке</h2>
      <div class="panel" style="padding:16px;color:#aab5c8;font-size:11px;line-height:1.7">
        ${esc(p.bio || "Этот игрок пока не добавил описание.")}
      </div>
    </div>

    <div class="profile-section">
      <h2>Пройденные уровни</h2>
      <div class="completed-list">${completionHtml}</div>
    </div>

    <div class="profile-section">
      <h2>Верифицированные уровни</h2>
      <div class="completed-list">${verifiedHtml}</div>
    </div>`;

  showPage("profile");
}

function openLevel(id) {
  const l = levels.find(x => String(x.id) === String(id));
  if (!l) return;

  $("#level-detail-content").innerHTML = `
    <div class="profile-hero">
      <span class="profile-avatar">◇</span>
      <div>
        <div class="eyebrow">УРОВЕНЬ №${esc(l.position)}</div>
        <h1>${esc(l.name)}</h1>
        <p>Создатель: ${esc(l.creator)}</p>
      </div>
      <div class="profile-id">ID УРОВНЯ<b>${esc(l.id)}</b></div>
    </div>

    <div class="profile-stats">
      <div class="profile-stat">
        <span>МЕСТО В СПИСКЕ</span>
        <strong>#${esc(l.position)}</strong>
      </div>
      <div class="profile-stat">
        <span>СЛОЖНОСТЬ</span>
        <strong style="font-size:14px">${esc(l.difficulty)}</strong>
      </div>
      <div class="profile-stat">
        <span>ВЕРИФИКАТОР</span>
        <strong style="font-size:14px">${esc(l.verifier || "—")}</strong>
      </div>
    </div>

    <div class="profile-section">
      <h2>Информация об уровне</h2>
      <div class="panel" style="padding:16px;color:#aab5c8;font-size:11px;line-height:1.7">
        ${esc(l.description || "Описание отсутствует.")}
      </div>
    </div>`;

  showPage("level-detail");
}

function renderAdmin() {
  const data = adminType === "players" ? players : levels;

  $("#admin-title").textContent = adminType === "players"
    ? "Управление игроками"
    : "Управление уровнями";

  $("#add-record").textContent = adminType === "players"
    ? "＋ Добавить игрока"
    : "＋ Добавить уровень";

  $("#admin-records").innerHTML = data.map(x =>
    `<div class="admin-record">
      <div class="admin-record-main">
        <b>${esc(x.name)}</b>
        <small>${
          adminType === "players"
            ? `ID ${esc(x.id)} · ${Number(x.points).toLocaleString("ru-RU")} очков`
            : `№${esc(x.position)} · ID ${esc(x.id)} · ${esc(x.creator)}`
        }</small>
      </div>
      <div class="admin-record-actions">
        <button class="mini-button" data-edit="${esc(x.id)}">Изменить</button>
        <button class="mini-button danger" data-delete="${esc(x.id)}">Удалить</button>
      </div>
    </div>`
  ).join("") || '<div class="empty-state">Записей пока нет.</div>';
}

function field(label, name, value = "", type = "text", full = false, placeholder = "") {
  return `<div class="field ${full ? "full" : ""}">
    <label>${label}</label>
    <input name="${name}" type="${type}" value="${esc(value)}" placeholder="${placeholder}" ${name === "id" ? "required" : ""}>
  </div>`;
}

function selectField(label, name, value, options) {
  return `<div class="field">
    <label>${label}</label>
    <select name="${name}">
      ${options.map(o => `<option ${o === value ? "selected" : ""}>${o}</option>`).join("")}
    </select>
  </div>`;
}

function openEditor(id = null) {
  editingId = id;

  const isP = adminType === "players";
  const old = (isP ? players : levels)
    .find(x => String(x.id) === String(id)) || {};

  $("#form-title").textContent =
    (id ? "Изменить " : "Добавить ") +
    (isP ? "игрока" : "уровень");

  let html = field("ИМЯ", "name", old.name || "", "text", true);

  html += field(
    isP ? "ID ИГРОКА" : "ID УРОВНЯ",
    "id",
    old.id || "",
    "number"
  );

  if (isP) {
    html += field("ОЧКИ", "points", old.points ?? 0, "number");
    html += field("ССЫЛКА НА АВАТАР", "avatar", old.avatar || "", "url");
    html += field("РОЛЬ", "role", old.role || "Player");
    html += field("ДАТА РЕГИСТРАЦИИ", "joined", old.joined || "");

    const completionText = (old.completions || [])
      .map(x => {
        const c = completionEntry(x);
        return c.level + (c.url ? " | " + c.url : "");
      })
      .join("\n");

    html += `<div class="field full">
      <label>ПРОЙДЕННЫЕ УРОВНИ (один на строку: Название | ссылка)</label>
      <textarea name="completions" placeholder="Level1 | https://youtu.be/...">${esc(completionText)}</textarea>
    </div>`;

    const verifiedText = (old.verifiedLevels || [])
      .map(x => typeof x === "string" ? x : (x.level || x.name || ""))
      .join("\n");

    html += `<div class="field full">
      <label>ВЕРИФИЦИРОВАННЫЕ УРОВНИ (по одному на строку)</label>
      <textarea name="verifiedLevels" placeholder="Название уровня">${esc(verifiedText)}</textarea>
    </div>`;

    html += field(
      "ХАРДЕСТ (название уровня)",
      "hardest",
      old.hardest || "",
      "text",
      true
    );

    html += `<div class="field full">
      <label>ОПИСАНИЕ</label>
      <textarea name="bio">${esc(old.bio || "")}</textarea>
    </div>`;
  } else {
    html += field(
      "ПОЗИЦИЯ В СПИСКЕ",
      "position",
      old.position ?? 1,
      "number"
    );

    html += field("СОЗДАТЕЛЬ", "creator", old.creator || "");

    html += selectField(
      "СЛОЖНОСТЬ",
      "difficulty",
      old.difficulty || "Extreme Demon",
      [
        "Extreme Demon",
        "Insane Demon",
        "Hard Demon",
        "Medium Demon",
        "Easy Demon"
      ]
    );

    html += field("ВЕРИФИКАТОР", "verifier", old.verifier || "");

    html += field(
      "ССЫЛКА НА БАННЕР (Imgur)",
      "banner",
      old.banner || "",
      "url",
      true
    );

    html += `<div class="field full">
      <label>ОПИСАНИЕ</label>
      <textarea name="description">${esc(old.description || "")}</textarea>
    </div>`;
  }

  $("#form-fields").innerHTML = html;
  $("#admin-form-wrap").classList.remove("hidden");
}

function closeEditor() {
  $("#admin-form-wrap").classList.add("hidden");
}

document.addEventListener("click", e => {
  const page = e.target.closest("[data-page]");

  if (page) {
    showPage(page.dataset.page);
    return;
  }

  const profile = e.target.closest("[data-profile]");

  if (profile) {
    openProfile(profile.dataset.profile);
    return;
  }

  const level = e.target.closest("[data-level]");

  if (level) {
    openLevel(level.dataset.level);
    return;
  }

  const edit = e.target.closest("[data-edit]");

  if (edit) {
    openEditor(edit.dataset.edit);
    return;
  }

  const del = e.target.closest("[data-delete]");

  if (del) {
    if (confirm("Удалить эту запись?")) {
      (async () => {
        try {
          const table = adminType === "players" ? "players" : "levels";

          await deleteRecord(table, del.dataset.delete);

          if (adminType === "players") {
            players = players.filter(x => String(x.id) !== del.dataset.delete);
          } else {
            levels = levels.filter(x => String(x.id) !== del.dataset.delete);
          }

          renderAll();
          renderAdmin();
        } catch (err) {
          alert("Не удалось удалить запись: " + err.message);
        }
      })();
    }

    return;
  }

  const tab = e.target.closest("[data-admin-tab]");

  if (tab) {
    adminType = tab.dataset.adminTab;

    document.querySelectorAll(".admin-tab").forEach(b =>
      b.classList.toggle("active", b === tab)
    );

    renderAdmin();
  }
});

$("#level-search").addEventListener("input", renderLevels);
$("#level-difficulty").addEventListener("change", renderLevels);
$("#player-search").addEventListener("input", renderPlayers);

$("#add-record").addEventListener("click", () => openEditor());
$("#close-modal").addEventListener("click", closeEditor);
$("#cancel-modal").addEventListener("click", closeEditor);

$("#admin-form").addEventListener("submit", async e => {
  e.preventDefault();

  const f = Object.fromEntries(new FormData(e.target));
  f.id = Number(f.id);

  try {
    if (adminType === "players") {
      f.points = Number(f.points);

      f.completions = (f.completions || "")
        .split(/\r?\n|,/)
        .map(line => line.trim())
        .filter(Boolean)
        .map(line => {
          const parts = line.split("|");

          return {
            level: (parts.shift() || "").trim(),
            url: (parts.join("|") || "").trim()
          };
        })
        .filter(x => x.level);

      f.verifiedLevels = (f.verifiedLevels || "")
        .split(/\r?\n|,/)
        .map(x => x.trim())
        .filter(Boolean);

      f.hardest = (f.hardest || "").trim();

      await saveRecord("players", f);

      const idx = players.findIndex(x => x.id === f.id);

      if (idx >= 0) {
        players[idx] = f;
      } else {
        players.push(f);
      }
    } else {
      f.position = Number(f.position);
      f.banner = (f.banner || "").trim();

      await saveRecord("levels", f);

      const idx = levels.findIndex(x => x.id === f.id);

      if (idx >= 0) {
        levels[idx] = f;
      } else {
        levels.push(f);
      }
    }

    closeEditor();
    renderAll();
    renderAdmin();
  } catch (err) {
    alert("Не удалось сохранить запись: " + err.message);
  }
});

async function syncSeedData() {
  // Обновляем и добавляем игроков
  const playersUpsert = await db.from("players").upsert(seedPlayers);
  if (playersUpsert.error) throw playersUpsert.error;

  // Обновляем и добавляем уровни
  const levelsUpsert = await db.from("levels").upsert(seedLevels);
  if (levelsUpsert.error) throw levelsUpsert.error;

  // Удаляем записи, которых нет в seed-массивах
  for (const table of ["players", "levels"]) {
    const seeds = table === "players" ? seedPlayers : seedLevels;

    const {data, error} = await db.from(table).select("id");
    if (error) throw error;

    const keep = new Set(seeds.map(x => String(x.id)));

    const extras = (data || []).filter(
      x => !keep.has(String(x.id))
    );

    for (const item of extras) {
      const {error:deleteError} = await db
        .from(table)
        .delete()
        .eq("id", item.id);

      if (deleteError) throw deleteError;
    }
  }

  await loadDatabase({throwOnError:true});
}

$("#open-login").addEventListener("click", () =>
  showPage(moderatorSession ? "admin" : "login")
);

function installExtraControls() {
  const heroActions = document.querySelector(".hero-actions");

  if (heroActions && !document.querySelector("#community-chat-link")) {
    const a = document.createElement("a");
    a.id = "community-chat-link";
    a.className = "secondary-button";
    a.href = "https://t.me/EROGDPST";
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = "Перейти в чат ↗";
    a.style.textDecoration = "none";

    heroActions.appendChild(a);
  }

  const actions = document.querySelector(".admin-actions");

  if (actions && !document.querySelector("#sync-seeds")) {
    const b = document.createElement("button");

    b.id = "sync-seeds";
    b.type = "button";
    b.className = "secondary-button logout-button";
    b.textContent = "Синхронизировать app.js";

    actions.insertBefore(b, actions.querySelector("#logout"));

    b.addEventListener("click", async () => {
      if (!confirm("Синхронизировать seedPlayers и seedLevels с Supabase? Записи, которых нет в массивах, будут удалены.")) {
        return;
      }

      b.disabled = true;

      const label = b.textContent;
      b.textContent = "Синхронизация…";

      try {
        await syncSeedData();
        alert("Данные из app.js синхронизированы с Supabase.");
      } catch (err) {
        alert("Ошибка синхронизации: " + err.message);
      } finally {
        b.disabled = false;
        b.textContent = label;
      }
    });
  }
}

installExtraControls();

// Password recovery: send a Supabase recovery email back to this exact site URL.
$("#forgot-password").addEventListener("click", async () => {
  const email = $("#login-form").elements.email.value.trim();

  if (!email) {
    $("#login-error").textContent = "Сначала укажите email аккаунта.";
    return;
  }

  $("#login-error").textContent = "Отправляем письмо…";

  const redirectTo = window.location.origin + window.location.pathname;

  const {error} = await db.auth.resetPasswordForEmail(email, {redirectTo});

  $("#login-error").textContent = error
    ? "Не удалось отправить письмо: " + error.message
    : "Письмо отправлено. Откройте ссылку из письма на этом же устройстве и в этом браузере.";
});

$("#recovery-form").addEventListener("submit", async e => {
  e.preventDefault();

  const f = Object.fromEntries(new FormData(e.target));

  if (f.password !== f.confirm) {
    $("#recovery-error").textContent = "Пароли не совпадают.";
    return;
  }

  $("#recovery-error").textContent = "Сохраняем новый пароль…";

  const {error} = await db.auth.updateUser({password:f.password});

  if (error) {
    $("#recovery-error").textContent = "Не удалось изменить пароль: " + error.message;
    return;
  }

  $("#recovery-error").textContent = "Пароль изменён. Теперь можно войти с новым паролем.";

  e.target.reset();

  setTimeout(() => showPage("login"), 1800);
});

$("#login-form").addEventListener("submit", async e => {
  e.preventDefault();

  const data = Object.fromEntries(new FormData(e.target));

  $("#login-error").textContent = "Выполняется вход…";

  const {error} = await db.auth.signInWithPassword({
    email:data.email.trim(),
    password:data.password
  });

  if (error) {
    $("#login-error").textContent = "Ошибка входа: " + error.message;
    return;
  }

  const allowed = await checkModerator();

  if (!allowed) {
    await db.auth.signOut();

    $("#login-error").textContent =
      "У этого аккаунта нет прав модератора. Обратитесь к владельцу проекта.";

    return;
  }

  $("#login-error").textContent = "";
  e.target.reset();
  showPage("admin");
});

$("#logout").addEventListener("click", async () => {
  await db.auth.signOut();

  moderatorSession = false;
  currentUser = null;

  showPage("home");
  $("#open-login").textContent = "Войти";
});

db.auth.onAuthStateChange((_event, session) => {
  currentUser = session?.user || null;

  if (!session) {
    moderatorSession = false;
    $("#open-login").textContent = "Войти";
  }
});

function normalizeSeedFields() {
  seedLevels.forEach(l => {
    if (typeof l.banner !== "string") l.banner = "";
  });

  seedPlayers.forEach(p => {
    if (typeof p.hardest !== "string") p.hardest = "";
    if (!Array.isArray(p.verifiedLevels)) p.verifiedLevels = [];
  });
}

normalizeSeedFields();

function renderAll() {
  renderHome();
  renderPlayers();
  renderLevels();
}

document.querySelectorAll("[id^=year]").forEach(x =>
  x.textContent = new Date().getFullYear()
);

db.auth.onAuthStateChange((event, session) => {
  currentUser = session?.user || null;

  if (event === "PASSWORD_RECOVERY") {
    showPage("recovery");
  }
});

// Show the recovery form immediately when the email link returns to this page.
// Use the hash captured before Supabase's client initialization.
const recoveryParams = new URLSearchParams(initialRecoveryHash.replace(/^#/, ""));

if (
  recoveryParams.get("type") === "recovery" ||
  recoveryParams.has("access_token") && recoveryParams.get("type") === "recovery"
) {
  showPage("recovery");
}

(async () => {
  await checkModerator();
  await loadDatabase();

  if (moderatorSession) {
    $("#open-login").textContent = "Панель модератора";
  }
})();

(function addEROGDPSExtraStyles() {
  if (document.querySelector("#erogdps-extra-styles")) return;

  const s = document.createElement("style");
  s.id = "erogdps-extra-styles";

  s.textContent = ".completed-item{flex-wrap:wrap}.completed-info{flex:1;min-width:120px}.completion-link{color:#b9a5ff;font-size:10px;font-weight:700;text-decoration:none;white-space:nowrap}.completion-link:hover{text-decoration:underline}.field-hint{color:#8390a7;font-size:9px;line-height:1.5}.hero-actions{flex-wrap:wrap}";

  document.head.appendChild(s);
})();

// /* EROGDPS_LIST_V2_FIXES */
(function () {
  const s = document.createElement("style");

  s.textContent = "\n.rank.medal-1{color:#f5cf62!important}.rank.medal-2{color:#c8d1df!important}.rank.medal-3{color:#c98b62!important}.rank:not(.medal-1):not(.medal-2):not(.medal-3){color:#eef2fb!important}\n.level-head{grid-template-columns:55px minmax(145px,1.35fr) minmax(95px,1fr) 135px 75px minmax(110px,.9fr)}\n.featured-banner{background-size:cover;background-position:center;background-repeat:no-repeat}\n.completed-item{flex-wrap:wrap}.completed-info{min-width:110px;flex:1}\n.completion-link{margin-left:auto;border:1px solid #465273;background:#252f49;color:#c5b5ff;text-decoration:none;border-radius:6px;padding:7px 10px;font-size:9px;font-weight:700;white-space:nowrap}\n.completion-link:hover{background:#35415f;color:#fff}\n.hardest-card{grid-column:1/-1}.hardest-card strong{font-size:20px}.hardest-card small{display:block;color:#9aa8be;font-size:10px;margin-top:7px}\n@media(max-width:760px){.level-head{grid-template-columns:45px minmax(130px,1.35fr) minmax(90px,1fr) 120px 70px minmax(105px,.9fr)}.completion-link{margin-left:50px}}\n";

  document.head.appendChild(s);
})();