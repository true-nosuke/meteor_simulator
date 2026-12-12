// 画面の明るさ校正(仕様書 F5)
import { BASE_RADIUS, solveCalibration } from "../core/magnitude.js";
import { loadCalibration, saveCalibration, clearCalibration } from "../core/store.js";

const SLIDER_MAX = 1000;
const DECADES = 3; // スライダーで扱う明るさの範囲(10^-3〜1)

function sliderToV(s) {
  return Math.pow(10, -DECADES + (DECADES * s) / SLIDER_MAX);
}
function vToSlider(v) {
  return Math.round(((Math.log10(v) + DECADES) / DECADES) * SLIDER_MAX);
}

export function initCalibration(root, { onChanged }) {
  const $ = (s) => root.querySelector(s);
  const canvas = $("#calDot");
  const ctx = canvas.getContext("2d");
  const el = {
    current: $("#calCurrent"),
    step: $("#calStep"),
    name: $("#calName"),
    mag: $("#calMag"),
    slider: $("#calSlider"),
    minus: $("#calMinus"),
    plus: $("#calPlus"),
    v: $("#calV"),
    msg: $("#calMsg"),
    decide: $("#calDecide"),
    restart: $("#calRestart"),
    reset: $("#calReset"),
  };

  let step = 1;
  let first = null;

  function drawDot() {
    const dpr = window.devicePixelRatio || 1;
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, r.width, r.height);
    const v = sliderToV(Number(el.slider.value));
    const g = Math.round(255 * v);
    ctx.fillStyle = `rgb(${g},${g},${g})`;
    ctx.beginPath();
    ctx.arc(r.width / 2, r.height / 2, BASE_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    el.v.textContent = `画面の値 v = ${v.toFixed(3)}`;
  }

  function showCurrent() {
    const c = loadCalibration();
    if (!c) {
      el.current.textContent = "現在: 未校正(γ = 2.2 を使用中)";
      return;
    }
    const d = new Date(c.date);
    const when = Number.isNaN(d.getTime()) ? "" : d.toLocaleString("ja-JP");
    const names = (c.stars || []).map((s) => `${s.name || "名前なし"} ${s.m}等`).join("、");
    el.current.textContent = `現在: 校正済み(${when})γ = ${c.gamma.toFixed(2)}、基準: ${names}`;
  }

  function setStep(n) {
    step = n;
    el.step.textContent = n === 1 ? "1つ目の星(明るい方)" : "2つ目の星(暗い方)";
    el.decide.textContent = n === 1 ? "この明るさで決定" : "決定して保存";
  }

  function restart() {
    first = null;
    setStep(1);
    el.name.value = "";
    el.mag.value = "0.0";
    el.slider.value = "700";
    el.msg.textContent = "";
    drawDot();
  }

  function decide() {
    const m = Number.parseFloat(el.mag.value);
    const v = sliderToV(Number(el.slider.value));
    const name = el.name.value.trim();
    if (!Number.isFinite(m)) {
      el.msg.textContent = "星の等級を数字で入力してください。";
      return;
    }
    if (v >= 0.999) {
      el.msg.textContent =
        "画面の最大の明るさでも星に届いていません。画面の明るさを上げるか、もっと暗い星を選んでください。";
      return;
    }

    if (step === 1) {
      first = { name, m, v };
      setStep(2);
      el.name.value = "";
      el.mag.value = (m + 2).toFixed(1);
      el.slider.value = String(Math.max(0, vToSlider(v) - 150));
      el.msg.textContent = "1つ目を記録しました。次は1等以上暗い星で合わせてください。";
      drawDot();
      return;
    }

    if (m - first.m < 1) {
      el.msg.textContent = "2つ目の星は、1つ目より1等以上暗い星を選んでください。";
      return;
    }
    let result;
    try {
      result = solveCalibration(first.m, first.v, m, v);
    } catch (e) {
      el.msg.textContent = e.message;
      return;
    }
    const ok = saveCalibration({
      gamma: result.gamma,
      mTop: result.mTop,
      date: new Date().toISOString(),
      stars: [first, { name, m, v }],
    });
    restart();
    el.msg.textContent = ok
      ? `保存しました。γ = ${result.gamma.toFixed(2)}`
      : "この端末では校正値を保存できませんでした。";
    showCurrent();
    onChanged();
  }

  function nudge(d) {
    el.slider.value = String(Math.min(SLIDER_MAX, Math.max(0, Number(el.slider.value) + d)));
    drawDot();
  }

  el.slider.addEventListener("input", drawDot);
  el.minus.addEventListener("click", () => nudge(-5));
  el.plus.addEventListener("click", () => nudge(5));
  el.decide.addEventListener("click", decide);
  el.restart.addEventListener("click", restart);
  el.reset.addEventListener("click", () => {
    clearCalibration();
    restart();
    el.msg.textContent = "校正を消しました。";
    showCurrent();
    onChanged();
  });
  window.addEventListener("resize", () => {
    if (!root.hidden) drawDot();
  });

  return {
    activate() {
      showCurrent();
      drawDot();
    },
    deactivate() {},
  };
}
