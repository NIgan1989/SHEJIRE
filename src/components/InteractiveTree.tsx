import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { ShejireData, UserProfile } from '../types';

interface InteractiveTreeProps {
  user: UserProfile;
  lang: 'kaz' | 'rus' | 'eng';
  t: (kaz: string, rus: string) => string;
  allShejires: ShejireData[];
  currentUserId?: string;
}

type ViewMode = 'only7' | 'common';

type GraphNodeKind = 'me' | 'person' | 'ancestor' | 'common_ancestor' | 'placeholder';

type GraphNode = {
  id: string;
  kind: GraphNodeKind;
  label: string;
  scopeId: string;
  generation?: number;
  personId?: string;
  sharedDescendantCount?: number;
};

type GraphEdge = {
  id: string;
  kind: 'lineage';
  source: string;
  target: string;
};

type GraphBuild = {
  nodes: GraphNode[];
  edges: GraphEdge[];
  nodeById: Map<string, GraphNode>;
  focusPersonId: string;
  focusChainIds: string[];
};

const normalizeName = (value: string) => value.trim().toLowerCase();

const getScopeId = (zhuzId?: string, tribeId?: string, clanName?: string) => {
  const z = zhuzId ? normalizeName(zhuzId) : 'unknown';
  const t = tribeId ? normalizeName(tribeId) : 'unknown';
  const c = clanName ? normalizeName(clanName) : 'unknown';
  return `${z}:${t}:${c}`;
};

const safeAncestors7 = (arr: string[] | undefined | null) => {
  if (!Array.isArray(arr)) return Array(7).fill('');
  const slice = arr.slice(0, 7);
  return Array.from({ length: 7 }).map((_, i) => String(slice[i] || ''));
};

const personNodeId = (personId: string) => `p:${personId}`;

export default function InteractiveTree({ user, lang, t, allShejires, currentUserId }: InteractiveTreeProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const posRef = useRef<Map<string, { x: number; y: number }> | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>('only7');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [focusPersonId, setFocusPersonId] = useState<string>(() => user.id);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    setFocusPersonId(user.id);
  }, [user.id]);

  useEffect(() => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    const update = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const graph = useMemo<GraphBuild>(() => {
    const nodes = new Map<string, GraphNode>();
    const edges: GraphEdge[] = [];
    const ancestorToPersons = new Map<string, Set<string>>();

    const addNode = (n: GraphNode) => {
      if (!nodes.has(n.id)) nodes.set(n.id, n);
    };

    const addEdge = (source: string, target: string) => {
      edges.push({ id: `e:${source}->${target}`, kind: 'lineage', source, target });
    };

    const me = {
      id: user.id,
      name: user.name || t('Пайдаланушы', 'Пользователь'),
      kind: 'me' as const,
      scopeId: getScopeId(user.zhuzId, user.tribeId, user.clanName),
      zhuzId: user.zhuzId,
      tribeId: user.tribeId,
      clanName: user.clanName,
      ancestors: safeAncestors7(Array.from({ length: 7 }).map((_, i) => user.jetiAta?.[i]?.name || ''))
    };

    const focus = focusPersonId || user.id;
    const focusData = focus === user.id
      ? me
      : (() => {
          const found = allShejires.find((s) => (s.userId && s.userId === focus) || (s.id && s.id === focus));
          if (!found) return me;
          return {
            id: found.userId || found.id || focus,
            name: found.userName || found.userId || t('Пайдаланушы', 'Пользователь'),
            kind: 'person' as const,
            scopeId: getScopeId(found.zhuzId, found.tribeId, found.clanName),
            zhuzId: found.zhuzId,
            tribeId: found.tribeId,
            clanName: found.clanName,
            ancestors: safeAncestors7(found.ancestors)
          };
        })();

    const scopeKnown = Boolean(focusData.zhuzId && focusData.tribeId && focusData.clanName);

    const scopeCandidates = scopeKnown
      ? allShejires.filter((s) => getScopeId(s.zhuzId, s.tribeId, s.clanName) === focusData.scopeId)
      : [];

    const overlaps = (s: ShejireData) => {
      const a = safeAncestors7(s.ancestors);
      for (let i = 0; i < 7; i++) {
        const an = normalizeName(a[i] || '');
        const fn = normalizeName(focusData.ancestors[i] || '');
        if (an && fn && an === fn) return true;
      }
      return false;
    };

    const people: typeof focusData[] = [me];
    if (focusData.id !== me.id) people.push(focusData);

    if (viewMode === 'common' && scopeKnown) {
      for (const s of scopeCandidates) {
        const pid = s.userId || s.id;
        if (!pid || pid === focusData.id) continue;
        if (!overlaps(s)) continue;
        people.push({
          id: pid,
          name: s.userName || pid,
          kind: 'person',
          scopeId: getScopeId(s.zhuzId, s.tribeId, s.clanName),
          zhuzId: s.zhuzId,
          tribeId: s.tribeId,
          clanName: s.clanName,
          ancestors: safeAncestors7(s.ancestors)
        });
      }
    }

    const ensurePersonNode = (p: (typeof people)[number]) => {
      const pid = personNodeId(p.id);
      addNode({ id: pid, kind: p.kind === 'me' ? 'me' : 'person', label: p.name, scopeId: p.scopeId, personId: p.id });
      return pid;
    };

    const ensureAncestorNode = (p: (typeof people)[number], generation: number, rawName: string) => {
      const name = String(rawName || '').trim();
      if (!name) {
        const phId = `ph:${p.id}:${generation}`;
        addNode({ id: phId, kind: 'placeholder', label: t('Белгісіз', 'Неизвестно'), scopeId: p.scopeId, generation, personId: p.id });
        return phId;
      }
      const id = `a:${p.scopeId}:${generation}:${normalizeName(name)}`;
      addNode({ id, kind: 'ancestor', label: name, scopeId: p.scopeId, generation });
      return id;
    };

    const buildChain = (p: (typeof people)[number]) => {
      const pNodeId = ensurePersonNode(p);
      const chain: string[] = [];
      for (let gen = 1; gen <= 7; gen++) {
        const aId = ensureAncestorNode(p, gen, p.ancestors[gen - 1] || '');
        chain.push(aId);
        const set = ancestorToPersons.get(aId) || new Set<string>();
        set.add(p.id);
        ancestorToPersons.set(aId, set);
      }
      for (let gen = 7; gen >= 2; gen--) {
        addEdge(chain[gen - 1], chain[gen - 2]);
      }
      addEdge(chain[0], pNodeId);
      return { pNodeId, chain };
    };

    const focusBuilt = buildChain(focusData);
    if (viewMode === 'common') {
      for (const p of people) {
        if (p.id === focusData.id) continue;
        buildChain(p);
      }
    }

    for (const [ancestorId, personSet] of ancestorToPersons.entries()) {
      if (personSet.size < 2) continue;
      const n = nodes.get(ancestorId);
      if (!n) continue;
      if (n.kind === 'ancestor') {
        nodes.set(ancestorId, { ...n, kind: 'common_ancestor', sharedDescendantCount: personSet.size });
      }
    }

    const finalNodes = Array.from(nodes.values());
    const nodeById = new Map<string, GraphNode>();
    for (const n of finalNodes) nodeById.set(n.id, n);

    return {
      nodes: finalNodes,
      edges,
      nodeById,
      focusPersonId: focusData.id,
      focusChainIds: [focusBuilt.pNodeId, ...focusBuilt.chain]
    };
  }, [allShejires, focusPersonId, t, user, viewMode]);

  useEffect(() => {
    const focusId = personNodeId(graph.focusPersonId);
    if (!selectedNodeId || !graph.nodeById.has(selectedNodeId)) {
      setSelectedNodeId(focusId);
      return;
    }
  }, [graph.focusPersonId, graph.nodeById, selectedNodeId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedNodeId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!svgRef.current) return;
    if (!size.width || !size.height) return;

    const width = size.width;
    const height = size.height;
    const margin = { top: 86, right: 24, bottom: 26, left: 24 };
    const xCenter = width / 2;

    d3.select(svgRef.current).selectAll('*').remove();
    const svg = d3.select(svgRef.current).attr('width', width).attr('height', height);
    const g = svg.append('g');

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.35, 2.75])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    zoomRef.current = zoom;
    svg.call(zoom as any);
    svg.on('dblclick.zoom', null);
    svg.on('click', () => setSelectedNodeId(null));

    const levels = [7, 6, 5, 4, 3, 2, 1, 0];
    const yTop = margin.top;
    const yBottom = height - margin.bottom;
    const yStep = (yBottom - yTop) / (levels.length - 1);
    const yOf = (level: number) => yTop + (7 - level) * yStep;

    const levelOf = (n: GraphNode) => {
      if (n.kind === 'me' || n.kind === 'person') return 0;
      if (typeof n.generation === 'number') return n.generation;
      return 0;
    };

    const nodesByLevel = new Map<number, GraphNode[]>();
    for (const n of graph.nodes) {
      const level = levelOf(n);
      const arr = nodesByLevel.get(level) || [];
      arr.push(n);
      nodesByLevel.set(level, arr);
    }

    const pos = new Map<string, { x: number; y: number }>();
    const focusChain = new Set<string>(graph.focusChainIds);

    for (const level of levels) {
      const ns = (nodesByLevel.get(level) || []).slice();
      ns.sort((a, b) => a.label.localeCompare(b.label, 'ru'));

      const chainNode = ns.find((n) => focusChain.has(n.id));
      const others = ns.filter((n) => n.id !== chainNode?.id);
      const maxK = Math.ceil(others.length / 2);

      const usableLeft = xCenter - margin.left;
      const usableRight = width - margin.right - xCenter;
      const gap = Math.max(28, Math.min(220, usableLeft / (maxK + 1), usableRight / (maxK + 1)));

      if (chainNode) {
        pos.set(chainNode.id, { x: xCenter, y: yOf(level) });
      }

      for (let i = 0; i < others.length; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const k = Math.floor(i / 2) + 1;
        const x = Math.min(width - margin.right, Math.max(margin.left, xCenter + side * k * gap));
        pos.set(others[i].id, { x, y: yOf(level) });
      }
    }

    posRef.current = pos;

    const linkGroup = g.append('g').attr('class', 'links');
    const nodeGroup = g.append('g').attr('class', 'nodes');

    linkGroup
      .selectAll('path')
      .data(graph.edges)
      .join('path')
      .attr('d', (e: GraphEdge) => {
        const s = pos.get(e.source);
        const tpos = pos.get(e.target);
        if (!s || !tpos) return '';
        const midY = (s.y + tpos.y) / 2;
        return `M${s.x},${s.y} C${s.x},${midY} ${tpos.x},${midY} ${tpos.x},${tpos.y}`;
      })
      .attr('fill', 'none')
      .attr('stroke', (e: GraphEdge) => {
        const target = graph.nodeById.get(e.target);
        if (target?.kind === 'person') return 'rgba(59,130,246,0.35)';
        if (target?.kind === 'me') return 'rgba(200,168,75,0.55)';
        return 'rgba(200,168,75,0.22)';
      })
      .attr('stroke-width', (e: GraphEdge) => {
        const target = graph.nodeById.get(e.target);
        if (target?.kind === 'me') return 2.5;
        if (target?.kind === 'person') return 1.8;
        return 1.2;
      })
      .attr('stroke-dasharray', (e: GraphEdge) => {
        const target = graph.nodeById.get(e.target);
        return target?.kind === 'person' ? '4,4' : 'none';
      })
      .attr('stroke-linecap', 'round');

    const nodeSel = nodeGroup
      .selectAll('g')
      .data(graph.nodes)
      .join('g')
      .attr('transform', (n: GraphNode) => {
        const p = pos.get(n.id) || { x: xCenter, y: yBottom };
        return `translate(${p.x},${p.y})`;
      })
      .style('cursor', 'pointer')
      .on('click', (event: any, n: GraphNode) => {
        event.stopPropagation();
        setSelectedNodeId(n.id);
        if ((n.kind === 'me' || n.kind === 'person') && n.personId) {
          setFocusPersonId(n.personId);
        }
      })
      .on('dblclick', (event: any, n: GraphNode) => {
        event.stopPropagation();
        if (!svgRef.current || !zoomRef.current) return;
        const p = pos.get(n.id);
        if (!p) return;
        const current = d3.zoomTransform(svgRef.current);
        const k = Math.max(0.6, Math.min(2.2, current.k));
        const tx = width / 2 - p.x * k;
        const ty = height / 2 - p.y * k;
        const next = d3.zoomIdentity.translate(tx, ty).scale(k);
        svg.transition().duration(260).call(zoomRef.current.transform as any, next);
      });

    const nodeRadius = (n: GraphNode) => {
      if (n.kind === 'me') return 12;
      if (n.kind === 'person') return 9;
      if (n.kind === 'common_ancestor') return 8;
      return 7;
    };

    const nodeFill = (n: GraphNode) => {
      if (n.kind === 'me') return '#C8A84B';
      if (n.kind === 'person') return '#3B82F6';
      if (n.kind === 'placeholder') return 'transparent';
      return '#151921';
    };

    const nodeStroke = (n: GraphNode) => {
      if (n.kind === 'me') return '#ffffff';
      if (n.kind === 'person') return 'rgba(255,255,255,0.25)';
      if (n.kind === 'placeholder') return 'rgba(255,255,255,0.18)';
      return '#C8A84B';
    };

    const nodeStrokeWidth = (n: GraphNode) => {
      if (n.id === selectedNodeId) return 3;
      if (n.kind === 'me') return 2.5;
      if (n.kind === 'common_ancestor') return 2.2;
      return 1.4;
    };

    nodeSel
      .append('circle')
      .attr('r', (n: GraphNode) => nodeRadius(n))
      .attr('fill', (n: GraphNode) => nodeFill(n))
      .attr('stroke', (n: GraphNode) => nodeStroke(n))
      .attr('stroke-width', (n: GraphNode) => nodeStrokeWidth(n))
      .attr('stroke-dasharray', (n: GraphNode) => (n.kind === 'placeholder' ? '4,4' : 'none'))
      .style('filter', (n: GraphNode) => (n.id === selectedNodeId || n.kind === 'me' ? 'drop-shadow(0 0 10px rgba(200,168,75,0.35))' : 'none'));

    nodeSel
      .filter((n: GraphNode) => n.kind === 'common_ancestor')
      .append('circle')
      .attr('r', (n: GraphNode) => nodeRadius(n) + 6)
      .attr('fill', 'none')
      .attr('stroke', 'rgba(200,168,75,0.25)')
      .attr('stroke-width', 1.2);

    nodeSel
      .append('text')
      .text((n: GraphNode) => n.label)
      .attr('dy', '0.31em')
      .attr('x', (n: GraphNode) => {
        const p = pos.get(n.id);
        if (!p) return 14;
        return p.x >= xCenter ? 14 : -14;
      })
      .attr('text-anchor', (n: GraphNode) => {
        const p = pos.get(n.id);
        if (!p) return 'start';
        return p.x >= xCenter ? 'start' : 'end';
      })
      .attr('fill', (n: GraphNode) => (n.kind === 'me' ? '#C8A84B' : 'rgba(255,255,255,0.9)'))
      .attr('font-size', (n: GraphNode) => (n.kind === 'me' ? '13px' : '11px'))
      .attr('font-weight', (n: GraphNode) => (n.kind === 'me' ? 'bold' : 'normal'))
      .attr('font-family', 'serif')
      .style('pointer-events', 'none')
      .clone(true)
      .lower()
      .attr('stroke', 'rgba(0,0,0,0.8)')
      .attr('stroke-width', 4);

    svg.call(zoom.transform as any, d3.zoomIdentity);
  }, [graph, selectedNodeId, size.height, size.width, t, user]);

  const selectedNode = selectedNodeId ? graph.nodeById.get(selectedNodeId) : null;

  const zoomBy = (factor: number) => {
    if (!svgRef.current || !zoomRef.current) return;
    d3.select(svgRef.current).transition().duration(180).call(zoomRef.current.scaleBy as any, factor);
  };

  const resetZoom = () => {
    if (!svgRef.current || !zoomRef.current) return;
    d3.select(svgRef.current).transition().duration(200).call(zoomRef.current.transform as any, d3.zoomIdentity);
  };

  const centerOnNode = (nodeId: string) => {
    if (!svgRef.current || !zoomRef.current) return;
    const pos = posRef.current;
    if (!pos) return;
    const p = pos.get(nodeId);
    if (!p) return;
    const width = size.width;
    const height = size.height;
    const current = d3.zoomTransform(svgRef.current);
    const k = current.k;
    const tx = width / 2 - p.x * k;
    const ty = height / 2 - p.y * k;
    const next = d3.zoomIdentity.translate(tx, ty).scale(k);
    d3.select(svgRef.current).transition().duration(220).call(zoomRef.current.transform as any, next);
  };

  return (
    <div ref={containerRef} className="w-full h-[600px] bg-[#0A0A0A] rounded-2xl border border-white/10 overflow-hidden relative">
      <div className="absolute top-4 left-4 right-4 z-20 flex items-start justify-between gap-4">
        <div className="bg-black/50 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10">
          <h3 className="text-[#C8A84B] font-serif font-bold">{t("Менің Шежірем", "Моя родословная")}</h3>
          <p className="text-xs text-white/60">{t("Туыстық байланыстар мен ортақ аталар", "Родственные связи и общие предки")}</p>
        </div>
        <div className="bg-white/5 p-1 rounded-xl flex gap-1 border border-white/10">
          <button
            onClick={() => setViewMode('only7')}
            className={viewMode === 'only7'
              ? 'px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest bg-[#C8A84B] text-black'
              : 'px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest text-white/60 hover:text-white'}
          >
            {t('Тек 7 ата', 'Только 7 предков')}
          </button>
          <button
            onClick={() => setViewMode('common')}
            className={viewMode === 'common'
              ? 'px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest bg-[#C8A84B] text-black'
              : 'px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest text-white/60 hover:text-white'}
          >
            {t('7 + ортақ', '7 + общие')}
          </button>
        </div>
      </div>

      <div className="absolute bottom-4 left-4 z-20 flex flex-col gap-2 bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl px-3 py-2">
        <div className="flex items-center gap-2 text-[10px] text-white/60">
          <div className="w-3 h-3 rounded-full bg-[#C8A84B]" />
          <span>{t("Мен", "Я")}</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-white/60">
          <div className="w-3 h-3 rounded-full bg-[#3B82F6]" />
          <span>{t("Басқа қолданушылар", "Другие пользователи")}</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-white/60">
          <div className="w-3 h-3 rounded-full bg-[#151921] border border-[#C8A84B]" />
          <span>{t("Ортақ аталар", "Общие предки")}</span>
        </div>
      </div>

      <div className="absolute bottom-4 right-4 z-20 flex flex-col gap-2 bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-2">
        <button onClick={() => zoomBy(1.2)} className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 text-white/70 hover:text-white hover:border-white/20 transition-colors">+</button>
        <button onClick={() => zoomBy(1 / 1.2)} className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 text-white/70 hover:text-white hover:border-white/20 transition-colors">-</button>
        <button onClick={resetZoom} className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 text-white/70 hover:text-white hover:border-white/20 transition-colors">⟲</button>
      </div>

      {selectedNode && (
        <div className="absolute top-0 right-0 h-full w-[320px] z-30 bg-[#0B0F17]/90 backdrop-blur-xl border-l border-white/10">
          <div className="p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="text-[10px] uppercase tracking-[0.3em] text-white/40 font-black">
                  {selectedNode.kind === 'me'
                    ? t('Мен', 'Я')
                    : selectedNode.kind === 'person'
                      ? t('Адам', 'Персона')
                      : selectedNode.kind === 'common_ancestor'
                        ? t('Ортақ ата', 'Общий предок')
                        : selectedNode.kind === 'ancestor'
                          ? t('Ата', 'Предок')
                          : t('Белгісіз', 'Неизвестно')}
                </div>
                <div className="text-lg font-serif font-black text-[#F0ECD8] leading-tight">{selectedNode.label}</div>
                {typeof selectedNode.generation === 'number' && (
                  <div className="text-xs text-white/40">{t('Ұрпақ', 'Поколение')}: {selectedNode.generation}</div>
                )}
                {typeof selectedNode.sharedDescendantCount === 'number' && selectedNode.sharedDescendantCount >= 2 && (
                  <div className="text-xs text-white/40">{t('Байланыстар', 'Связей')}: {selectedNode.sharedDescendantCount}</div>
                )}
              </div>
              <button
                onClick={() => setSelectedNodeId(null)}
                className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 text-white/50 hover:text-white hover:border-white/20 transition-colors"
                aria-label={t('Жабу', 'Закрыть')}
              >
                ×
              </button>
            </div>

            <div className="space-y-2">
              <button
                onClick={() => centerOnNode(selectedNode.id)}
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white/70 hover:text-white hover:border-white/20 transition-colors text-xs font-black uppercase tracking-widest"
              >
                {t('Ортаға', 'Центрировать')}
              </button>
              <button
                onClick={() => setViewMode('only7')}
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white/70 hover:text-white hover:border-white/20 transition-colors text-xs font-black uppercase tracking-widest"
              >
                {t('Тек 7 ата', 'Только 7 предков')}
              </button>
              <button
                onClick={() => setViewMode('common')}
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white/70 hover:text-white hover:border-white/20 transition-colors text-xs font-black uppercase tracking-widest"
              >
                {t('7 + ортақ', '7 + общие')}
              </button>
            </div>
          </div>
        </div>
      )}

      <svg ref={svgRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
    </div>
  );
}
