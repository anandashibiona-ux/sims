(function () {
  function getInitialsBadgeText(name) {
    const clean = String(name || 'Team').trim();
    const numMatch = /\b(\d+)\s*$/.exec(clean);
    const words = clean.split(/\s+/).filter(Boolean);
    if (numMatch && words.length >= 2) {
      return `${words[0][0]}${numMatch[1]}`.toUpperCase().slice(0, 3);
    }
    if (words.length >= 2) {
      return `${words[0][0]}${words[1][0]}`.toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase() || 'TM';
  }

  function resolveImagePath(src) {
    if (typeof src !== 'string') return '';
    const trimmed = src.trim();
    if (!trimmed) return '';
    if (/^(https?:)?\//i.test(trimmed)) return trimmed;
    return `/${trimmed.replace(/^\/+/, '')}`;
  }

  function createPartnerNode(partner, index) {
    const item = document.createElement('div');
    item.className = 'team-marquee-item';

    const tile = document.createElement('span');
    tile.className = `team-tile team-tile-c${index % 6}`;

    const initials = document.createElement('span');
    initials.className = 'team-tile-initials';
    initials.textContent = getInitialsBadgeText(partner.name);
    tile.appendChild(initials);

    const imgUrl = resolveImagePath(partner.image);
    if (imgUrl) {
      const img = document.createElement('img');
      img.className = 'team-tile-img hidden';
      img.alt = '';
      img.width = 48;
      img.height = 48;
      img.decoding = 'async';
      img.addEventListener('load', () => {
        if (!img.naturalWidth || !img.naturalHeight) {
          img.remove();
          return;
        }
        img.classList.remove('hidden');
        initials.classList.add('hidden');
      });
      img.addEventListener('error', () => {
        img.remove();
        initials.classList.remove('hidden');
      });
      img.src = imgUrl;
      tile.appendChild(img);
    }

    const nameEl = document.createElement('span');
    nameEl.className = 'team-marquee-name';
    nameEl.textContent = partner.name;

    item.append(tile, nameEl);
    return item;
  }

  function buildTrack(viewport, track, srList, items) {
    const speedPxPerSec = Math.max(15, Number.parseFloat(viewport.dataset.speed) || 60);
    const reduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    while (track.firstChild) track.removeChild(track.firstChild);
    if (srList) {
      while (srList.firstChild) srList.removeChild(srList.firstChild);
      items.forEach((p) => {
        const li = document.createElement('li');
        li.textContent = p.name;
        srList.appendChild(li);
      });
    }

    const firstGroup = document.createElement('div');
    firstGroup.className = 'team-marquee-group';
    items.forEach((p, idx) => firstGroup.appendChild(createPartnerNode(p, idx)));
    track.appendChild(firstGroup);

    if (!reduced) {
      const minGroupWidth = Math.max(viewport.clientWidth || 1200, 900);
      let guard = 0;
      while (firstGroup.scrollWidth < minGroupWidth && guard < 12) {
        items.forEach((p, idx) => firstGroup.appendChild(createPartnerNode(p, idx)));
        guard += 1;
      }

      const secondGroup = firstGroup.cloneNode(true);
      secondGroup.classList.add('team-marquee-dup');
      // Re-attach error fallback cleanly to cloned img nodes
      secondGroup.querySelectorAll('.team-tile').forEach((tile) => {
        const img = tile.querySelector('img');
        const init = tile.querySelector('.team-tile-initials');
        if (img && init) {
          img.addEventListener('load', () => {
            if (!img.naturalWidth || !img.naturalHeight) {
              img.remove();
              return;
            }
            img.classList.remove('hidden');
            init.classList.add('hidden');
          });
          img.addEventListener('error', () => {
            img.remove();
            init.classList.remove('hidden');
          });
        }
      });
      track.appendChild(secondGroup);

      const singleWidth = Math.max(firstGroup.scrollWidth, 320);
      const durationSec = singleWidth / speedPxPerSec;
      track.style.animationDuration = `${durationSec.toFixed(2)}s`;
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const viewport = document.getElementById('teamMarqueeViewport');
    const track = document.getElementById('teamMarqueeTrack');
    const srList = document.getElementById('teamSrList');
    if (!viewport || !track) return;

    let items = [];
    try {
      const res = await fetch('/data/partners.json');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          items = data.filter((p) => p && typeof p.name === 'string' && p.name.trim());
        }
      }
    } catch (_) {
      items = [];
    }

    if (items.length === 0) {
      items = [
        { name: 'Team member 1', image: '' },
        { name: 'Team member 2', image: '' },
        { name: 'Team member 3', image: '' },
      ];
    }

    const render = () => buildTrack(viewport, track, srList, items);
    render();

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(render, 180);
    }, { passive: true });
  });
})();
