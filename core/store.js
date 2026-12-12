// 端末内への保存(校正値など)

const CALIBRATION_KEY = "meteor.calibration.v1";

export function loadCalibration() {
  try {
    const c = JSON.parse(localStorage.getItem(CALIBRATION_KEY));
    if (c && Number.isFinite(c.gamma) && Number.isFinite(c.mTop)) return c;
  } catch (e) {
    // 保存できない環境では未校正として扱う
  }
  return null;
}

export function saveCalibration(calibration) {
  try {
    localStorage.setItem(CALIBRATION_KEY, JSON.stringify(calibration));
    return true;
  } catch (e) {
    return false;
  }
}

export function clearCalibration() {
  try {
    localStorage.removeItem(CALIBRATION_KEY);
  } catch (e) {
    // 何もしない
  }
}
