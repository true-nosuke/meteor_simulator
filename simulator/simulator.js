// 流星シミュレーター(仕様書 F1〜F4)
import { createModel, METEOR_COLORS } from "../core/magnitude.js";
import { loadCalibration } from "../core/store.js";

// 背景の星: [等級, 個数]。暗い等級ほど多くする
const STAR_COUNTS = [
  [0, 1],
  [1, 2],
  [2, 4],
  [3, 8],
  [4, 16],
];

// 速度区分(仮)。経路の長さ50%のときの継続時間
const SPEED_CLASSES = [
  { name: "遅い", duration: 1.5 },
  { name: "普通", duration: 0.7 },
  { name: "速い", duration: 0.3 },
];
const SPEED_LENGTH = 50;

const DIRECTIONS = {
  downRight: 0.55,
  downLeft: Math.PI - 0.55,
  down: Math.PI / 2,
};

const TAIL_FRACTION = 0.3; // 尾の長さ(経路に対する割合の上限)
const HIGHLIGHT_MS = 2000;
const MARGIN = 20;
const TAU = Math.PI * 2;

const LADDER = [-2, -1, 0, 1, 2, 3, 4, 5, 6];

export function initSimulator(root) {
  const $ = (s) => root.querySelector(s);
  const canvas = $("#sky");
  const ctx = canvas.getContext("2d");
  const el = {
    mag: $("#simMag"),
    magOut: $("#simMagOut"),
    magRange: $("#simMagRange"),
    dur: $("#simDur"),
    durOut: $("#simDurOut"),
    len: $("#simLen"),
    lenOut: $("#simLenOut"),
    dir: $("#simDir"),
    color: $("#simColor"),
    labels: $("#simLabels"),
    play: $("#simPlay"),
    sheet: $("#simSheet"),
    sheetToggle: $("#simSheetToggle"),
    settings: $("#simSettings"),
    info: $("#simInfo"),
    speedBtns: root.querySelectorAll("[data-speed]"),
    modeBtns: root.querySelectorAll("[data-mode]"),
  };

  for (const [key, c] of Object.entries(METEOR_COLORS)) {
    const o = document.createElement("option");
    o.value = key;
    o.textContent = c.label;
    el.color.appendChild(o);
  }

  let model = createModel(loadCalibration());
  let W = 0;
  let H = 0;
  let stars = [];
  let meteor = null;
  let highlight = null;
  let mode = "play";
  let active = false;
  let raf = 0;
  let infoTimer = 0;

  // ---- 描画の基本 ----

  function rgbAt(rgb, v, alpha = 1) {
    return `rgba(${Math.round(rgb[0] * v)},${Math.round(rgb[1] * v)},${Math.round(rgb[2] * v)},${alpha})`;
  }

  function drawPoint(x, y, app, rgb = METEOR_COLORS.white.rgb) {
    ctx.fillStyle = rgbAt(rgb, app.v);
    ctx.beginPath();
    ctx.arc(x, y, app.radius, 0, TAU);
    ctx.fill();
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const r = canvas.getBoundingClientRect();
    W = r.width;
    H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    makeStars();
    draw(performance.now());
  }

  function makeStars() {
    stars = [];
    const top = 56; // 上部のバーの下から
    for (const [m, n] of STAR_COUNTS) {
      for (let i = 0; i < n; i++) {
        stars.push({
          m,
          x: MARGIN + Math.random() * Math.max(1, W - 2 * MARGIN),
          y: top + Math.random() * Math.max(1, H - top - MARGIN),
        });
      }
    }
  }

  // ---- 画面全体 ----

  function draw(now) {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    if (mode === "ladder") {
      drawLadder();
      return;
    }
    drawStars(now);
    if (meteor) drawMeteor(now);
  }

  function drawStars(now) {
    const showLabels = el.labels.checked;
    const hl = highlight && now < highlight.until ? highlight.m : null;
    ctx.font = "11px system-ui, sans-serif";
    for (const s of stars) {
      const app = model.appearance(s.m);
      drawPoint(s.x, s.y, app);
      if (showLabels) {
        ctx.fillStyle = "#777";
        ctx.fillText(String(s.m), s.x + app.radius + 4, s.y + 4);
      }
      if (hl !== null && s.m === hl) {
        ctx.strokeStyle = "#3fa9f5";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(s.x, s.y, app.radius + 7, 0, TAU);
        ctx.stroke();
      }
    }
  }

  function drawMeteor(now) {
    const t = (now - meteor.t0) / 1000 / meteor.duration;
    if (t >= 1) {
      endMeteor(now);
      return;
    }
    const hx = meteor.sx + meteor.dx * t;
    const hy = meteor.sy + meteor.dy * t;
    const back = Math.min(t, TAIL_FRACTION);
    const tx = hx - meteor.dx * back;
    const ty = hy - meteor.dy * back;
    const app = model.appearance(meteor.m);
    const rgb = meteor.rgb;

    // 尾: 頭から離れるほど暗くする
    const g = ctx.createLinearGradient(hx, hy, tx, ty);
    g.addColorStop(0, rgbAt(rgb, app.v, 1));
    g.addColorStop(1, rgbAt(rgb, app.v, 0));
    ctx.strokeStyle = g;
    ctx.lineWidth = Math.max(1.2, app.radius * 1.2);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    // 頭: 同じ等級の星と同じ大きさ・明るさ
    drawPoint(hx, hy, app, rgb);
  }

  function drawLadder() {
    const portrait = H > W;
    const rows = portrait ? [LADDER.slice(0, 5), LADDER.slice(5)] : [LADDER];
    const top = 72;
    const usableH = H - top - (el.sheet.offsetHeight || 0);
    ctx.textAlign = "center";
    ctx.font = "13px system-ui, sans-serif";

    if (!model.calibrated) {
      ctx.fillStyle = "#b0392e";
      ctx.fillText("未校正(γ = 2.2 で表示中)", W / 2, top);
    }

    rows.forEach((row, ri) => {
      const y = top + (usableH * (ri + 1)) / (rows.length + 1);
      row.forEach((m, i) => {
        const x = (W * (i + 1)) / (row.length + 1);
        const app = model.appearance(m);
        drawPoint(x, y, app);
        ctx.fillStyle = "#888";
        ctx.fillText(`${m}等`, x, y + 30);
        if (!app.inRange) {
          ctx.fillStyle = "#b0392e";
          ctx.fillText("範囲外", x, y + 48);
        }
      });
    });
    ctx.textAlign = "start";
  }

  // ---- アニメーション ----

  function frame(now) {
    raf = 0;
    if (!active) return;
    draw(now);
    if (meteor || (highlight && now < highlight.until)) {
      raf = requestAnimationFrame(frame);
    } else if (highlight) {
      highlight = null;
      draw(now);
    }
  }

  function kick() {
    if (!raf) raf = requestAnimationFrame(frame);
  }

  // ---- 再生 ----

  function play() {
    if (mode !== "play" || !active) return;
    setSheetCollapsed(true);

    const m = Number(el.mag.value);
    const duration = Number(el.dur.value);
    const lenPct = Number(el.len.value);
    const color = METEOR_COLORS[el.color.value] || METEOR_COLORS.white;

    const top = 56;
    const boxW = Math.max(10, W - 2 * MARGIN);
    const boxH = Math.max(10, H - top - MARGIN);
    // 経路の長さは画面の短い辺に対する割合。どの向きでも画面に収まり、速さが向きで変わらない
    const len = (lenPct / 100) * Math.min(boxW, boxH);

    const dirKey = el.dir.value;
    const angle = dirKey in DIRECTIONS ? DIRECTIONS[dirKey] : Math.random() * TAU;
    const dx = Math.cos(angle) * len;
    const dy = Math.sin(angle) * len;

    const minX = MARGIN + Math.max(0, -dx);
    const maxX = W - MARGIN - Math.max(0, dx);
    const minY = top + Math.max(0, -dy);
    const maxY = H - MARGIN - Math.max(0, dy);
    const sx = minX + Math.random() * Math.max(0, maxX - minX);
    const sy = minY + Math.random() * Math.max(0, maxY - minY);

    meteor = { sx, sy, dx, dy, duration, m, rgb: color.rgb, lenPct, t0: performance.now() };
    highlight = null;
    hideInfo();
    kick();
  }

  function endMeteor(now) {
    const m = meteor.m;
    const sameStar = STAR_COUNTS.some(([sm]) => sm === m);
    highlight = { m: sameStar ? m : null, until: now + HIGHLIGHT_MS };

    let text = `${m.toFixed(1)}等 / ${speedLabel(meteor.duration, meteor.lenPct)}`;
    if (!sameStar) text += "(背景に同じ等級の星なし)";
    showInfo(text);
    meteor = null;
  }

  function speedLabel(duration, lenPct) {
    if (lenPct === SPEED_LENGTH) {
      const c = SPEED_CLASSES.find((s) => Math.abs(s.duration - duration) < 1e-6);
      if (c) return c.name;
    }
    return `${duration.toFixed(1)}秒`;
  }

  function showInfo(text) {
    el.info.textContent = text;
    el.info.hidden = false;
    clearTimeout(infoTimer);
    infoTimer = setTimeout(hideInfo, HIGHLIGHT_MS);
  }
  function hideInfo() {
    clearTimeout(infoTimer);
    el.info.hidden = true;
  }

  // ---- 設定パネル ----

  function setSheetCollapsed(collapsed) {
    el.sheet.classList.toggle("collapsed", collapsed);
    el.sheetToggle.textContent = collapsed ? "設定 ▲" : "設定 ▼";
    el.sheetToggle.setAttribute("aria-expanded", String(!collapsed));
  }

  function updateOutputs() {
    const m = Number(el.mag.value);
    el.magOut.textContent = `${m.toFixed(1)} 等`;
    el.durOut.textContent = `${Number(el.dur.value).toFixed(1)} 秒`;
    el.lenOut.textContent = `${el.len.value} %`;
    const app = model.appearance(m);
    el.magRange.textContent = app.inRange
      ? ""
      : app.outOfRange === "bright"
        ? "範囲外(この画面では明るさが足りません)"
        : "範囲外(この画面では暗く表示できません)";
    const i = SPEED_CLASSES.findIndex(
      (s) => Number(el.len.value) === SPEED_LENGTH && Math.abs(s.duration - Number(el.dur.value)) < 1e-6
    );
    el.speedBtns.forEach((b) => b.classList.toggle("on", Number(b.dataset.speed) === i));
  }

  function setMode(next) {
    mode = next;
    el.modeBtns.forEach((b) => b.classList.toggle("on", b.dataset.mode === next));
    el.play.hidden = next !== "play";
    el.settings.hidden = next !== "play";
    el.sheetToggle.hidden = next !== "play";
    meteor = null;
    highlight = null;
    hideInfo();
    draw(performance.now());
  }

  el.mag.addEventListener("input", updateOutputs);
  el.dur.addEventListener("input", updateOutputs);
  el.len.addEventListener("input", updateOutputs);
  el.labels.addEventListener("change", () => draw(performance.now()));
  el.speedBtns.forEach((b) =>
    b.addEventListener("click", () => {
      const c = SPEED_CLASSES[Number(b.dataset.speed)];
      el.dur.value = String(c.duration);
      el.len.value = String(SPEED_LENGTH);
      updateOutputs();
    })
  );
  el.modeBtns.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
  el.sheetToggle.addEventListener("click", () =>
    setSheetCollapsed(!el.sheet.classList.contains("collapsed"))
  );
  el.play.addEventListener("click", play);
  canvas.addEventListener("click", play); // 夜空をタップしても同じ設定で流れる

  window.addEventListener("resize", () => {
    if (active) resize();
  });

  updateOutputs();

  return {
    activate() {
      active = true;
      resize();
    },
    deactivate() {
      active = false;
      meteor = null;
      highlight = null;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    },
    reloadCalibration() {
      model = createModel(loadCalibration());
      updateOutputs();
      if (active) draw(performance.now());
    },
  };
}
