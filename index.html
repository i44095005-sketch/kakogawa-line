// 1. 加古川線 全21駅マスタ（距離km・交換可否・番線構成・特別制約）
const STATIONS = [
  { name: "加古川", km: 0.0, tracks: 2, note: "5・6番線(頭端)" },
  { name: "日岡", km: 2.3, tracks: 2, note: "交換可(安全側線なし)" },
  { name: "神野", km: 4.8, tracks: 2, note: "交換可" },
  { name: "厄神", km: 7.4, tracks: 2, note: "交換可・車両基地併設" },
  { name: "市場", km: 11.5, tracks: 2, note: "交換可(一線スルー)" },
  { name: "小野町", km: 13.7, tracks: 1 },
  { name: "粟生", km: 16.6, tracks: 2, note: "交換/折り返し可・神鉄接続" },
  { name: "河合西", km: 19.2, tracks: 1 },
  { name: "青野ケ原", km: 21.3, tracks: 1 },
  { name: "社町", km: 24.2, tracks: 2, note: "交換可(方向別固定)" },
  { name: "滝野", km: 27.3, tracks: 1 },
  { name: "滝", km: 28.4, tracks: 1 },
  { name: "西脇市", km: 31.2, tracks: 3, note: "1番:谷川2両 / 2・3番:加古川4両" },
  { name: "新西脇", km: 32.3, tracks: 1 },
  { name: "比延", km: 34.6, tracks: 1 },
  { name: "日本へそ公園", km: 36.1, tracks: 1 },
  { name: "黒田庄", km: 38.5, tracks: 1 },
  { name: "本黒田", km: 42.0, tracks: 1 },
  { name: "船町口", km: 43.8, tracks: 1 },
  { name: "久下村", km: 46.3, tracks: 1 },
  { name: "谷川", km: 48.5, tracks: 1, note: "1閉塞終端(2両まで)" }
];

let simTimeSec = 5 * 3600 + 30 * 60; // 05:30:00 スタート
let isPlaying = false;
let trains = []; // 解析された列車リスト

// 2. 路線図SVGの初期描画
const svg = document.getElementById("railway-svg");
const scaleX = 43; // 1kmあたりのピクセル幅
const offsetX = 60;

function drawTrackBoard() {
  svg.innerHTML = "";
  // 本線ライン
  const mainLine = document.createElementNS("http://w3.org", "line");
  mainLine.setAttribute("x1", offsetX);
  mainLine.setAttribute("y1", 150);
  mainLine.setAttribute("x2", offsetX + 48.5 * scaleX);
  mainLine.setAttribute("y2", 150);
  mainLine.setAttribute("class", "track");
  svg.appendChild(mainLine);

  // 各駅と交換設備（副本線・3番線）の描画
  STATIONS.forEach(st => {
    const x = offsetX + st.km * scaleX;
    // 交換駅（2線以上）の副本線描画
    if (st.tracks >= 2) {
      const sub = document.createElementNS("http://w3.org", "path");
      sub.setAttribute("d", `M ${x - 18} 150 L ${x - 10} 180 L ${x + 10} 180 L ${x + 18} 150`);
      sub.setAttribute("class", "track");
      svg.appendChild(sub);
    }
    if (st.tracks === 3) { // 西脇市3番線
      const sub3 = document.createElementNS("http://w3.org", "path");
      sub3.setAttribute("d", `M ${x - 18} 150 L ${x - 10} 120 L ${x + 10} 120 L ${x + 18} 150`);
      sub3.setAttribute("class", "track");
      svg.appendChild(sub3);
    }

    // 駅点と駅名
    const circle = document.createElementNS("http://w3.org", "circle");
    circle.setAttribute("cx", x);
    circle.setAttribute("cy", 150);
    circle.setAttribute("r", st.tracks >= 2 ? 5 : 3);
    circle.setAttribute("fill", st.tracks >= 2 ? "#00e676" : "#aaa");
    svg.appendChild(circle);

    const text = document.createElementNS("http://w3.org", "text");
    text.setAttribute("x", x);
    text.setAttribute("y", 215);
    text.setAttribute("class", "station-label");
    text.textContent = st.name;
    svg.appendChild(text);
  });
}

// 3. OuDiaSecond (.oud2) テキストパーサー
function parseOud2(text) {
  const lines = text.split(/\r?\n/);
  const parsedTrains = [];
  let currentTrain = null;
  let direction = "down"; // Kudari / Nobori

  for (const line of lines) {
    if (line === "Kudari.") direction = "down";
    if (line === "Nobori.") direction = "up";
    if (line === "Ressya.") {
      currentTrain = { direction, number: "", type: 0, operation: "", stops: [] };
    } else if (line === "." && currentTrain) {
      if (currentTrain.stops.length > 0) parsedTrains.push(currentTrain);
      currentTrain = null;
    } else if (currentTrain) {
      if (line.startsWith("Ressyabangou=")) currentTrain.number = line.split("=")[1];
      if (line.startsWith("Ressyasyubetsu=")) currentTrain.type = parseInt(line.split("=")[1], 10);
      if (line.startsWith("OperationNumber=")) currentTrain.operation = line.split("=")[1];
      if (line.startsWith("EkiJikoku=")) {
        const rawStops = line.split("=")[1].split(",");
        rawStops.forEach((item, idx) => {
          // OuDia形式: "1;着/発$番線" (例: "1;605/606$1")
          const [statusPart, trackPart] = item.split("$");
          const [status, times] = statusPart.split(";");
          if (status === "1" || status === "2") { // 1:停車, 2:通過
            const [arrStr, depStr] = (times || "").split("/");
            const stIndex = direction === "down" ? idx : (STATIONS.length - 1 - idx);
            if (STATIONS[stIndex]) {
              currentTrain.stops.push({
                stationIdx: stIndex,
                status: parseInt(status, 10),
                arrSec: oudTimeToSec(arrStr || depStr),
                depSec: oudTimeToSec(depStr || arrStr),
                track: parseInt(trackPart || "1", 10)
              });
            }
          }
        });
      }
    }
  }
  return parsedTrains;
}

// OuDia時刻文字列（例: "635" -> 6:35:00, "140530" -> 14:05:30）を秒に変換
function oudTimeToSec(t) {
  if (!t) return null;
  const s = t.padStart(4, "0");
  const hh = parseInt(s.slice(0, s.length - 2), 10);
  const mm = parseInt(s.slice(-2), 10);
  return hh * 3600 + mm * 60;
}

// 4. 時刻に応じた列車位置の補間計算と描画
function updateTrains() {
  document.querySelectorAll(".train-node").forEach(el => el.remove());

  trains.forEach(tr => {
    if (tr.stops.length === 0) return;
    const first = tr.stops[0];
    const last = tr.stops[tr.stops.length - 1];
    if (simTimeSec < first.arrSec - 120 || simTimeSec > last.depSec + 120) return;

    let currentKm = STATIONS[first.stationIdx].km;
    let yOffset = 150;

    for (let i = 0; i < tr.stops.length; i++) {
      const s = tr.stops[i];
      const st = STATIONS[s.stationIdx];
      // 駅停車中
      if (simTimeSec >= s.arrSec && simTimeSec <= s.depSec) {
        currentKm = st.km;
        if (st.tracks >= 2 && s.track === 2) yOffset = 180;
        if (st.tracks === 3 && s.track === 3) yOffset = 120;
        break;
      }
      // 駅間走行中
      if (i < tr.stops.length - 1) {
        const next = tr.stops[i + 1];
        if (simTimeSec > s.depSec && simTimeSec < next.arrSec) {
          const ratio = (simTimeSec - s.depSec) / (next.arrSec - s.depSec);
          const nextSt = STATIONS[next.stationIdx];
          currentKm = st.km + (nextSt.km - st.km) * ratio;
          break;
        }
      }
    }

    // 種別色分け（0:黒=定期, 1:赤=時変, 2:青=臨時）
    const colors = ["#e0e0e0", "#ff5252", "#40c4ff"];
    const color = colors[tr.type] || "#40c4ff";
    const x = offsetX + currentKm * scaleX;

    const g = document.createElementNS("http://w3.org", "g");
    g.setAttribute("class", "train-node");

    const rect = document.createElementNS("http://w3.org", "rect");
    rect.setAttribute("x", x - 16);
    rect.setAttribute("y", yOffset - 10);
    rect.setAttribute("width", 32);
    rect.setAttribute("height", 20);
    rect.setAttribute("rx", 4);
    rect.setAttribute("fill", color);

    const label = document.createElementNS("http://w3.org", "text");
    label.setAttribute("x", x);
    label.setAttribute("y", yOffset + 4);
    label.setAttribute("font-size", "10");
    label.setAttribute("font-weight", "bold");
    label.setAttribute("fill", "#000");
    label.setAttribute("text-anchor", "middle");
    label.textContent = tr.number || "臨";

    g.appendChild(rect);
    g.appendChild(label);
    svg.appendChild(g);
  });
}

// 5. ファイルドロップ＆メインループ
const dropZone = document.getElementById("drop-zone");
const fileInput = document.getElementById("file-input");

dropZone.addEventListener("click", () => fileInput.click());
dropZone.addEventListener("dragover", e => { e.preventDefault(); dropZone.classList.add("dragover"); });
dropZone.addEventListener("dragleave", () => dropZone.classList.remove("dragover"));
dropZone.addEventListener("drop", e => {
  e.preventDefault();
  dropZone.classList.remove("dragover");
  handleFile(e.dataTransfer.files[0]);
});
fileInput.addEventListener("change", e => handleFile(e.target.files[0]));

function handleFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    trains = parseOud2(e.target.result);
    document.getElementById("status-text").textContent = `読込完了: ${file.name}（全 ${trains.length} 本）`;
    if (trains.length > 0) simTimeSec = trains[0].stops[0].arrSec - 60;
    updateTrains();
  };
  reader.readAsText(file, "UTF-8");
}

document.getElementById("btn-play").addEventListener("click", () => { isPlaying = !isPlaying; });

setInterval(() => {
  if (isPlaying) {
    const speed = parseInt(document.getElementById("speed-select").value, 10);
    simTimeSec += speed;
  }
  const hh = String(Math.floor(simTimeSec / 3600) % 24).padStart(2, "0");
  const mm = String(Math.floor((simTimeSec % 3600) / 60)).padStart(2, "0");
  const ss = String(simTimeSec % 60).padStart(2, "0");
  document.getElementById("clock").textContent = `${hh}:${mm}:${ss}`;
  updateTrains();
}, 1000);

drawTrackBoard();
