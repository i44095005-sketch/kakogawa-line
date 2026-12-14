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

const svg = document.getElementById("railway-svg");
const scaleX = 43;
const offsetX = 60;

function drawTrackBoard() {
  svg.innerHTML = "";
  const ns = "http://w3.org";
  const mainLine = document.createElementNS(ns, "line");
  mainLine.setAttribute("x1", offsetX);
  mainLine.setAttribute("y1", 150);
  mainLine.setAttribute("x2", offsetX + 48.5 * scaleX);
  mainLine.setAttribute("y2", 150);
  mainLine.setAttribute("class", "track");
  svg.appendChild(mainLine);

  STATIONS.forEach(st => {
    const x = offsetX + st.km * scaleX;
    if (st.tracks >= 2) {
      const sub = document.createElementNS(ns, "path");
      sub.setAttribute("d", `M ${x - 18} 150 L ${x - 10} 180 L ${x + 10} 180 L ${x + 18} 150`);
      sub.setAttribute("class", "track");
      svg.appendChild(sub);
    }
    if (st.tracks === 3) {
      const sub3 = document.createElementNS(ns, "path");
      sub3.setAttribute("d", `M ${x - 18} 150 L ${x - 10} 120 L ${x + 10} 120 L ${x + 18} 150`);
      sub3.setAttribute("class", "track");
      svg.appendChild(sub3);
    }

    const circle = document.createElementNS(ns, "circle");
    circle.setAttribute("cx", x);
    circle.setAttribute("cy", 150);
    circle.setAttribute("r", st.tracks >= 2 ? 5 : 3);
    circle.setAttribute("fill", st.tracks >= 2 ? "#00e676" : "#aaa");
    svg.appendChild(circle);

    const text = document.createElementNS(ns, "text");
    text.setAttribute("x", x);
    text.setAttribute("y", 215);
    text.setAttribute("class", "station-label");
    text.textContent = st.name;
    svg.appendChild(text);
  });
}

// 改良版 OuDiaSecond (.oud2) パーサー（4桁/6桁時刻・番線・通過対応）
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
      if (line.startsWith("OperationNumber=")) currentTrain.operation = line.split("=")[1];
      if (line.startsWith("EkiJikoku=")) {
        const rawStops = line.split("=")[1].split(",");
        rawStops.forEach((item, idx) => {
          if (!item) return;
          const [statusPart, trackPart] = item.split("$");
          const [status, times] = statusPart.split(";");
          // 1:停車, 2:通過（時刻が入っている場合のみ対象）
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

// 3〜4桁（例: 605, 1430）および 5〜6桁（例: 60500, 143015）の両方に対応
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
  document.querySelectorAll(".train-node").forEach(el => el.remove());
  const ns = "http://w3.org";

  trains.forEach(tr => {
    if (tr.stops.length === 0) return;
    const first = tr.stops[0];
    const last = tr.stops[tr.stops.length - 1];
    if (simTimeSec < first.arrSec - 60 || simTimeSec > last.depSec + 60) return;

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

    const colors = ["#e0e0e0", "#ff5252", "#40c4ff"];
    const color = colors[tr.type] || "#40c4ff";
    const x = offsetX + currentKm * scaleX;

    const g = document.createElementNS(ns, "g");
    g.setAttribute("class", "train-node");

    const rect = document.createElementNS(ns, "rect");
    rect.setAttribute("x", x - 18);
    rect.setAttribute("y", yOffset - 10);
    rect.setAttribute("width", 36);
    rect.setAttribute("height", 20);
    rect.setAttribute("rx", 4);
    rect.setAttribute("fill", color);

    const label = document.createElementNS(ns, "text");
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
    // 最初の列車の出発時刻に合わせて時計を自動セット
    const validTrains = trains.filter(t => t.stops.length > 0);
    if (validTrains.length > 0) {
      const minSec = Math.min(...validTrains.map(t => t.stops[0].arrSec));
      simTimeSec = minSec - 60;
    }
    document.getElementById("status-text").textContent = `読込完了: ${file.name}（有効列車 ${validTrains.length} 本）`;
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
