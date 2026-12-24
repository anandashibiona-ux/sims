/* Lightweight self-contained ISO/IEC 18004 QR Code SVG generator (UTF-8 Byte mode, Versions 1-12). */
(function (global) {
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) GF_EXP[i] = GF_EXP[i - 255];

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGenerator(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i += 1) {
      const next = new Array(poly.length + 1).fill(0);
      const root = GF_EXP[i];
      for (let j = 0; j < poly.length; j += 1) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], root);
      }
      poly = next;
    }
    return poly.slice(1);
  }

  function rsEncode(data, ecLen) {
    const gen = rsGenerator(ecLen);
    const res = new Uint8Array(ecLen);
    for (let i = 0; i < data.length; i += 1) {
      const factor = data[i] ^ res[0];
      res.copyWithin(0, 1);
      res[ecLen - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecLen; j += 1) {
          res[j] ^= gfMul(gen[j], factor);
        }
      }
    }
    return res;
  }

  // [version, formatLevel (0=M, 1=L), ecPerBlock, [[blockCount, dataPerBlock], ...], alignmentCenters]
  const VERSIONS = [
    [1, 0, 10, [[1, 16]], []],
    [2, 0, 16, [[1, 28]], [6, 18]],
    [3, 0, 26, [[1, 44]], [6, 22]],
    [4, 0, 18, [[2, 32]], [6, 26]],
    [5, 0, 24, [[2, 43]], [6, 30]],
    [6, 0, 16, [[4, 27]], [6, 34]],
    [7, 0, 18, [[4, 31]], [6, 22, 38]],
    [8, 0, 22, [[2, 38], [2, 39]], [6, 24, 42]],
    [9, 0, 22, [[3, 36], [2, 37]], [6, 26, 46]],
    [10, 0, 26, [[4, 43], [1, 44]], [6, 28, 50]],
    [11, 0, 30, [[1, 50], [4, 51]], [6, 30, 54]],
    [12, 0, 22, [[6, 36], [2, 37]], [6, 32, 58]],
    [12, 1, 24, [[2, 92], [2, 93]], [6, 32, 58]],
  ];

  function totalDataCapacity(spec) {
    return spec[3].reduce((sum, [cnt, d]) => sum + cnt * d, 0);
  }

  function encodePayloadBytes(text) {
    return new TextEncoder().encode(String(text || ''));
  }

  function selectVersion(byteLen) {
    for (const spec of VERSIONS) {
      const ccBits = spec[0] >= 10 ? 16 : 8;
      const maxBytes = totalDataCapacity(spec) - (4 + ccBits > 12 ? 3 : 2);
      if (byteLen <= maxBytes) return spec;
    }
    return VERSIONS[VERSIONS.length - 1];
  }

  function buildCodewords(bytes, spec) {
    const version = spec[0];
    const ecPerBlock = spec[2];
    const groups = spec[3];
    const totalData = totalDataCapacity(spec);
    const ccBits = version >= 10 ? 16 : 8;
    const maxPayload = totalData - (ccBits === 16 ? 3 : 2);
    const clipped = bytes.length > maxPayload ? bytes.slice(0, maxPayload) : bytes;

    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i -= 1) bits.push((val >>> i) & 1);
    };

    pushBits(0b0100, 4); // Byte mode
    pushBits(clipped.length, ccBits);
    for (const b of clipped) pushBits(b, 8);
    const maxBits = totalData * 8;
    pushBits(0, Math.min(4, maxBits - bits.length));
    while (bits.length % 8 !== 0) bits.push(0);

    const dataBytes = new Uint8Array(totalData);
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8; j += 1) byte = (byte << 1) | bits[i + j];
      dataBytes[i >> 3] = byte;
    }
    const padBytes = [0xec, 0x11];
    for (let idx = bits.length >> 3, p = 0; idx < totalData; idx += 1, p ^= 1) {
      dataBytes[idx] = padBytes[p];
    }

    const blocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (const [cnt, dLen] of groups) {
      for (let i = 0; i < cnt; i += 1) {
        const slice = dataBytes.slice(offset, offset + dLen);
        offset += dLen;
        blocks.push(slice);
        ecBlocks.push(rsEncode(slice, ecPerBlock));
      }
    }

    const interleaved = [];
    const maxDataLen = Math.max(...blocks.map((b) => b.length));
    for (let i = 0; i < maxDataLen; i += 1) {
      for (const b of blocks) if (i < b.length) interleaved.push(b[i]);
    }
    for (let i = 0; i < ecPerBlock; i += 1) {
      for (const ec of ecBlocks) interleaved.push(ec[i]);
    }
    return interleaved;
  }

  function createMatrix(version, alignCoords) {
    const size = version * 4 + 17;
    const modules = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    const setFunc = (r, c, dark) => {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        modules[r][c] = dark ? 1 : 0;
        isFunc[r][c] = 1;
      }
    };

    const drawFinder = (topR, leftC) => {
      for (let dr = -1; dr <= 7; dr += 1) {
        for (let dc = -1; dc <= 7; dc += 1) {
          const dist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
          const dark = dist !== 2 && dist !== 4;
          setFunc(topR + dr, leftC + dc, dark);
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    for (let i = 8; i < size - 8; i += 1) {
      const dark = i % 2 === 0;
      setFunc(6, i, dark);
      setFunc(i, 6, dark);
    }

    for (const r of alignCoords) {
      for (const c of alignCoords) {
        const hitsFinder =
          (r <= 8 && c <= 8) || (r <= 8 && c >= size - 8) || (r >= size - 8 && c <= 8);
        if (hitsFinder) continue;
        for (let dr = -2; dr <= 2; dr += 1) {
          for (let dc = -2; dc <= 2; dc += 1) {
            setFunc(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
          }
        }
      }
    }

    // Reserve format strips and dark module
    for (let i = 0; i <= 8; i += 1) {
      if (!isFunc[8][i]) setFunc(8, i, false);
      if (!isFunc[i][8]) setFunc(i, 8, false);
    }
    for (let i = 0; i < 8; i += 1) setFunc(8, size - 1 - i, false);
    for (let i = 0; i < 7; i += 1) setFunc(size - 1 - i, 8, false);
    setFunc(size - 8, 8, true);

    if (version >= 7) {
      let rem = version;
      for (let i = 0; i < 12; i += 1) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      const verBits = (version << 12) | rem;
      for (let i = 0; i < 18; i += 1) {
        const bit = ((verBits >>> i) & 1) === 1;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        setFunc(a, b, bit);
        setFunc(b, a, bit);
      }
    }

    return { size, modules, isFunc };
  }

  function placeCodewords({ size, modules, isFunc }, codewords) {
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert += 1) {
        for (let j = 0; j < 2; j += 1) {
          const c = right - j;
          const upward = ((right + 1) & 2) === 0;
          const r = upward ? size - 1 - vert : vert;
          if (!isFunc[r][c] && bitIdx < totalBits) {
            modules[r][c] = (codewords[bitIdx >> 3] >>> (7 - (bitIdx & 7))) & 1;
            bitIdx += 1;
          }
        }
      }
    }
  }

  function maskBit(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function writeFormatBits(modules, size, formatLevel, mask) {
    const data = (formatLevel << 3) | mask;
    let rem = data;
    for (let i = 0; i < 10; i += 1) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const bits = ((data << 10) | rem) ^ 0x5412;

    // Copy 1: around top-left finder (bit 14 at (8,0) .. bit 0 at (0,8))
    for (let i = 0; i <= 5; i += 1) {
      modules[8][i] = (bits >>> (14 - i)) & 1;
      modules[i][8] = (bits >>> i) & 1;
    }
    modules[8][7] = (bits >>> 8) & 1;
    modules[8][8] = (bits >>> 7) & 1;
    modules[7][8] = (bits >>> 6) & 1;

    // Copy 2: bottom-left (bits 14..8) and top-right (bits 7..0)
    for (let i = 0; i < 7; i += 1) modules[size - 1 - i][8] = (bits >>> (14 - i)) & 1;
    for (let i = 0; i < 8; i += 1) modules[8][size - 8 + i] = (bits >>> (7 - i)) & 1;
  }

  function penaltyScore(modules, size) {
    let score = 0;
    const scoreRun = (len) => (len >= 5 ? 3 + (len - 5) : 0);

    for (let r = 0; r < size; r += 1) {
      let runColor = -1;
      let runLen = 0;
      let colColor = -1;
      let colLen = 0;
      for (let c = 0; c < size; c += 1) {
        if (modules[r][c] === runColor) runLen += 1;
        else { score += scoreRun(runLen); runColor = modules[r][c]; runLen = 1; }
        if (modules[c][r] === colColor) colLen += 1;
        else { score += scoreRun(colLen); colColor = modules[c][r]; colLen = 1; }
      }
      score += scoreRun(runLen) + scoreRun(colLen);
    }

    for (let r = 0; r < size - 1; r += 1) {
      for (let c = 0; c < size - 1; c += 1) {
        const v = modules[r][c];
        if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) score += 3;
      }
    }

    let darkCount = 0;
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) darkCount += modules[r][c];
    }
    const pctDiff = Math.abs((darkCount * 100) / (size * size) - 50);
    score += Math.floor(pctDiff / 5) * 10;
    return score;
  }

  function encodeMatrix(text) {
    const bytes = encodePayloadBytes(text);
    const spec = selectVersion(bytes.length);
    const codewords = buildCodewords(bytes, spec);
    const { size, modules, isFunc } = createMatrix(spec[0], spec[4]);
    placeCodewords({ size, modules, isFunc }, codewords);

    let bestMask = 0;
    let bestScore = Infinity;
    let bestModules = null;

    for (let mask = 0; mask < 8; mask += 1) {
      const candidate = modules.map((row) => row.slice());
      for (let r = 0; r < size; r += 1) {
        for (let c = 0; c < size; c += 1) {
          if (!isFunc[r][c] && maskBit(mask, r, c)) candidate[r][c] ^= 1;
        }
      }
      writeFormatBits(candidate, size, spec[1], mask);
      const s = penaltyScore(candidate, size);
      if (s < bestScore) {
        bestScore = s;
        bestMask = mask;
        bestModules = candidate;
      }
    }

    return { version: spec[0], size, modules: bestModules, mask: bestMask, formatLevel: spec[1] };
  }

  function renderSvgElement(text, { quiet = 4, label = 'Student ID QR Code' } = {}) {
    const { size, modules } = encodeMatrix(text);
    const dim = size + quiet * 2;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${dim} ${dim}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
    svg.setAttribute('shape-rendering', 'crispEdges');

    const bg = document.createElementNS(ns, 'rect');
    bg.setAttribute('width', String(dim));
    bg.setAttribute('height', String(dim));
    bg.setAttribute('fill', '#ffffff');
    svg.appendChild(bg);

    let d = '';
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (modules[r][c]) d += `M${c + quiet},${r + quiet}h1v1h-1z`;
      }
    }
    const pathEl = document.createElementNS(ns, 'path');
    pathEl.setAttribute('d', d);
    pathEl.setAttribute('fill', '#0f172a');
    svg.appendChild(pathEl);
    return svg;
  }

  global.SIMSQr = { encodeMatrix, renderSvgElement };
})(window);
