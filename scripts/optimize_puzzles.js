const fs = require('fs');
const path = require('path');

const SRC_DIR = path.resolve(__dirname, '..', 'public', 'puzzles_data');
const OUT_DIR = path.resolve(__dirname, '..', 'public', 'puzzles_data_v2');
const BATCH_SIZE = 500;
const SHARD_SIZE = 100;
const LEVELS = ['beginner', 'intermediate', 'advanced', 'master', 'grandmaster'];

function main() {
  const start = Date.now();
  const structure = JSON.parse(fs.readFileSync(path.join(SRC_DIR, 'structure.json'), 'utf8'));
  if (structure.version === 2) {
    console.log('puzzles_data is already in compact v2 format.');
    return;
  }

  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const themeIndexMap = new Map();
  const themesDict = [];
  function getThemeId(name) {
    let id = themeIndexMap.get(name);
    if (id === undefined) {
      id = themesDict.length;
      themesDict.push(name);
      themeIndexMap.set(name, id);
    }
    return id;
  }

  const newLevels = {};
  let totalPuzzles = 0;
  let totalFiles = 0;

  for (const level of LEVELS) {
    const oldBatchCount = structure.levels[level] || 0;
    const oldShardSize = structure.shard_size || 100;
    const themesToBatches = {}; // themeName -> Set of new batch indices

    let buffer = [];
    let newBatchIdx = 0;

    const flushBatch = () => {
      if (buffer.length === 0) return;
      const shardIdx = Math.floor(newBatchIdx / SHARD_SIZE);
      const shardDir = path.join(OUT_DIR, level, String(shardIdx));
      fs.mkdirSync(shardDir, { recursive: true });

      const outPath = path.join(shardDir, `batch_${newBatchIdx}.json`);
      fs.writeFileSync(outPath, JSON.stringify(buffer));
      totalFiles++;
      newBatchIdx++;
      buffer = [];
    };

    for (let b = 0; b < oldBatchCount; b++) {
      const oldShard = Math.floor(b / oldShardSize);
      const oldPath = path.join(SRC_DIR, level, String(oldShard), `batch_${b}.json`);
      if (!fs.existsSync(oldPath)) continue;

      const puzzles = JSON.parse(fs.readFileSync(oldPath, 'utf8'));
      for (const p of puzzles) {
        const themeIds = [];
        for (const t of p.themes || []) {
          themeIds.push(getThemeId(t));
          if (!themesToBatches[t]) themesToBatches[t] = new Set();
          themesToBatches[t].add(newBatchIdx);
        }
        const solStr = Array.isArray(p.solution) ? p.solution.join(' ') : String(p.solution || '');
        buffer.push([p.id, p.fen, p.setup, solStr, p.rating, themeIds]);
        totalPuzzles++;

        if (buffer.length >= BATCH_SIZE) {
          flushBatch();
        }
      }
    }
    flushBatch();

    newLevels[level] = newBatchIdx;

    // Write rebuilt themes_{level}.json
    const themesObj = {};
    for (const [themeName, set] of Object.entries(themesToBatches)) {
      themesObj[themeName] = Array.from(set);
    }
    fs.writeFileSync(path.join(OUT_DIR, `themes_${level}.json`), JSON.stringify(themesObj));
    console.log(`Level ${level}: ${oldBatchCount} old batches -> ${newBatchIdx} compact batches`);
  }

  const newStructure = {
    version: 2,
    levels: newLevels,
    shard_size: SHARD_SIZE,
    batch_size: BATCH_SIZE,
    themes: themesDict,
  };
  fs.writeFileSync(path.join(OUT_DIR, 'structure.json'), JSON.stringify(newStructure));

  const elapsed = ((Date.now() - start) / 1000).toFixed(1);
  console.log(`Done in ${elapsed}s! Converted ${totalPuzzles} puzzles into ${totalFiles} compact batches (${themesDict.length} unique themes).`);
}

main();
