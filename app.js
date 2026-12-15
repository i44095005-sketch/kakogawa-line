// 1. 加古川線 全21駅マスタ（距離km・交換可否・番線構成）
const STATIONS = [
  { name: "加古川", km: 0.0, tracks: 2 },
  { name: "日岡", km: 2.3, tracks: 2 },
  { name: "神野", km: 4.8, tracks: 2 },
  { name: "厄神", km: 7.4, tracks: 2 },
  { name: "市場", km: 11.5, tracks: 2 },
  { name: "小野町", km: 13.7, tracks: 1 },
  { name: "粟生", km: 16.6, tracks: 2 },
  { name: "河合西", km: 19.2, tracks: 1 },
  { name: "青野ケ原", km: 21.3, tracks: 1 },
  { name: "社町", km: 24.2, tracks: 2 },
  { name: "滝野", km: 27.3, tracks: 1 },
  { name: "滝", km: 28.4, tracks: 1 },
  { name: "西脇市", km: 31.2, tracks: 3 },
  { name: "新西脇", km: 32.3, tracks: 1 },
  { name: "比延", km: 34.6, tracks: 1 },
  { name: "日本へそ公園", km: 36.1, tracks: 1 },
  { name: "黒田庄", km: 38.5, tracks: 1 },
  { name: "本黒田", km: 42.0, tracks: 1 },
  { name: "船町口", km: 43.8, tracks: 1 },
  { name: "久下村", km: 46.3, tracks: 1 },
  { name: "谷川", km: 48.5, tracks: 1 }
];

let simTimeSec = 5 * 3600 + 30 * 60;
let isPlaying = false;
let trains = [];
let turnarounds = [];

const svg = document.getElementById("railway-svg");
const scaleX = 43;
const offsetX = 60;
let baseBoardHTML = "";

function drawTrackBoard() {
  let html = `<line x1="${offsetX}" y1="150" x2="${offsetX + 48.5 * scaleX}" y2="150" class="track" />`;

  STATIONS.forEach(st => {
    const x = offsetX + st.km * scaleX;
    if (st.tracks >= 2) {
      html += `<path d="M ${x - 18} 150 L ${x - 10} 180 L ${x + 10} 180 L ${x + 18} 150" class="track" />`;
    }
    if (st.tracks === 3) {
      html += `<path d="M ${x - 18} 150 L ${x - 10} 120 L ${x + 10} 120 L ${x + 18} 150" class="track" />`;
    }
    const r = st.tracks >= 2 ? 5 : 3;
    const fill = st.tracks >= 2 ? "#00e676" : "#aaa";
    html += `<circle cx="${x}" cy="150" r="${r}" fill="${fill}" />`;
    html += `<text x="${x}" y="215" class="station-label">${st.name}</text>`;
  });

  baseBoardHTML = html;
  svg.innerHTML = baseBoardHTML;
}

function parseOud2(text) {
  const lines = text.split(/\r?\n/);
  const parsedTrains = [];
  let currentTrain = null;
  let direction = "down";

  for (let rawLine of lines) {
    const line = rawLine.trim();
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
      // OuDiaSecondV2の運用番号表記（OperationNumber または Operation0B）の両方に対応
      if (line.startsWith("OperationNumber=")) {
        currentTrain.operation = line.split("=")[1];
      } else if (line.startsWith("Operation0B=") && !currentTrain.operation) {
        currentTrain.operation = line.split("=")[1].split("$")[1] || line.split("=")[1];
      }
      if (line.startsWith("EkiJikoku=")) {
        const rawStops = line.split("=")[1].split(",");
        rawStops.forEach((item, idx) => {
          if (!item) return;
          const [statusPart, trackPart] = item.split("$");
          const [status, times] = statusPart.split(";");
          if ((status === "1" || status === "2") && times) {
            const [arrStr, depStr] = times.split("/");
            const arrSec = oudTimeToSec(arrStr || depStr);
            const depSec = oudTimeToSec(depStr || arrStr);
            const stIndex = direction === "down" ? idx : (STATIONS.length - 1 - idx);
            if (STATIONS[stIndex] && arrSec !== null) {
              currentTrain.stops.push({
                stationIdx: stIndex,
                status: parseInt(status, 10),
                arrSec,
                depSec: depSec !== null ? depSec : arrSec,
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

// 運用番号一致（優先）＋ 同一駅・同一番線での折り返し自動マッチング
function buildTurnarounds(trainList) {
  const waits = [];
  const usedNext = new Set();

  // 1. まず運用番号が取得できている列車同士を接続
  const opGroups = {};
  trainList.forEach((tr, idx) => {
    if (tr.operation) {
      if (!opGroups[tr.operation]) opGroups[tr.operation] = [];
      opGroups[tr.operation].push({ tr, idx });
    }
  });

  Object.keys(opGroups).forEach(op => {
    const list = opGroups[op].sort((a, b) => a.tr.stops[0].arrSec - b.tr.stops[0].arrSec);
    for (let i = 0; i < list.length - 1; i++) {
      const prevLast = list[i].tr.stops[list[i].tr.stops.length - 1];
      const nextFirst = list[i + 1].tr.stops[0];
      if (prevLast.stationIdx === nextFirst.stationIdx && nextFirst.depSec > prevLast.arrSec) {
        waits.push({
          stationIdx: nextFirst.stationIdx,
          track: nextFirst.track,
          startSec: prevLast.arrSec,
          endSec: nextFirst.depSec,
          label: op,
          type: list[i + 1].tr.type
        });
        usedNext.add(list[i + 1].idx);
      }
    }
  });

  // 2. 運用番号が空欄または未マッチの列車について、同一駅・同一番線・折り返し時間(1分〜45分)で自動接続
  const sortedByArr = trainList.map((tr, idx) => ({ tr, idx }))
    .sort((a, b) => a.tr.stops[a.tr.stops.length - 1].arrSec - b.tr.stops[b.tr.stops.length - 1].arrSec);

  sortedByArr.forEach(prev => {
    const prevLast = prev.tr.stops[prev.tr.stops.length - 1];
    // すでに接続済みのペアならスキップ
    const alreadyConnected = waits.some(w => w.stationIdx === prevLast.stationIdx && w.startSec === prevLast.arrSec);
    if (alreadyConnected) return;

    // 同じ駅・同じ番線で、到着後1分〜45分以内に出発する最も早い次列車を探す
    let bestNext = null;
    trainList.forEach((cand, cIdx) => {
      if (prev.idx === cIdx || usedNext.has(cIdx)) return;
      const candFirst = cand.stops[0];
      const diff = candFirst.depSec - prevLast.arrSec;
      if (candFirst.stationIdx === prevLast.stationIdx && candFirst.track === prevLast.track && diff >= 60 && diff <= 2700) {
        if (!bestNext || candFirst.depSec < bestNext.tr.stops[0].depSec) {
          bestNext = { tr: cand, idx: cIdx };
        }
      }
    });

    if (bestNext) {
      const nextFirst = bestNext.tr.stops[0];
      waits.push({
        stationIdx: nextFirst.stationIdx,
        track: nextFirst.track,
        startSec: prevLast.arrSec,
        endSec: nextFirst.depSec,
        label: bestNext.tr.operation || `折:${bestNext.tr.number || "臨"}`,
        type: bestNext.tr.type
      });
      usedNext.add(bestNext.idx);
    }
  });

  return waits;
}

function oudTimeToSec(t) {
  if (!t) return null;
  const clean = t.replace(/[^0-9]/g, "");
  if (!clean) return null;
  if (clean.length <= 4) {
    const s = clean.padStart(4, "0");
    const hh = parseInt(s.slice(0, 2), 10);
    const mm = parseInt(s.slice(2, 4), 10);
    return hh * 3600 + mm * 60;
  } else {
    const s = clean.padStart(6, "0");
    const hh = parseInt(s.slice(0, 2), 10);
    const mm = parseInt(s.slice(2, 4), 10);
    const ss = parseInt(s.slice(4, 6), 10);
    return hh * 3600 + mm * 60 + ss;
  }
}

function updateTrains() {
  let trainsHTML = "";
  const colors = ["#e0e0e0", "#ff5252", "#40c4ff"];

  // 1. 折り返し待機中の列車を描画
  turnarounds.forEach(w => {
    if (simTimeSec > w.startSec && simTimeSec < w.endSec) {
      const st = STATIONS[w.stationIdx];
      let yOffset = 150;
      if (st.tracks >= 2 && w.track === 2) yOffset = 180;
      if (st.tracks === 3 && w.track === 3) yOffset = 120;
      const x = offsetX + st.km * scaleX;
      const color = colors[w.type] || "#40c4ff";

      trainsHTML += `
        <g class="train-node">
          <rect x="${x - 24}" y="${yOffset - 10}" width="48" height="20" rx="4" fill="#2b303b" stroke="${color}" stroke-width="2" />
          <text x="${x}" y="${yOffset + 4}" font-size="9" font-weight="bold" fill="${color}" text-anchor="middle">${w.label}</text>
        </g>
      `;
    }
  });

  // 2. 走行中・駅停車中の営業列車を描画
  trains.forEach(tr => {
    if (tr.stops.length === 0) return;
    const first = tr.stops[0];
    const last = tr.stops[tr.stops.length - 1];
    if (simTimeSec < first.arrSec || simTimeSec > last.depSec) return;

    let currentKm = STATIONS[first.stationIdx].km;
    let yOffset = 150;

    for (let i = 0; i < tr.stops.length; i++) {
      const s = tr.stops[i];
      const st = STATIONS[s.stationIdx];
      if (simTimeSec >= s.arrSec && simTimeSec <= s.depSec) {
        currentKm = st.km;
        if (st.tracks >= 2 && s.track === 2) yOffset = 180;
        if (st.tracks === 3 && s.track === 3) yOffset = 120;
        break;
      }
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

    const color = colors[tr.type] || "#40c4ff";
    const x = offsetX + currentKm * scaleX;
    const labelText = tr.number || "臨";

    trainsHTML += `
      <g class="train-node">
        <rect x="${x - 18}" y="${yOffset - 10}" width="36" height="20" rx="4" fill="${color}" />
        <text x="${x}" y="${yOffset + 4}" font-size="10" font-weight="bold" fill="#000" text-anchor="middle">${labelText}</text>
      </g>
    `;
  });

  svg.innerHTML = baseBoardHTML + trainsHTML;
}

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
const validTrains = trains.filter(t => t.stops.length > 0);
turnarounds = buildTurnarounds(validTrains);
if (validTrains.length > 0) {
const minSec = Math.min(...validTrains.map(t => t.stops[0].arrSec));
simTimeSec = minSec - 120;
}
document.getElementById("status-text").textContent = 読込完了: ${file.name}（有効列車 ${validTrains.length} 本 / 折り返し接続 ${turnarounds.length} 件）;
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
document.getElementById("clock").textContent = ${hh}:${mm}:${ss};
updateTrains();
}, 1000);
drawTrackBoard();
