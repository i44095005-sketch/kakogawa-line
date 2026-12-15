const STATIONS = [
  { name: "加古川", km: 0.0, tracks: 2, labels: ["5", "6"] },
  { name: "日岡", km: 2.3, tracks: 2, labels: ["1", "2"] },
  { name: "神野", km: 4.8, tracks: 2, labels: ["1", "2"] },
  { name: "厄神", km: 7.4, tracks: 2, labels: ["1", "2"] },
  { name: "市場", km: 11.5, tracks: 2, labels: ["1", "2"] },
  { name: "小野町", km: 13.7, tracks: 1, labels: ["1"] },
  { name: "粟生", km: 16.6, tracks: 2, labels: ["1", "2"] },
  { name: "河合西", km: 19.2, tracks: 1, labels: ["1"] },
  { name: "青野ケ原", km: 21.3, tracks: 1, labels: ["1"] },
  { name: "社町", km: 24.2, tracks: 2, labels: ["1", "2"] },
  { name: "滝野", km: 27.3, tracks: 1, labels: ["1"] },
  { name: "滝", km: 28.4, tracks: 1, labels: ["1"] },
  { name: "西脇市", km: 31.2, tracks: 3, labels: ["1", "2", "3"] },
  { name: "新西脇", km: 32.3, tracks: 1, labels: ["1"] },
  { name: "比延", km: 34.6, tracks: 1, labels: ["1"] },
  { name: "日本へそ公園", km: 36.1, tracks: 1, labels: ["1"] },
  { name: "黒田庄", km: 38.5, tracks: 1, labels: ["1"] },
  { name: "本黒田", km: 42.0, tracks: 1, labels: ["1"] },
  { name: "船町口", km: 43.8, tracks: 1, labels: ["1"] },
  { name: "久下村", km: 46.3, tracks: 1, labels: ["1"] },
  { name: "谷川", km: 48.5, tracks: 1, labels: ["1"] }
];

let simTimeSec = 5 * 3600 + 30 * 60;
let isPlaying = false;
let trains = [];
let turnarounds = [];

const svg = document.getElementById("railway-svg");
const scaleX = 43;
const offsetX = 60;
let baseBoardHTML = "";

function getTrackY(st, trackIdx) {
  if (!st || st.tracks <= 1) return 150;
  if (trackIdx === 2) return 180;
  if (trackIdx === 3 && st.tracks >= 3) return 120;
  return 150;
}

function drawTrackBoard() {
  let html = `<line x1="${offsetX}" y1="150" x2="${offsetX + 48.5 * scaleX}" y2="150" class="track" />`;

  STATIONS.forEach(st => {
    const x = offsetX + st.km * scaleX;
    if (st.tracks >= 2) {
      html += `<path d="M ${x - 24} 150 L ${x - 14} 180 L ${x + 14} 180 L ${x + 24} 150" class="track" />`;
      html += `<text x="${x}" y="142" font-size="9" fill="#888" text-anchor="middle">${st.labels[0]}</text>`;
      html += `<text x="${x}" y="194" font-size="9" fill="#888" text-anchor="middle">${st.labels[1]}</text>`;
    }
    if (st.tracks === 3) {
      html += `<path d="M ${x - 24} 150 L ${x - 14} 120 L ${x + 14} 120 L ${x + 24} 150" class="track" />`;
      html += `<text x="${x}" y="112" font-size="9" fill="#888" text-anchor="middle">${st.labels[2]}</text>`;
    }
    const r = st.tracks >= 2 ? 4 : 3;
    const fill = st.tracks >= 2 ? "#00e676" : "#aaa";
    html += `<circle cx="${x}" cy="150" r="${r}" fill="${fill}" />`;
    html += `<text x="${x}" y="218" class="station-label">${st.name}</text>`;
  });

  baseBoardHTML = html;
  svg.innerHTML = baseBoardHTML;
}

function parseOud2(text) {
  const lines = text.split(/\r?\n/);
  const parsedTrains = [];
  let currentTrain = null;
  let direction = "down";

  let inEki = false;
  let inTrack = false;
  let ekiList = [];
  let currentEki = null;

  for (let rawLine of lines) {
    const line = rawLine.trim();
    if (line === "Eki.") {
      inEki = true;
      currentEki = { name: "", trackNames: [] };
    } else if (line === "EkiTrack2." && inEki) {
      inTrack = true;
    } else if (line === "." && inTrack) {
      inTrack = false;
    } else if (line === "." && inEki) {
      if (currentEki) ekiList.push(currentEki);
      inEki = false;
      currentEki = null;
    } else if (inEki && currentEki) {
      if (line.startsWith("Ekimei=")) currentEki.name = line.split("=")[1];
      if (inTrack && line.startsWith("TrackRyakusyou=")) {
        currentEki.trackNames.push(line.split("=")[1]);
      } else if (inTrack && line.startsWith("TrackName=") && currentEki.trackNames.length === 0) {
        currentEki.trackNames.push(line.split("=")[1]);
      }
    }
  }

  ekiList.forEach((ek, i) => {
    if (STATIONS[i] && ek.trackNames.length > 0) {
      STATIONS[i].tracks = ek.trackNames.length;
      STATIONS[i].labels = ek.trackNames;
    }
  });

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
      if (line.startsWith("OperationNumber=")) {
        currentTrain.operation = line.split("=")[1];
      } else if (line.startsWith("Operation0B=") && !currentTrain.operation) {
        currentTrain.operation = line.split("=")[1].split("$")[1] || line.split("=")[1];
      }
      if (line.startsWith("EkiJikoku=")) {
        const rawStops = line.split("=")[1].split(",");
        rawStops.forEach((item, idx) => {
          if (!item) return;
          // OuDiaSecondV2の形式に対応: "1;着/発;番線" または "1;着/発$番線"
          const [beforeDollar, dollarTrack] = item.split("$");
          const semiParts = beforeDollar.split(";");
          const status = semiParts[0];
          const times = semiParts[1];
          const semiTrack = semiParts[2]; // セミコロン3番目が番線番号

          if ((status === "1" || status === "2") && times && times.trim() !== "") {
            const parts = times.split("/");
            const arrStr = parts[0] ? parts[0].trim() : "";
            const depStr = parts.length > 1 && parts[1] ? parts[1].trim() : "";
            const arrSec = oudTimeToSec(arrStr || depStr);
            const depSec = oudTimeToSec(depStr || arrStr);
            const totalSt = ekiList.length > 0 ? ekiList.length : STATIONS.length;
            const stIndex = direction === "down" ? idx : (totalSt - 1 - idx);
            const st = STATIONS[stIndex];

            if (st && arrSec !== null && depSec !== null) {
              // 番線番号の取得（semiTrack または dollarTrack を参照）
              const rawTrack = (semiTrack !== undefined && semiTrack.trim() !== "") ? semiTrack.trim() : (dollarTrack ? dollarTrack.trim() : "");
              let trackIdx = 1;
              if (rawTrack !== "") {
                const parsedTrack = parseInt(rawTrack, 10);
                if (!isNaN(parsedTrack) && parsedTrack >= 1) {
                  trackIdx = parsedTrack;
                } else if (parsedTrack === 0 && st.tracks >= 2) {
                  // 0（未指定）の場合は下り1番線・上り2番線
                  trackIdx = direction === "down" ? 1 : 2;
                }
              } else if (st.tracks >= 2) {
                trackIdx = direction === "down" ? 1 : 2;
              }

              currentTrain.stops.push({
                stationIdx: stIndex,
                status: parseInt(status, 10),
                arrSec: Math.min(arrSec, depSec),
                depSec: Math.max(arrSec, depSec),
                track: trackIdx
              });
            }
          }
        });
      }
    }
  }
  return parsedTrains;
}
function buildTurnarounds(trainList) {
  const waits = [];
  const usedNext = new Set();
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
          track: nextFirst.track || prevLast.track,
          startSec: prevLast.arrSec,
          endSec: nextFirst.depSec,
          label: op,
          type: list[i + 1].tr.type
        });
        usedNext.add(list[i + 1].idx);
      }
    }
  });

  const sortedByArr = trainList.map((tr, idx) => ({ tr, idx }))
    .sort((a, b) => a.tr.stops[a.tr.stops.length - 1].arrSec - b.tr.stops[b.tr.stops.length - 1].arrSec);

  sortedByArr.forEach(prev => {
    const prevLast = prev.tr.stops[prev.tr.stops.length - 1];
    const alreadyConnected = waits.some(w => w.stationIdx === prevLast.stationIdx && w.startSec === prevLast.arrSec);
    if (alreadyConnected) return;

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
        track: nextFirst.track || prevLast.track,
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
    return parseInt(s.slice(0, 2), 10) * 3600 + parseInt(s.slice(2, 4), 10) * 60;
  } else {
    const s = clean.padStart(6, "0");
    return parseInt(s.slice(0, 2), 10) * 3600 + parseInt(s.slice(2, 4), 10) * 60 + parseInt(s.slice(4, 6), 10);
  }
}

function updateTrains() {
  let trainsHTML = "";
  const colors = ["#e0e0e0", "#ff5252", "#40c4ff"];

  turnarounds.forEach(w => {
    if (simTimeSec > w.startSec && simTimeSec < w.endSec) {
      const st = STATIONS[w.stationIdx];
      const yOffset = getTrackY(st, w.track);
      const x = offsetX + st.km * scaleX;
      const color = colors[w.type] || "#40c4ff";

      trainsHTML += `<g class="train-node"><rect x="${x - 22}" y="${yOffset - 9}" width="44" height="18" rx="4" fill="#2b303b" stroke="${color}" stroke-width="2" /><text x="${x}" y="${yOffset + 3}" font-size="9" font-weight="bold" fill="${color}" text-anchor="middle">${w.label}</text></g>`;
    }
  });

  trains.forEach(tr => {
    if (tr.stops.length === 0) return;
    const first = tr.stops[0];
    const last = tr.stops[tr.stops.length - 1];
    if (simTimeSec < first.arrSec || simTimeSec > last.depSec) return;

    let currentKm = STATIONS[first.stationIdx].km;
    let yOffset = getTrackY(STATIONS[first.stationIdx], first.track);

    for (let i = 0; i < tr.stops.length; i++) {
      const s = tr.stops[i];
      const st = STATIONS[s.stationIdx];
      if (simTimeSec >= s.arrSec && simTimeSec <= s.depSec) {
        currentKm = st.km;
        yOffset = getTrackY(st, s.track);
        break;
      }
      if (i < tr.stops.length - 1) {
        const next = tr.stops[i + 1];
        if (simTimeSec > s.depSec && simTimeSec < next.arrSec) {
          const span = next.arrSec - s.depSec;
          const ratio = span > 0 ? (simTimeSec - s.depSec) / span : 0;
          const nextSt = STATIONS[next.stationIdx];
          currentKm = st.km + (nextSt.km - st.km) * ratio;

          const startY = getTrackY(st, s.track);
          const endY = getTrackY(nextSt, next.track);

          if (ratio < 0.15) {
            const p = ratio / 0.15;
            yOffset = startY + (150 - startY) * p;
          } else if (ratio > 0.85) {
            const p = (ratio - 0.85) / 0.15;
            yOffset = 150 + (endY - 150) * p;
          } else {
            yOffset = 150;
          }
          break;
        }
      }
    }

    const color = colors[tr.type] || "#40c4ff";
    const x = offsetX + currentKm * scaleX;
    const labelText = tr.number || "臨";

    trainsHTML += `<g class="train-node"><rect x="${x - 18}" y="${yOffset - 9}" width="36" height="18" rx="4" fill="${color}" /><text x="${x}" y="${yOffset + 3}" font-size="10" font-weight="bold" fill="#000" text-anchor="middle">${labelText}</text></g>`;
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
    drawTrackBoard();
    const validTrains = trains.filter(t => t.stops.length > 0);
    turnarounds = buildTurnarounds(validTrains);
    if (validTrains.length > 0) {
      const minSec = Math.min(...validTrains.map(t => t.stops[0].arrSec));
      simTimeSec = minSec - 120;
    }
    document.getElementById("status-text").textContent = `読込完了: ${file.name}（有効列車 ${validTrains.length} 本 / 折り返し接続 ${turnarounds.length} 件）`;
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

