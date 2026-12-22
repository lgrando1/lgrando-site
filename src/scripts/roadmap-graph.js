import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
} from 'd3-force';

const FALLBACK_COLORS = {
  paper: '#ffffff',
  cardPaper: '#f3f4f6',
  ink: '#111827',
  mutedInk: '#374151',
  rule: '#e5e7eb',
  pen: '#1d4ed8',
  terracotta: '#b45309',
};

function readThemeColors() {
  if (typeof window === 'undefined' || !document.documentElement) {
    return FALLBACK_COLORS;
  }
  const styles = getComputedStyle(document.documentElement);
  const pick = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;
  return {
    paper: pick('--bg', FALLBACK_COLORS.paper),
    cardPaper: pick('--surface', FALLBACK_COLORS.cardPaper),
    ink: pick('--ink', FALLBACK_COLORS.ink),
    mutedInk: pick('--muted', FALLBACK_COLORS.mutedInk),
    rule: pick('--border', FALLBACK_COLORS.rule),
    pen: pick('--accent', FALLBACK_COLORS.pen),
    terracotta: pick('--highlight', FALLBACK_COLORS.terracotta),
  };
}

const MAX_ITEM_NODES = 280;

/**
 * Mounts an interactive Obsidian-style Canvas force graph for /roadmaps/.
 */
export function createRoadmapGraph({
  canvas,
  tracks,
  allItems,
  onSelectTrack,
  onSelectTag,
  onOpenItem,
  onStatusChange,
  onHoverChange,
}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Precompute valid tags (>= 3 items across the full dataset)
  const tagCounts = new Map();
  const tagCanonical = new Map();
  for (const item of allItems) {
    const seen = new Set();
    for (const raw of item.tags || []) {
      const clean = String(raw || '').trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      tagCounts.set(key, (tagCounts.get(key) || 0) + 1);
      if (!tagCanonical.has(key)) {
        tagCanonical.set(key, clean);
      }
    }
  }

  const validTagKeys = new Set();
  for (const [key, count] of tagCounts.entries()) {
    if (count >= 3) validTagKeys.add(key);
  }

  let width = 800;
  let height = 560;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let nodes = [];
  let links = [];
  let adjacency = new Map();
  let simulation = null;
  let rafId = 0;
  let destroyed = false;
  let active = false;

  // Viewport transform (world -> screen: sx = wx * k + tx)
  let transform = { x: 0, y: 0, k: 1 };
  let hoveredNode = null;
  let currentState = {
    activeTrack: 'all',
    activeTag: '',
    hasFilters: false,
    filteredItems: allItems,
  };

  // Pointer & pinch tracking
  const activePointers = new Map();
  let dragNode = null;
  let isPanning = false;
  let pointerDownPos = { x: 0, y: 0 };
  let panStart = { x: 0, y: 0, tx: 0, ty: 0 };
  let movedEnough = false;
  let pinchStartDist = 0;
  let pinchStartTransform = null;
  let pinchMid = { x: 0, y: 0 };

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    width = rect.width;
    height = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    scheduleDraw();
  }

  function screenToWorld(sx, sy) {
    return {
      x: (sx - transform.x) / transform.k,
      y: (sy - transform.y) / transform.k,
    };
  }

  function getCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  }

  function findNodeAt(sx, sy) {
    const { x, y } = screenToWorld(sx, sy);
    const hitPad = 6 / transform.k;
    for (let i = nodes.length - 1; i >= 0; i -= 1) {
      const n = nodes[i];
      if (typeof n.x !== 'number' || typeof n.y !== 'number') continue;
      const dx = x - n.x;
      const dy = y - n.y;
      const r = n.radius + hitPad;
      if (dx * dx + dy * dy <= r * r) {
        return n;
      }
    }
    return null;
  }

  function buildGraphData(state) {
    currentState = state;
    const { activeTrack, activeTag, hasFilters, filteredItems } = state;
    const showItems = activeTrack !== 'all' || Boolean(activeTag) || hasFilters;

    const nextNodes = [];
    const nextLinks = [];
    const nodeMap = new Map();

    const addNode = (node) => {
      if (!nodeMap.has(node.id)) {
        nodeMap.set(node.id, node);
        nextNodes.push(node);
      }
      return nodeMap.get(node.id);
    };

    const edgeSet = new Map();
    const addEdge = (source, target, kind, weight = 1) => {
      const key = source < target ? `${source}|${target}` : `${target}|${source}`;
      const existing = edgeSet.get(key);
      if (existing) {
        existing.weight += weight;
      } else {
        const edge = { source, target, kind, weight };
        edgeSet.set(key, edge);
        nextLinks.push(edge);
      }
    };

    if (!showItems) {
      // Macro view: 7 Tracks + all Tags (>= 3 items) connected by real co-occurrence
      for (const tr of tracks) {
        addNode({
          id: `track:${tr.index}`,
          kind: 'track',
          trackIndex: String(tr.index),
          label: tr.name,
          count: tr.count,
          radius: Math.max(10, Math.min(16, 6 + Math.sqrt(tr.count) * 0.55)),
        });
      }

      const trackTagWeights = new Map();
      for (const item of allItems) {
        const seen = new Set();
        for (const raw of item.tags || []) {
          const key = String(raw || '').trim().toLowerCase();
          if (!validTagKeys.has(key) || seen.has(key)) continue;
          seen.add(key);
          const pair = `${item.trackIndex}|${key}`;
          trackTagWeights.set(pair, (trackTagWeights.get(pair) || 0) + 1);
        }
      }

      for (const key of validTagKeys) {
        const c = tagCounts.get(key) || 3;
        addNode({
          id: `tag:${key}`,
          kind: 'tag',
          tagKey: key,
          label: tagCanonical.get(key) || key,
          count: c,
          radius: Math.max(4.5, Math.min(10, 3 + Math.sqrt(c) * 0.72)),
        });
      }

      for (const [pair, w] of trackTagWeights.entries()) {
        const [tIdx, key] = pair.split('|');
        addEdge(`track:${tIdx}`, `tag:${key}`, 'track-tag', w);
      }

      return {
        nodes: nextNodes,
        links: nextLinks,
        shownItems: 0,
        totalMatchedItems: allItems.length,
        truncated: false,
      };
    }

    // Focused view: Tracks <-> Tags (>=3) <-> Items
    const itemsToShow = filteredItems.slice(0, MAX_ITEM_NODES);
    const truncated = filteredItems.length > MAX_ITEM_NODES;

    const usedTrackCounts = new Map();
    const usedTagCounts = new Map();

    for (const item of itemsToShow) {
      usedTrackCounts.set(item.trackIndex, (usedTrackCounts.get(item.trackIndex) || 0) + 1);
      const seen = new Set();
      for (const raw of item.tags || []) {
        const key = String(raw || '').trim().toLowerCase();
        if (!validTagKeys.has(key) || seen.has(key)) continue;
        seen.add(key);
        usedTagCounts.set(key, (usedTagCounts.get(key) || 0) + 1);
      }
    }

    for (const [tIdx, c] of usedTrackCounts.entries()) {
      const tr = tracks[tIdx];
      if (!tr) continue;
      addNode({
        id: `track:${tr.index}`,
        kind: 'track',
        trackIndex: String(tr.index),
        label: tr.name,
        count: c,
        radius: Math.max(10, Math.min(16, 7 + Math.sqrt(c) * 0.6)),
      });
    }

    for (const [key, c] of usedTagCounts.entries()) {
      addNode({
        id: `tag:${key}`,
        kind: 'tag',
        tagKey: key,
        label: tagCanonical.get(key) || key,
        count: c,
        radius: Math.max(4.5, Math.min(10, 3.5 + Math.sqrt(c) * 0.75)),
      });
    }

    for (const item of itemsToShow) {
      const itemId = `item:${item.id}`;
      addNode({
        id: itemId,
        kind: 'item',
        itemId: String(item.id),
        date: item.date,
        label: item.title,
        trackName: item.trackName,
        radius: 3.8,
      });

      const trackId = `track:${item.trackIndex}`;
      let connectedViaTag = false;
      const seen = new Set();

      for (const raw of item.tags || []) {
        const key = String(raw || '').trim().toLowerCase();
        if (!validTagKeys.has(key) || seen.has(key)) continue;
        seen.add(key);
        const tagId = `tag:${key}`;
        addEdge(trackId, tagId, 'track-tag', 1);
        addEdge(tagId, itemId, 'tag-item', 1);
        connectedViaTag = true;
      }

      if (!connectedViaTag) {
        addEdge(trackId, itemId, 'track-item', 1);
      }
    }

    return {
      nodes: nextNodes,
      links: nextLinks,
      shownItems: itemsToShow.length,
      totalMatchedItems: filteredItems.length,
      truncated,
    };
  }

  function rebuildAdjacency() {
    adjacency = new Map();
    for (const n of nodes) {
      adjacency.set(n.id, new Set([n.id]));
    }
    for (const l of links) {
      const s = typeof l.source === 'object' ? l.source.id : l.source;
      const t = typeof l.target === 'object' ? l.target.id : l.target;
      adjacency.get(s)?.add(t);
      adjacency.get(t)?.add(s);
    }
  }

  function resetView() {
    transform = { x: width / 2, y: height / 2, k: 1 };
    scheduleDraw();
  }

  function fitToGraph() {
    if (nodes.length === 0 || width < 10 || height < 10) {
      resetView();
      return;
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const n of nodes) {
      if (typeof n.x !== 'number' || typeof n.y !== 'number') continue;
      if (n.x < minX) minX = n.x;
      if (n.x > maxX) maxX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.y > maxY) maxY = n.y;
    }
    if (!Number.isFinite(minX)) {
      resetView();
      return;
    }
    const pad = 64;
    const spanX = Math.max(maxX - minX, 120);
    const spanY = Math.max(maxY - minY, 120);
    const k = Math.max(0.45, Math.min(1.45, Math.min((width - pad * 2) / spanX, (height - pad * 2) / spanY)));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    transform = {
      k,
      x: width / 2 - cx * k,
      y: height / 2 - cy * k,
    };
    scheduleDraw();
  }

  function zoomBy(factor, cx = width / 2, cy = height / 2) {
    const nextK = Math.max(0.35, Math.min(4, transform.k * factor));
    const ratio = nextK / transform.k;
    transform = {
      k: nextK,
      x: cx - (cx - transform.x) * ratio,
      y: cy - (cy - transform.y) * ratio,
    };
    scheduleDraw();
  }

  function update(state) {
    if (destroyed) return;
    resizeCanvas();

    const built = buildGraphData(state);
    nodes = built.nodes;
    links = built.links;
    hoveredNode = null;
    onHoverChange?.(null);

    if (simulation) {
      simulation.stop();
    }

    const isFocused = built.shownItems > 0;

    simulation = forceSimulation(nodes)
      .force(
        'link',
        forceLink(links)
          .id((d) => d.id)
          .distance((d) => {
            if (d.kind === 'track-tag') return isFocused ? 72 : 92;
            if (d.kind === 'tag-item') return 42;
            return 58;
          })
          .strength((d) => (d.kind === 'track-tag' ? 0.35 : 0.6)),
      )
      .force(
        'charge',
        forceManyBody().strength((d) => {
          if (d.kind === 'track') return isFocused ? -320 : -420;
          if (d.kind === 'tag') return isFocused ? -110 : -130;
          return -38;
        }),
      )
      .force('center', forceCenter(0, 0))
      .force('x', forceX(0).strength(0.055))
      .force('y', forceY(0).strength(0.055))
      .force(
        'collide',
        forceCollide().radius((d) => d.radius + (d.kind === 'track' ? 14 : d.kind === 'tag' ? 7 : 3)),
      );

    // Pre-tick synchronously for crisp immediate layout
    simulation.stop();
    const preTicks = isFocused ? 95 : 130;
    for (let i = 0; i < preTicks; i += 1) {
      simulation.tick();
    }

    rebuildAdjacency();
    fitToGraph();

    simulation.on('tick', scheduleDraw);
    if (active) {
      simulation.alpha(0.28).restart();
    }

    const trackCount = nodes.filter((n) => n.kind === 'track').length;
    const tagCount = nodes.filter((n) => n.kind === 'tag').length;
    onStatusChange?.({
      trackCount,
      tagCount,
      shownItems: built.shownItems,
      totalMatchedItems: built.totalMatchedItems,
      truncated: built.truncated,
      isFocused,
    });
  }

  function scheduleDraw() {
    if (destroyed || rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      draw();
    });
  }

  function draw() {
    if (destroyed || !canvas.isConnected) return;
    const COLORS = readThemeColors();

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Theme surface background
    ctx.fillStyle = COLORS.cardPaper;
    ctx.fillRect(0, 0, width, height);

    ctx.translate(transform.x, transform.y);
    ctx.scale(transform.k, transform.k);

    const neighbors = hoveredNode ? adjacency.get(hoveredNode.id) : null;
    const invScale = 1 / transform.k;

    // 1. Draw edges (fine 1px editorial lines)
    for (const l of links) {
      const s = l.source;
      const t = l.target;
      if (typeof s.x !== 'number' || typeof t.x !== 'number') continue;

      const highlighted =
        hoveredNode && (s.id === hoveredNode.id || t.id === hoveredNode.id);

      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(t.x, t.y);

      if (hoveredNode) {
        ctx.globalAlpha = highlighted ? 0.92 : 0.1;
        ctx.strokeStyle = highlighted ? COLORS.pen : COLORS.rule;
        ctx.lineWidth = (highlighted ? 1.35 : 0.85) * invScale;
      } else {
        ctx.globalAlpha = l.kind === 'track-tag' ? 0.72 : 0.55;
        ctx.strokeStyle = COLORS.rule;
        ctx.lineWidth = 1 * invScale;
      }
      ctx.stroke();
    }

    // 2. Draw nodes
    for (const n of nodes) {
      if (typeof n.x !== 'number' || typeof n.y !== 'number') continue;

      const isNeighbor = !neighbors || neighbors.has(n.id);
      const isHovered = hoveredNode && hoveredNode.id === n.id;
      const isSelectedTrack =
        n.kind === 'track' && currentState.activeTrack === n.trackIndex;
      const isSelectedTag =
        n.kind === 'tag' && currentState.activeTag === n.tagKey;

      ctx.globalAlpha = isNeighbor ? 1 : 0.14;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);

      if (n.kind === 'track') {
        ctx.fillStyle = isSelectedTrack ? COLORS.terracotta : COLORS.ink;
        ctx.fill();
        ctx.strokeStyle = isHovered ? COLORS.terracotta : COLORS.paper;
        ctx.lineWidth = (isHovered || isSelectedTrack ? 2 : 1.4) * invScale;
        ctx.stroke();
      } else if (n.kind === 'tag') {
        ctx.fillStyle = isSelectedTag || isHovered ? COLORS.terracotta : COLORS.pen;
        ctx.fill();
        ctx.strokeStyle = COLORS.cardPaper;
        ctx.lineWidth = 1 * invScale;
        ctx.stroke();
      } else {
        ctx.fillStyle = isHovered ? COLORS.terracotta : COLORS.paper;
        ctx.fill();
        ctx.strokeStyle = isHovered ? COLORS.terracotta : COLORS.ink;
        ctx.lineWidth = 1.15 * invScale;
        ctx.stroke();
      }
    }

    // 3. Draw labels (IBM Plex Mono, crisp editorial hierarchy)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    for (const n of nodes) {
      if (typeof n.x !== 'number' || typeof n.y !== 'number') continue;

      const isNeighbor = !neighbors || neighbors.has(n.id);
      const isHovered = hoveredNode && hoveredNode.id === n.id;

      let showLabel = false;
      if (n.kind === 'track') {
        showLabel = true;
      } else if (n.kind === 'tag') {
        showLabel =
          isHovered ||
          (hoveredNode && isNeighbor) ||
          currentState.activeTag === n.tagKey ||
          n.count >= 16 ||
          transform.k >= 1.15;
      } else if (n.kind === 'item') {
        showLabel = isHovered || (transform.k >= 2.2 && isNeighbor);
      }

      if (!showLabel) continue;

      ctx.globalAlpha = isNeighbor ? 1 : 0.14;

      const fontSize = (n.kind === 'track' ? 11.5 : n.kind === 'tag' ? 10 : 9.5) * invScale;
      const weight = n.kind === 'track' || isHovered ? '600' : '400';
      ctx.font = `${weight} ${fontSize}px "IBM Plex Mono", ui-monospace, monospace`;

      let text = n.label;
      if (n.kind === 'item' && text.length > 42 && !isHovered) {
        text = `${text.slice(0, 41)}…`;
      } else if (n.kind === 'item' && text.length > 64) {
        text = `${text.slice(0, 63)}…`;
      }

      const ly = n.y + n.radius + 4 * invScale;
      const metrics = ctx.measureText(text);
      const padX = 3 * invScale;
      const padY = 1.5 * invScale;

      // Subtle paper halo behind text so labels stay crisp over 1px edges
      ctx.fillStyle = COLORS.cardPaper;
      ctx.fillRect(
        n.x - metrics.width / 2 - padX,
        ly - padY,
        metrics.width + padX * 2,
        fontSize + padY * 2,
      );

      ctx.fillStyle =
        isHovered || n.kind === 'track'
          ? COLORS.ink
          : n.kind === 'tag' && currentState.activeTag === n.tagKey
            ? COLORS.terracotta
            : COLORS.mutedInk;
      ctx.fillText(text, n.x, ly);
    }

    ctx.restore();
  }

  // Pointer & touch interactions (pan, drag node, pinch zoom, click, hover)
  function onPointerDown(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    canvas.setPointerCapture(e.pointerId);
    const pt = getCanvasCoords(e.clientX, e.clientY);
    activePointers.set(e.pointerId, pt);

    if (activePointers.size === 2) {
      // Begin pinch-to-zoom
      dragNode = null;
      isPanning = false;
      const pts = Array.from(activePointers.values());
      pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      pinchMid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      pinchStartTransform = { ...transform };
      return;
    }

    movedEnough = false;
    pointerDownPos = pt;
    const hit = findNodeAt(pt.x, pt.y);

    if (hit) {
      dragNode = hit;
      hit.fx = hit.x;
      hit.fy = hit.y;
    } else {
      isPanning = true;
      panStart = { x: pt.x, y: pt.y, tx: transform.x, ty: transform.y };
      canvas.style.cursor = 'grabbing';
    }
  }

  function onPointerMove(e) {
    const pt = getCanvasCoords(e.clientX, e.clientY);
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, pt);
    }

    if (activePointers.size === 2 && pinchStartTransform) {
      const pts = Array.from(activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      const scaleRatio = dist / pinchStartDist;
      const nextK = Math.max(0.35, Math.min(4, pinchStartTransform.k * scaleRatio));
      const actualRatio = nextK / pinchStartTransform.k;
      transform = {
        k: nextK,
        x: mid.x - (pinchMid.x - pinchStartTransform.x) * actualRatio,
        y: mid.y - (pinchMid.y - pinchStartTransform.y) * actualRatio,
      };
      scheduleDraw();
      return;
    }

    if (dragNode) {
      const dist = Math.hypot(pt.x - pointerDownPos.x, pt.y - pointerDownPos.y);
      if (dist > 4) {
        movedEnough = true;
        if (simulation && simulation.alpha() < 0.15) {
          simulation.alphaTarget(0.22).restart();
        }
      }
      const w = screenToWorld(pt.x, pt.y);
      dragNode.fx = w.x;
      dragNode.fy = w.y;
      scheduleDraw();
      return;
    }

    if (isPanning) {
      const dx = pt.x - panStart.x;
      const dy = pt.y - panStart.y;
      if (Math.hypot(dx, dy) > 3) movedEnough = true;
      transform.x = panStart.tx + dx;
      transform.y = panStart.ty + dy;
      scheduleDraw();
      return;
    }

    // Hover detection (Obsidian neighbor highlight)
    if (e.pointerType === 'mouse') {
      const hit = findNodeAt(pt.x, pt.y);
      if (hit !== hoveredNode) {
        hoveredNode = hit;
        canvas.style.cursor = hit ? 'pointer' : 'grab';
        onHoverChange?.(hit);
        scheduleDraw();
      }
    }
  }

  function onPointerUp(e) {
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    activePointers.delete(e.pointerId);

    if (activePointers.size < 2) {
      pinchStartTransform = null;
    }

    if (dragNode) {
      const clicked = !movedEnough ? dragNode : null;
      dragNode.fx = null;
      dragNode.fy = null;
      dragNode = null;
      if (simulation) simulation.alphaTarget(0);

      if (clicked) {
        if (clicked.kind === 'track') {
          onSelectTrack?.(clicked.trackIndex, clicked.label);
        } else if (clicked.kind === 'tag') {
          onSelectTag?.(clicked.tagKey, clicked.label);
        } else if (clicked.kind === 'item') {
          onOpenItem?.(clicked.itemId);
        }
      }
    }

    if (isPanning) {
      isPanning = false;
      canvas.style.cursor = hoveredNode ? 'pointer' : 'grab';
    }
  }

  function onPointerLeave() {
    if (!dragNode && !isPanning && hoveredNode) {
      hoveredNode = null;
      onHoverChange?.(null);
      scheduleDraw();
    }
  }

  function onWheel(e) {
    e.preventDefault();
    const pt = getCanvasCoords(e.clientX, e.clientY);
    const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
    zoomBy(factor, pt.x, pt.y);
  }

  canvas.style.cursor = 'grab';
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  const resizeObserver = new ResizeObserver(() => {
    if (active) resizeCanvas();
  });
  resizeObserver.observe(canvas);

  return {
    activate(state) {
      active = true;
      update(state);
    },
    update(state) {
      if (!active) return;
      update(state);
    },
    pause() {
      active = false;
      if (simulation) simulation.stop();
    },
    zoomIn() {
      zoomBy(1.25);
    },
    zoomOut() {
      zoomBy(1 / 1.25);
    },
    fit: fitToGraph,
    redraw() {
      if (active) scheduleDraw();
    },
    destroy() {
      destroyed = true;
      active = false;
      if (simulation) simulation.stop();
      if (rafId) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('wheel', onWheel);
    },
  };
}
