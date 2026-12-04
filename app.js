"use strict";

const bank = window.QUESTION_BANK || [];
const main = document.querySelector("#main");
const dialog = document.querySelector("#dialog");
const dialogTitle = document.querySelector("#dialog-title");
const dialogBody = document.querySelector("#dialog-body");
const storageKey = "architect-practice-113-114-v1";
let progress = {};
let storageAvailable = true;
let year = 114;
let paper = null;
let current = 0;
let view = "quiz";
let multi = false;

try {
  progress = JSON.parse(localStorage.getItem(storageKey) || "{}") || {};
  localStorage.setItem(storageKey, JSON.stringify(progress));
} catch {
  storageAvailable = false;
}

function save() {
  if (!storageAvailable) return;
  try { localStorage.setItem(storageKey, JSON.stringify(progress)); }
  catch { storageAvailable = false; }
}

function element(tag, cls, text, attributes = {}) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

function group(tag, cls, ...children) {
  const node = element(tag, cls);
  node.append(...children);
  return node;
}

function button(text, cls, onClick, attributes) {
  const node = element("button", cls, text, {type:"button", ...attributes});
  node.addEventListener("click", onClick);
  return node;
}

function link(text, href, cls = "", external = false) {
  return element("a", cls, text, external ? {href, target:"_blank", rel:"noopener"} : {href});
}

function state(subject = paper) {
  return progress[subject.id] ||= { answers:{}, position:0, submitted:false, notes:"", checks:{}, done:false };
}

function quizScore(subject) {
  const answers = state(subject).answers;
  let correct = 0, incorrect = 0, blank = 0;
  for (const q of subject.questions) {
    const answer = answers[q.num];
    if (isCorrect(q, answer)) correct++;
    else if (answer) incorrect++;
    else blank++;
  }
  return {correct, incorrect, blank, points: correct * subject.points};
}

function isCorrect(question, answer) {
  return question.always || Boolean(answer && question.accepted.includes(answer));
}

function numberText(value) {
  return new Intl.NumberFormat("zh-TW",{maximumFractionDigits:2}).format(value);
}

function scoreText(subject) {
  return numberText(quizScore(subject).points) + " / " + numberText(subject.questions.length * subject.points) + " 分";
}

function home() {
  const hero = group("section","hero",group("div","wrap",
    element("p","eyebrow","專門職業及技術人員高等考試"),
    element("h1","","建築師考古題評量"),
    element("p","","民國 113、114 年全六科。依原卷作答，交卷核對官方答案，並練習申論與設計圖說。")
  ));
  const tabs = group("div","year-tabs");
  tabs.setAttribute("role","group");
  tabs.setAttribute("aria-label","選擇年度");
  for (const y of [114,113]) {
    const tab = button(y + " 年","",() => {
      year = y;
      home();
      main.querySelector(".year-tabs [aria-pressed=true]").focus();
    }, {"aria-pressed":String(year === y)});
    tabs.append(tab);
  }
  const cards = group("div","cards");
  for (const subject of bank.filter(s => s.year === year)) {
    const saved = state(subject);
    const total = subject.questions.length;
    const answered = Object.keys(saved.answers).length;
    const category = total ? (subject.writing ? "測驗＋申論" : "測驗題") : "設計練習";
    const summary = total ? total + " 題測驗 · " + subject.minutes / 60 + " 小時" : subject.topic;
    const label = saved.submitted ? "查看結果" : saved.done ? "查看練習" :
      answered || saved.notes ? "繼續練習" : "開始練習";
    const status = saved.submitted ? scoreText(subject) : saved.done ? "已完成" : answered ? "已答 " + answered + " 題" : "";
    cards.append(group("article","card",
      element("span",total ? "tag" : "tag writing",category),
      element("h3","",subject.name), element("p","meta",summary),
      group("div","card-foot",link(label,"#" + subject.id,"primary"),element("span","meta",status))
    ));
  }
  main.replaceChildren(hero,group("section","wrap dashboard",
    group("div","section-head",element("h2","","選擇年度與科目"),tabs),cards));
}

function openDialog(title, ...contents) {
  dialogTitle.textContent = title;
  dialogBody.replaceChildren(...contents);
  dialog.showModal();
}

function confirmAction(title, message, label, action) {
  const cancel = button("取消","secondary",() => dialog.close());
  const confirm = button(label,"primary",() => { dialog.close(); action(); });
  openDialog(title,element("p","",message),group("div","actions",cancel,confirm));
}

function nextQuestion(index, focus = true) {
  current = Math.min(Math.max(0,index),paper.questions.length-1);
  state().position = current;
  save();
  renderExam();
  if (focus) {
    document.querySelector("#question-title").focus({preventScroll:true});
    if (window.innerWidth < 711) document.querySelector("#question-title").scrollIntoView({block:"start"});
  }
}

function choose(letter) {
  const number = paper.questions[current].num;
  const answers = state().answers;
  const old = answers[number] || "";
  const selection = multi
    ? (old.includes(letter) ? old.replace(letter,"") : [...old,letter].sort().join(""))
    : letter;
  if (selection) answers[number] = selection;
  else delete answers[number];
  save();
  renderExam();
  if (document.querySelector(".option[data-letter='" + letter + "']")) {
    document.querySelector(".option[data-letter='" + letter + "']").focus({preventScroll:true});
  }
}

function questionPanel() {
  const q = paper.questions[current];
  const saved = state();
  const answer = saved.answers[q.num];
  const image = element("img","question-image",undefined,{src:q.image,alt:"原卷第 " + q.num + " 題與選項"});
  const enlarged = () => openDialog("第 " + q.num + " 題",
    element("img","dialog-img",undefined,{src:q.image,alt:image.alt}));
  const imageButton = button("","image-open",enlarged,{"aria-label":"放大第 " + q.num + " 題"});
  imageButton.append(image);
  const title = element("h2","","第 " + q.num + " 題",{id:"question-title",tabindex:"-1"});
  const panel = group("section","panel",group("div","panel-head",title,
    link("原卷第 " + q.page + " 頁",paper.paper + "#page=" + q.page,"quiet",true)), imageButton);
  if (saved.submitted) {
    const okay = isCorrect(q,answer);
    const key = q.always ? "一律給分" : q.accepted.join("、");
    panel.append(group("div","feedback " + (okay ? "good" : "bad"),
      element("strong","",okay ? "得分" : answer ? "答錯" : "未作答"),
      element("p","","你的答案 " + (answer || "未作答") + "　｜　官方答案 " + key + (q.amended ? "（更正）" : ""))));
  } else {
    const choices = group("div","options");
    choices.setAttribute("role","group");
    choices.setAttribute("aria-label","本題作答選項");
    for (const letter of "ABCD") {
      choices.append(button(letter,"option",() => choose(letter),{
        "aria-pressed":String(Boolean(answer?.includes(letter))),"data-letter":letter
      }));
    }
    const toggle = element("input","",undefined,{type:"checkbox"});
    toggle.checked = multi;
    toggle.addEventListener("change",() => { multi = toggle.checked; });
    panel.append(choices,group("div","sheet-title",
      group("label","meta",toggle,document.createTextNode(" 允許複填（依官方更正規則計分）")),
      button("清除本題","quiet",() => { delete saved.answers[q.num]; save(); renderExam(); document.querySelector("#question-title").focus({preventScroll:true}); })));
  }
  const previous = button("上一題","secondary",() => nextQuestion(current-1));
  previous.disabled = current === 0;
  const next = button("下一題","primary",() => nextQuestion(current+1));
  next.disabled = current === paper.questions.length-1;
  panel.append(group("div","actions",previous,next));
  return panel;
}

function answerSheet() {
  const saved = state();
  const answered = Object.keys(saved.answers).length;
  const total = paper.questions.length;
  const panel = group("aside","panel side",
    group("div","panel-head",element("h2","","答題卡"),element("span","meta",answered + " / " + total + " 已答")),
    element("progress","",undefined,{max:total,value:answered,"aria-label":"作答進度"}));
  const grid = group("div","numbers");
  for (const [i, q] of paper.questions.entries()) {
    const answer = saved.answers[q.num];
    const good = saved.submitted && isCorrect(q,answer);
    const st = saved.submitted ? (good ? "correct" : (answer ? "incorrect" : "")) : (answer ? "answered" : "");
    const status = saved.submitted ? (good ? "得分" : answer ? "答錯" : "未作答") : answer ? "已作答" : "未作答";
    grid.append(button(String(q.num),"num " + st,() => nextQuestion(i),{
      "aria-label":"第 " + q.num + " 題，" + status,"aria-current":String(i === current),title:status
    }));
  }
  panel.append(grid);
  if (saved.submitted) {
    panel.append(button("重新作答","secondary",() => confirmAction("重新作答",
      "這會清除此科的選擇題作答與分數。","確認重做",() => {
        saved.answers = {}; saved.submitted = false; current = 0; saved.position = 0; save(); renderExam();
      })));
  } else {
    panel.append(button("交卷計分","primary",() => confirmAction("確認交卷",
      total === answered ? "交卷後即可檢視成績與答案。" : "還有 " + (total - answered) + " 題未作答。交卷後即可查看成績與答案。",
      "確認交卷",() => {
        saved.submitted = true;
        save();
        renderExam();
        document.querySelector("#results-title").focus();
      })));
  }
  return panel;
}

function resultPanel() {
  const {correct,incorrect,blank} = quizScore(paper);
  const firstMiss = paper.questions.findIndex(q => !isCorrect(q,state().answers[q.num]));
  const panel = group("section","result",
    element("h2","","測驗結果",{id:"results-title",tabindex:"-1"}),
    element("p","score",scoreText(paper)),
    element("p","muted","得分 " + correct + " 題 · 答錯 " + incorrect + " 題 · 未作答且未給分 " + blank + " 題"),
    element("p","meta","依考選部每題配分和更正計算。"));
  const actions = group("div","actions",link("官方答案公告",paper.key,"secondary",true));
  if (firstMiss !== -1) actions.append(button("查看第一題未得分的題目","quiet",() => nextQuestion(firstMiss)));
  panel.append(actions);
  return panel;
}

function paperImages() {
  const images = group("div","paper-pages");
  for (const [i, image] of paper.openPages.entries()) {
    const img = element("img","paper-image",undefined,{src:image,alt:"官方原卷第 " + (i+1) + " 頁",loading:"lazy"});
    const zoom = button("","image-open",() => openDialog(img.alt,
      element("img","dialog-img",undefined,{src:image,alt:img.alt})),{"aria-label":"放大" + img.alt});
    zoom.append(img);
    images.append(zoom);
  }
  return images;
}

function writingPanel() {
  const saved = state();
  const isDesign = !paper.questions.length;
  const paperPanel = group("section","panel",
    group("div","panel-head",element("h2","",isDesign ? paper.topic : "官方申論題"),
      link("開啟原卷 PDF",paper.paper,"secondary",true)),
    element("p","meta",isDesign ? "可在紙上繪圖，並在右側記錄設計構想與自評。" : "原卷部分頁面也包含測驗題。請以「甲、申論題部分」為練習範圍。"),paperImages());
  const notes = element("textarea","",undefined,{id:"notes",placeholder:isDesign ? "記下基地分析、設計構想與圖面補強項目" : "記下作答內容、推導過程與待複習觀念"});
  notes.value = saved.notes;
  notes.addEventListener("input",() => { saved.notes = notes.value; save(); });
  const criteria = isDesign ? [
    "核對基地條件、限制與題目要求", "說明分區、空間關係與動線",
    "完成圖面並核對比例、標註與數值", "逐項核對題目要求的圖說與說明"
  ] : ["逐小題回應題意","列出計算或判斷依據","核對單位、結果與說明"];
  const checks = group("div","checks");
  for (const [index, criterion] of criteria.entries()) {
    const control = element("input","",undefined,{type:"checkbox"});
    control.checked = Boolean(saved.checks[index]);
    control.addEventListener("change",() => { saved.checks[index] = control.checked; save(); });
    checks.append(group("label","",control,document.createTextNode(criterion)));
  }
  const side = group("section","panel writing-notes",
    element("label","","作答筆記",{for:"notes"}),notes,
    element("h2","","自我檢核"),checks,
    element("p","meta","申論與設計由你自行檢核，網站不自動評分。"),
    group("div","actions",button(saved.done ? "標為未完成" : "標為已完成",saved.done ? "secondary" : "primary",() => {
      saved.done = !saved.done; save(); renderExam();
      document.querySelector("#writing-status").focus({preventScroll:true});
    }),element("span","meta",saved.done ? "已完成" : "練習中",{id:"writing-status",tabindex:"-1"})));
  if (paper.article) {
    const reference = group("details","",element("summary","","查看民間題解"),
      link("建築訪談所｜公開考題解析",paper.article,"quiet",true));
    side.append(reference);
  }
  return group("div","exam-grid",paperPanel,side);
}

function renderExam() {
  const saved = state();
  const features = group("div","actions",link("開啟官方來源",paper.official,"quiet",true));
  if (paper.writing && paper.questions.length) {
    for (const [key,label] of [["quiz","測驗作答"],["writing","申論練習"]]) {
      features.append(button(label,view === key ? "primary" : "secondary",() => {
        view = key; renderExam(); main.querySelector(".quiz-top h1").focus({preventScroll:true});
      },{"aria-pressed":String(view === key)}));
    }
  }
  const section = group("section","wrap exam",link("返回科目總覽","#home","path"),
    group("div","quiz-top",
      group("div","",element("h1","",paper.year + " 年 · " + paper.name,{tabindex:"-1"}),
        element("p","meta","原考試時間 " + paper.minutes / 60 + " 小時")),
      features));
  if (view === "quiz") {
    if (saved.submitted) section.append(resultPanel());
    section.append(group("div","exam-grid",questionPanel(),answerSheet()));
  } else section.append(writingPanel());
  section.append(element("p","meta storage-note",storageAvailable ?
    "作答進度與筆記保存在這個瀏覽器。" : "瀏覽器未開放本機儲存，關閉頁面後將無法保留進度。"));
  main.replaceChildren(section);
}

function route() {
  if (location.hash === "#main") return;
  paper = bank.find(s => "#" + s.id === location.hash) || null;
  if (paper) {
    year = paper.year;
    current = Math.max(0,Math.min(state().position,paper.questions.length-1));
    view = paper.questions.length ? "quiz" : "writing";
    multi = false;
    renderExam();
  } else home();
  window.scrollTo(0,0);
}

window.addEventListener("hashchange",route);
if (bank.length) route();
else main.append(element("p","wrap exam","讀不到題庫。請確認網頁和題庫檔案放在同一個資料夾。"));
