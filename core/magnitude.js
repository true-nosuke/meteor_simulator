// 等級と画面の明るさの変換(記録機能とシミュレーターで共通)
//
// 考え方
// - 光の量 = 明るさ L(0〜1、光の量に比例)× 面積
// - 等級 mTop の天体は「基本の大きさの点を画面の最大の明るさ(L=1)で描いたもの」に対応する
// - mTop より明るい天体は、点の面積を広げて光の量を増やす
// - mTop より暗い天体は、点の大きさはそのままで L を下げる
// - 画面に出す値 v は L をガンマ補正して求める: v = L^(1/γ)

export const DEFAULT_GAMMA = 2.2;
export const DEFAULT_M_TOP = 0;

// 基本の点の半径(CSS px)。校正もこの大きさの点で行う
export const BASE_RADIUS = 1.6;

// 暗い側に表示できる明るさの比(仮の値。画面の黒の沈みで変わる)
export const CONTRAST = 300;

// 明るい側に面積で増やせる倍率
export const MAX_AREA_GAIN = 16;

export const METEOR_COLORS = {
  white: { label: "白", rgb: [255, 255, 255] },
  yellow: { label: "黄色", rgb: [255, 236, 150] },
  orange: { label: "オレンジ", rgb: [255, 176, 90] },
  red: { label: "赤", rgb: [255, 105, 85] },
  blueWhite: { label: "青白", rgb: [190, 210, 255] },
  green: { label: "緑", rgb: [140, 255, 165] },
};

// 等級 m0 に対する等級 m の光の量の比(1等級で約2.512倍)
export function fluxRatio(m, m0) {
  return Math.pow(10, -0.4 * (m - m0));
}

export function createModel(calibration) {
  const calibrated = !!calibration;
  const gamma = calibrated ? calibration.gamma : DEFAULT_GAMMA;
  const mTop = calibrated ? calibration.mTop : DEFAULT_M_TOP;

  const brightest = mTop - 2.5 * Math.log10(MAX_AREA_GAIN);
  const faintest = mTop + 2.5 * Math.log10(CONTRAST);

  // 等級 m の点を描くときの半径・明るさ・画面の値
  function appearance(m) {
    const F = fluxRatio(m, mTop);
    let radius = BASE_RADIUS;
    let L = 1;
    let inRange = true;
    let outOfRange = null;

    if (F >= 1) {
      let area = F;
      if (area > MAX_AREA_GAIN) {
        area = MAX_AREA_GAIN;
        inRange = false;
        outOfRange = "bright";
      }
      radius = BASE_RADIUS * Math.sqrt(area);
    } else {
      L = F;
      if (L < 1 / CONTRAST) {
        L = 1 / CONTRAST;
        inRange = false;
        outOfRange = "faint";
      }
    }

    const v = Math.pow(L, 1 / gamma);
    return { radius, L, v, inRange, outOfRange };
  }

  return { calibrated, gamma, mTop, brightest, faintest, appearance };
}

// 2つの星に合わせた画面の値から γ と mTop を求める
// m1 < m2(星1の方が明るい)、v1 > v2
export function solveCalibration(m1, v1, m2, v2) {
  if (!(m2 > m1)) {
    throw new Error("2つ目の星は、1つ目より暗い星を選んでください。");
  }
  if (!(v1 > v2)) {
    throw new Error("2つ目の星の点は、1つ目より暗く合わせてください。");
  }
  const gamma = (0.4 * (m2 - m1)) / Math.log10(v1 / v2);
  if (!(gamma >= 1.2 && gamma <= 4)) {
    throw new Error(
      `計算した γ が ${gamma.toFixed(2)} で、想定の範囲(1.2〜4)の外です。もう一度合わせ直してください。`
    );
  }
  const L1 = Math.pow(v1, gamma);
  const mTop = m1 + 2.5 * Math.log10(L1);
  return { gamma, mTop };
}
