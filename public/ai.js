// 1. HTML要素の取得

const beforeAnalysis =
  document.getElementById("beforeAnalysis");

const afterAnalysis =
  document.getElementById("afterAnalysis");

const unfinishedList =
  document.getElementById("unfinishedList");

const todayList =
  document.getElementById("todayList");

const allPlanList =
  document.getElementById("allPlanList");

const registerList =
  document.getElementById("registerList");

const message =
  document.getElementById("message");



// 2. localStorageからデータ取得

function readJson(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value === null || value === undefined
      ? fallback
      : value;
  } catch (e) {
    return fallback;
  }
}

const tasksData = readJson("tasks", []);

// setting.html が保存する得意・苦手(5段階・理由・メモ)
const savedSkills = readJson("plannerSkills", []);
const plannerSkills =
  Array.isArray(savedSkills) ? savedSkills : [];

// setting.html が保存する勉強スタイル
const savedProfile = readJson("plannerProfile", {});

const profile = {
  weekdayMinutes: 120,
  weekendMinutes: 180,
  focusTime: "指定なし",
  sessionMinutes: 45,
  startType: "early"
};

if (savedProfile && typeof savedProfile === "object") {
  Object.keys(profile).forEach(key => {
    if (savedProfile[key] !== undefined) {
      profile[key] = savedProfile[key];
    }
  });
}

profile.weekdayMinutes =
  Number(profile.weekdayMinutes) || 120;

profile.weekendMinutes =
  Number(profile.weekendMinutes) || 180;

profile.sessionMinutes =
  Number(profile.sessionMinutes) || 45;



// 3. 日付の処理

// YYYY-MM-DD形式に変換
function formatDate(date) {
  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// 今日の日付
const today = formatDate(new Date());

// 指定日までの日数
function daysUntil(dateString) {
  if (!dateString) return 999;

  const deadline = new Date(
    dateString + "T00:00:00"
  );

  const current = new Date(
    today + "T00:00:00"
  );

  if (isNaN(deadline.getTime())) {
    return 999;
  }

  return Math.round(
    (deadline - current) / 86400000
  );
}

// 今日から指定日数後の日付
function addDays(days) {
  const date = new Date(
    today + "T00:00:00"
  );

  date.setDate(date.getDate() + days);

  return formatDate(date);
}

// 日付を見やすく表示
function displayDate(dateString) {
  if (!dateString) return "未設定";

  const date = new Date(
    dateString + "T00:00:00"
  );

  if (isNaN(date.getTime())) {
    return dateString;
  }

  return date.toLocaleDateString("ja-JP", {
    month: "long",
    day: "numeric",
    weekday: "short"
  });
}

// 休日(土日)かどうか
function isWeekend(dateString) {
  const day = new Date(
    dateString + "T00:00:00"
  ).getDay();

  return day === 0 || day === 6;
}

// その日に使える勉強時間(分)
function dailyLimitFor(dateString) {
  return isWeekend(dateString)
    ? profile.weekendMinutes
    : profile.weekdayMinutes;
}



// 4. 得意・苦手の取得

const LEVEL_LABELS = {
  very_bad: "とても苦手",
  bad: "苦手",
  normal: "ふつう",
  good: "得意",
  very_good: "とても得意"
};

const DIFFICULTY_LABELS = {
  easy: "やさしい",
  normal: "ふつう",
  hard: "むずかしい"
};

function getSkill(category) {
  const item = plannerSkills.find(
    skill => skill.name === category
  );

  const level = LEVEL_LABELS[item?.level]
    ? item.level
    : "normal";

  return {
    level: level,
    label: LEVEL_LABELS[level],
    reasons: Array.isArray(item?.reasons)
      ? item.reasons
      : [],
    note: typeof item?.note === "string"
      ? item.note
      : ""
  };
}

function isWeak(skill) {
  return skill.level === "bad" ||
         skill.level === "very_bad";
}


// 5. 未完了の課題を取得

const unfinishedTasks = (
  Array.isArray(tasksData) ? tasksData : []
)
.filter(task =>
  task.status !== "完了"
)
.map((task, index) => ({
  id: String(task.id ?? `task_${index}`),

  title:
    task.title || task.name || "名称未設定",

  category:
    task.category || "その他",

  deadline:
    task.deadline || task.dueDate || "",

  estimatedTime:
    Number(task.estimatedTime) > 0
      ? Number(task.estimatedTime)
      : 60,

  status:
    task.status || "まだ",

  difficulty:
    DIFFICULTY_LABELS[task.difficulty] ||
    "ふつう"
}));

// 「途中」の課題は、残りの作業量を半分と見なす
function remainingMinutes(task) {
  if (task.status !== "途中") {
    return task.estimatedTime;
  }

  return Math.max(
    15,
    Math.ceil(task.estimatedTime * 0.5 / 15) * 15
  );
}


// 6. 未完了の課題を表示

function showUnfinishedTasks() {
  unfinishedList.replaceChildren();

  if (unfinishedTasks.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-message";

    empty.textContent =
      "未完了の課題はありません。ホーム画面から課題を登録してください。";

    unfinishedList.appendChild(empty);

    document.getElementById(
      "startBtn"
    ).disabled = true;

    return;
  }

  unfinishedTasks.forEach(task => {
    const card = document.createElement("div");
    card.className = "task-card";

    const title = document.createElement("div");
    title.className = "task-title";
    title.textContent = task.title;

    const detail = document.createElement("div");
    detail.className = "task-detail";

    detail.textContent =
      `締切：${displayDate(task.deadline)} ／ ` +
      `分類：${task.category} ／ ` +
      `状態：${task.status}`;

    card.append(title, detail);
    unfinishedList.appendChild(card);
  });
}


// 7. 簡易計算(AIにつながらないときの予備)

const SKILL_SCORE = {
  very_bad: 35,
  bad: 25,
  normal: 10,
  good: 0,
  very_good: 0
};

const SKILL_TIME_RATE = {
  very_bad: 1.4,
  bad: 1.3,
  normal: 1,
  good: 0.9,
  very_good: 0.8
};

function calculatePriority(task) {
  let score = 0;

  const days = daysUntil(task.deadline);
  const skill = getSkill(task.category);

  // 締切が近いほど高くする
  if (days <= 1) {
    score += 100;
  } else if (days <= 3) {
    score += 80;
  } else if (days <= 7) {
    score += 50;
  } else if (days <= 14) {
    score += 20;
  }

  // 苦手な課題を優先
  score += SKILL_SCORE[skill.level];

  // 難しい課題も優先
  if (task.difficulty === "むずかしい") {
    score += 10;
  }

  // 作業時間も考慮
  const minutes = remainingMinutes(task);

  if (minutes >= 120) {
    score += 15;
  } else if (minutes >= 60) {
    score += 5;
  }

  return score;
}

// 各日に割り当てた学習時間
const dailyLoad = {};

function suggestStudyDate(task, minutes) {
  const remainingDays =
    daysUntil(task.deadline);

  // 締切前日までに取り組む
  // 今日締切・締切超過なら今日
  const maxOffset =
    remainingDays === 999
      ? 7
      : Math.max(0, remainingDays - 1);

  // 直近14日間から探す
  const searchLimit = Math.min(
    maxOffset, 13
  );

  let bestDate = today;
  let lowestLoad = Infinity;

  for (
    let i = 0;
    i <= searchLimit;
    i++
  ) {
    const candidate = addDays(i);
    const load = dailyLoad[candidate] || 0;

    // その日の上限以内に収まる日
    if (
      load + minutes <=
      dailyLimitFor(candidate)
    ) {
      return candidate;
    }

    // 収まらない場合に備え、
    // 最も負担が少ない日を記憶
    if (load < lowestLoad) {
      lowestLoad = load;
      bestDate = candidate;
    }
  }

  return bestDate;
}

function buildLocalSuggestions() {
  // 再分析時に負担計算をリセット
  Object.keys(dailyLoad).forEach(key => {
    delete dailyLoad[key];
  });

  // 優先順位順に並び替え
  const sortedTasks = [
    ...unfinishedTasks
  ].sort((a, b) => {
    const scoreDiff =
      calculatePriority(b) -
      calculatePriority(a);

    if (scoreDiff !== 0) return scoreDiff;

    return daysUntil(a.deadline) -
           daysUntil(b.deadline);
  });

  return sortedTasks.map(task => {
    const skill = getSkill(task.category);

    // 得意・苦手による時間の補正(15分単位)
    const minutes = Math.max(
      15,
      Math.ceil(
        remainingMinutes(task) *
        SKILL_TIME_RATE[skill.level] / 15
      ) * 15
    );

    // 学習日を決める
    const studyDate = suggestStudyDate(
      task, minutes
    );

    dailyLoad[studyDate] =
      (dailyLoad[studyDate] || 0) + minutes;

    // 提案理由を作成
    const reasons = [];
    const days = daysUntil(task.deadline);

    if (days <= 3) {
      reasons.push("締切が近い");
    }

    if (isWeak(skill)) {
      reasons.push("苦手な分野");
    }

    if (minutes >= 120) {
      reasons.push("作業時間が長い");
    }

    if (reasons.length === 0) {
      reasons.push(
        "ほかの課題との優先順位を考慮"
      );
    }

    return {
      ...task,
      sessions: [
        { date: studyDate, minutes: minutes }
      ],
      reason: reasons.join("・"),
      selected: true
    };
  });
}


// 8. AI(gpt-6-luna)に学習計画を作ってもらう

let suggestions = [];

async function requestAiPlan() {
  const res = await fetch("/api/plan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      today: today,

      profile: profile,

      tasks: unfinishedTasks.map(task => {
        const skill = getSkill(task.category);

        return {
          id: task.id,
          title: task.title,
          category: task.category,
          deadline: task.deadline,
          daysLeft: daysUntil(task.deadline),
          estimatedTime: task.estimatedTime,
          status: task.status,
          difficulty: task.difficulty,
          skillLevel: skill.label,
          skillReasons: skill.reasons,
          skillNote: skill.note
        };
      })
    })
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(
      data.error || "AIの提案に失敗しました。"
    );
  }

  const taskById = new Map(
    unfinishedTasks.map(task => [task.id, task])
  );

  const used = new Set();
  const result = [];

  // AIの返答を確認してから採用する
  (data.plans || []).forEach(item => {
    const task = taskById.get(String(item.id));

    if (!task || used.has(task.id)) return;
    used.add(task.id);

    const sessions = (
      Array.isArray(item.sessions)
        ? item.sessions
        : []
    )
    .map(session => {
      let date =
        /^\d{4}-\d{2}-\d{2}$/.test(session.date)
          ? session.date
          : today;

      // 過去の日付は今日にする
      if (date < today) date = today;

      const minutes =
        Math.max(
          15,
          Math.round(
            Number(session.minutes) / 15
          ) * 15
        ) || 15;

      return { date: date, minutes: minutes };
    })
    .sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    if (sessions.length === 0) {
      sessions.push({
        date: today,
        minutes: remainingMinutes(task)
      });
    }

    result.push({
      ...task,
      sessions: sessions,
      reason:
        String(item.reason || "").slice(0, 80) ||
        "AIが優先度を判断",
      selected: true
    });
  });

  // AIの返答に含まれなかった課題は最後に追加
  unfinishedTasks.forEach(task => {
    if (used.has(task.id)) return;

    result.push({
      ...task,
      sessions: [
        {
          date: today,
          minutes: remainingMinutes(task)
        }
      ],
      reason: "ほかの課題との優先順位を考慮",
      selected: true
    });
  });

  return {
    suggestions: result,
    summary: String(data.summary || "")
  };
}

function showResults(reasonText) {
  showTodayPlan();
  showAllPlan();
  showRegisterList();

  document.getElementById(
    "analysisReason"
  ).textContent = reasonText;

  beforeAnalysis.hidden = true;
  afterAnalysis.hidden = false;
}

async function analyzeTasks() {
  const startBtn = document.getElementById("startBtn");

  startBtn.disabled = true;
  startBtn.textContent = "AIが分析中…";
  message.textContent = "";

  try {
    const result = await requestAiPlan();
    suggestions = result.suggestions;

    showResults(
      result.summary ||
      "締切までの日数、得意・苦手、作業時間をもとに、" +
      "AIが取り組む順番と学習予定日を提案しました。"
    );
  } catch (error) {
    console.error(error);

    suggestions = buildLocalSuggestions();

    showResults(
      "AIにつながらなかったため、締切・得意・苦手・作業時間から" +
      "簡易的に計算した提案を表示しています。"
    );
  } finally {
    startBtn.disabled = false;
    startBtn.textContent = "✧ 分析スタート";
  }
}


// 9. 学習計画のカード作成

function totalMinutes(plan) {
  return plan.sessions.reduce(
    (sum, session) => sum + session.minutes,
    0
  );
}

// mode: "today" = 今日の分だけ / "all" = すべての日程
function createPlanCard(plan, rank, mode) {
  const card = document.createElement("div");

  card.className =
    `plan-card rank-${Math.min(rank, 3)}`;

  const number = document.createElement("div");
  number.className = "rank-number";
  number.textContent = rank;

  const info = document.createElement("div");
  info.className = "plan-info";

  const title = document.createElement("div");
  title.className = "task-title";
  title.textContent = plan.title;

  info.appendChild(title);

  // 日程の表示行
  const lines = [];
  const count = plan.sessions.length;

  if (mode === "today") {
    const index = plan.sessions.findIndex(
      session => session.date === today
    );

    const session = plan.sessions[index];

    lines.push(
      `今日：${session.minutes}分` +
      (count > 1
        ? `(全${count}回のうち${index + 1}回目)`
        : "")
    );
  } else if (count === 1) {
    lines.push(
      `学習予定：${displayDate(plan.sessions[0].date)} ／ ` +
      `${plan.sessions[0].minutes}分`
    );
  } else {
    lines.push(
      `学習予定(${count}回・合計${totalMinutes(plan)}分)`
    );

    plan.sessions.forEach(session => {
      lines.push(
        `・${displayDate(session.date)} ${session.minutes}分`
      );
    });
  }

  lines.forEach(text => {
    const detail = document.createElement("div");
    detail.className = "task-detail";
    detail.textContent = text;
    info.appendChild(detail);
  });

  const reason = document.createElement("p");
  reason.className = "plan-reason";
  reason.textContent =
    `✧ ${plan.reason}`;

  info.appendChild(reason);
  card.append(number, info);

  return card;
}



// 10. 今日やること

function showTodayPlan() {
  todayList.replaceChildren();

  const todayPlans = suggestions.filter(
    plan => plan.sessions.some(
      session => session.date === today
    )
  );

  if (todayPlans.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-message";
    empty.textContent =
      "今日に割り当てられた学習予定はありません。";

    todayList.appendChild(empty);
    return;
  }

  todayPlans.forEach(plan => {
    const rank =
      suggestions.indexOf(plan) + 1;

    todayList.appendChild(
      createPlanCard(plan, rank, "today")
    );
  });
}


// 11. 全体の計画

function showAllPlan() {
  allPlanList.replaceChildren();

  suggestions.forEach((plan, index) => {
    allPlanList.appendChild(
      createPlanCard(plan, index + 1, "all")
    );
  });
}


// 12. カレンダー登録の選択

function showRegisterList() {
  registerList.replaceChildren();

  suggestions.forEach(plan => {
    const card = document.createElement("div");
    card.className = "register-card";

    const label = document.createElement("label");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = plan.selected;

    // チェック状態を記録
    checkbox.addEventListener("change", () => {
      plan.selected = checkbox.checked;
    });

    const info = document.createElement("div");
    info.className = "register-info";

    const title = document.createElement("div");
    title.className = "task-title";
    title.textContent = plan.title;

    const date = document.createElement("div");
    date.className = "register-date";

    date.textContent =
      plan.sessions.length === 1
        ? `${displayDate(plan.sessions[0].date)}・` +
          `${plan.sessions[0].minutes}分`
        : `${plan.sessions.length}回：` +
          plan.sessions
            .map(session =>
              `${displayDate(session.date)} ${session.minutes}分`
            )
            .join("、");

    info.append(title, date);
    label.append(checkbox, info);
    card.appendChild(label);

    registerList.appendChild(card);
  });
}


// 13. カレンダーに登録する

function savePlans() {
  const selectedPlans = suggestions.filter(
    plan => plan.selected
  );

  // 登録対象がないとき
  if (selectedPlans.length === 0) {
    message.textContent =
      "登録したい予定を1つ以上選んでください。";
    return;
  }

  // ホームのカレンダーが読む予定を取得
  let saved = [];

  try {
    const parsed = JSON.parse(
      localStorage.getItem("calendarEvents") || "[]"
    );

    if (Array.isArray(parsed)) {
      saved = parsed;
    }
  } catch (e) {}

  // 今回の課題について以前AI登録した予定だけを
  // 取り除く(ほかの予定は残す)
  // 予定のIDは「ai_課題ID」または「ai_課題ID_回数」
  const analyzedPrefixes = suggestions.map(
    plan => `ai_${plan.id}`
  );

  const remainingEvents = saved.filter(event => {
    const id = String(event.id);

    return !analyzedPrefixes.some(prefix =>
      id === prefix ||
      id.startsWith(prefix + "_")
    );
  });

  // チェックした課題の学習予定を、1回ずつ登録
  const newSchedules = [];

  selectedPlans.forEach(plan => {
    const count = plan.sessions.length;

    plan.sessions.forEach((session, index) => {
      newSchedules.push({
        id: `ai_${plan.id}_${index + 1}`,

        title: count > 1
          ? `${plan.title}(${index + 1}/${count})`
          : plan.title,

        start: session.date,
        allDay: true
      });
    });
  });

  localStorage.setItem(
    "calendarEvents",
    JSON.stringify([
      ...remainingEvents,
      ...newSchedules
    ])
  );

  message.textContent =
    `${newSchedules.length}件の学習予定を登録しました！`;

  // 保存後、ホーム画面へ移動
  window.location.href = "index.html";
}


// 14. タブ切り替え

document.querySelectorAll(".tab").forEach(
  button => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach(
        tab => tab.classList.remove("active")
      );

      button.classList.add("active");

      const selectedTab = button.dataset.tab;

      document.getElementById(
        "todayContent"
      ).hidden = selectedTab !== "today";

      document.getElementById(
        "allContent"
      ).hidden = selectedTab !== "all";
    });
  }
);


// 15. ボタンのイベント

// 分析スタート
document.getElementById(
  "startBtn"
).addEventListener("click", analyzeTasks);

// 登録ボタン
document.getElementById(
  "saveBtn"
).addEventListener("click", savePlans);

// 課題一覧に戻る
document.getElementById(
  "backBtn"
).addEventListener("click", () => {
  afterAnalysis.hidden = true;
  beforeAnalysis.hidden = false;
  message.textContent = "";
});


// 16. 最初に表示

showUnfinishedTasks();
