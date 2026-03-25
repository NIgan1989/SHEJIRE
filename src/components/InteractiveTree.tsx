import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import * as d3 from 'd3';
import { ShejireData, UserProfile, Zhuz } from '../types';
import { SHEJIRE_DB } from '../constants';

interface InteractiveTreeProps {
  user: UserProfile;
  lang: 'kaz' | 'rus' | 'eng';
  t: (kaz: string, rus: string) => string;
  allShejires: ShejireData[];
  currentUserId?: string;
  compact?: boolean;
}

type ViewMode = 'only7' | 'common' | 'friends';

interface TreeNode {
  id: string;
  label: string;
  level: 'root' | 'zhuz' | 'tribe' | 'clan' | 'subclan' | 'ancestor' | 'person';
  color: string;
  isUserPath: boolean;
  isFriendPath?: boolean;
  children?: TreeNode[];
  _collapsed?: boolean;
}

const L = (lang: string, kaz: string, rus: string) => lang === 'rus' ? rus : kaz;

export default function InteractiveTree({ user, lang, t, allShejires, currentUserId, compact = false }: InteractiveTreeProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const gRef = useRef<d3.Selection<SVGGElement, unknown, null, undefined> | null>(null);
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>('only7');
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const [size, setSize] = useState({ width: 0, height: 0 });

  // Resize observer
  useEffect(() => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    const update = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const toggleCollapse = useCallback((nodeId: string) => {
    setCollapsedIds(prev => {
      const next = new Set(prev);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return next;
    });
  }, []);

  // Build the full tree from SHEJIRE_DB with user path highlighted
  const treeData = useMemo<TreeNode>(() => {
    const userZhuz = (user.zhuzId || '').toLowerCase();
    const userTribe = (user.tribeId || '').toLowerCase();
    const userClan = (user.clanName || '').toLowerCase();

    const friendIds = new Set([
      ...(user.following || []),
      ...(user.followers || []),
      ...(user.relatives || []),
    ]);

    // Find friends' zhuz/tribe/clan
    const friendPaths = new Set<string>();
    for (const s of allShejires) {
      const pid = s.userId || s.id || '';
      if (friendIds.has(pid) && pid !== user.id) {
        const z = (s.zhuzId || '').toLowerCase();
        const tr = (s.tribeId || '').toLowerCase();
        const cl = (s.clanName || '').toLowerCase();
        if (z) friendPaths.add(`zhuz:${z}`);
        if (z && tr) friendPaths.add(`tribe:${z}:${tr}`);
        if (z && tr && cl) friendPaths.add(`clan:${z}:${tr}:${cl}`);
      }
    }

    const buildSubclans = (items: any[], zhuzId: string, tribeId: string, parentClan: string, zhuzColor: string, depth: number): TreeNode[] => {
      if (!items || depth > 4) return [];
      return items.map((sc: any) => {
        const name = typeof sc === 'string' ? sc : L(lang, sc.name_kaz, sc.name_rus);
        const scId = `subclan:${zhuzId}:${tribeId}:${parentClan}:${name}:${depth}`;
        const isUser = userClan === name.toLowerCase() || userClan === parentClan.toLowerCase();
        const isFriend = friendPaths.has(`clan:${zhuzId}:${tribeId}:${name.toLowerCase()}`);
        const subItems = typeof sc === 'string' ? undefined : sc.subclans;
        return {
          id: scId,
          label: name,
          level: 'subclan' as const,
          color: isUser ? '#C8A84B' : isFriend && viewMode === 'friends' ? '#4A7ACA' : zhuzColor,
          isUserPath: isUser,
          isFriendPath: isFriend,
          children: subItems ? buildSubclans(subItems, zhuzId, tribeId, name, zhuzColor, depth + 1) : undefined,
        };
      });
    };

    const zhuzChildren: TreeNode[] = SHEJIRE_DB.map((zhuz: Zhuz) => {
      const zId = zhuz.id.toLowerCase();
      const isUserZhuz = zId === userZhuz;
      const isFriendZhuz = friendPaths.has(`zhuz:${zId}`);
      const zhuzColor = zhuz.color || '#666';

      const tribeChildren: TreeNode[] = zhuz.tribes.map((tribe: any) => {
        const tId = tribe.id?.toLowerCase() || '';
        const isUserTribe = isUserZhuz && tId === userTribe;
        const isFriendTribe = friendPaths.has(`tribe:${zId}:${tId}`);

        // Clans come from tribe.clans or tribe.subtribes
        const clanItems = tribe.clans || tribe.subtribes || [];
        const clanChildren: TreeNode[] = clanItems.map((clan: any) => {
          const cName = typeof clan === 'string' ? clan : L(lang, clan.name_kaz, clan.name_rus);
          const cId = `clan:${zId}:${tId}:${cName}`;
          const isUserClan = isUserTribe && userClan === cName.toLowerCase();
          const isFriendClan = friendPaths.has(`clan:${zId}:${tId}:${cName.toLowerCase()}`);
          const subclans = typeof clan === 'string' ? undefined : clan.subclans;

          let children: TreeNode[] | undefined;
          if (subclans) {
            children = buildSubclans(subclans, zId, tId, cName, zhuzColor, 1);
          }

          // If this is the user's clan and viewMode is 'only7', add ancestors as children
          if (isUserClan && user.jetiAta?.length) {
            const ancestorNodes: TreeNode[] = [];
            const ancestors = [...user.jetiAta].sort((a, b) => b.level - a.level);
            let current: TreeNode | null = null;
            for (const anc of ancestors) {
              if (!anc.name) continue;
              const node: TreeNode = {
                id: `ancestor:${anc.level}:${anc.name}`,
                label: anc.name,
                level: 'ancestor',
                color: '#C8A84B',
                isUserPath: true,
                children: current ? [current] : undefined,
              };
              current = node;
            }
            // Add "Me" node at the bottom
            const meNode: TreeNode = {
              id: 'person:me',
              label: user.name || t('Мен', 'Я'),
              level: 'person',
              color: '#C8A84B',
              isUserPath: true,
            };
            if (current) {
              // Find the deepest node and add meNode
              let deepest = current;
              while (deepest.children?.length) deepest = deepest.children[0];
              deepest.children = [meNode];
              // Append ancestor chain to children
              children = [...(children || []), current];
            } else {
              children = [...(children || []), meNode];
            }
          }

          return {
            id: cId,
            label: cName,
            level: 'clan' as const,
            color: isUserClan ? '#C8A84B' : isFriendClan && viewMode === 'friends' ? '#4A7ACA' : zhuzColor,
            isUserPath: isUserClan,
            isFriendPath: isFriendClan,
            children,
          };
        });

        return {
          id: `tribe:${zId}:${tId}`,
          label: L(lang, tribe.name_kaz, tribe.name_rus),
          level: 'tribe' as const,
          color: isUserTribe ? '#C8A84B' : isFriendTribe && viewMode === 'friends' ? '#4A7ACA' : zhuzColor,
          isUserPath: isUserTribe,
          isFriendPath: isFriendTribe,
          children: clanChildren,
        };
      });

      return {
        id: `zhuz:${zId}`,
        label: L(lang, zhuz.name_kaz, zhuz.name_rus),
        level: 'zhuz' as const,
        color: isUserZhuz ? '#C8A84B' : isFriendZhuz && viewMode === 'friends' ? '#4A7ACA' : zhuzColor,
        isUserPath: isUserZhuz,
        isFriendPath: isFriendZhuz,
        children: tribeChildren,
      };
    });

    return {
      id: 'root',
      label: t('Алаш', 'Алаш'),
      level: 'root',
      color: '#C8A84B',
      isUserPath: true,
      children: zhuzChildren,
    };
  }, [user, lang, t, allShejires, viewMode]);

  // Apply collapse filter
  const filteredTree = useMemo(() => {
    const filter = (node: TreeNode): TreeNode => {
      if (collapsedIds.has(node.id)) {
        return { ...node, children: undefined, _collapsed: true };
      }
      return {
        ...node,
        _collapsed: false,
        children: node.children?.map(filter),
      };
    };
    return filter(treeData);
  }, [treeData, collapsedIds]);

  // Render D3 tree — stable, no animations
  useEffect(() => {
    if (!svgRef.current || !size.width || !size.height) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();
    svg.attr('width', size.width).attr('height', size.height);

    const g = svg.append('g');
    gRef.current = g;

    // Zoom
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => g.attr('transform', event.transform));
    zoomRef.current = zoom;
    svg.call(zoom as any).on('dblclick.zoom', null);

    // Build hierarchy
    const root = d3.hierarchy<TreeNode>(filteredTree, d => d.children);

    // Vertical tree layout (top-down)
    const nodeW = compact ? 90 : 130;
    const nodeH = compact ? 28 : 34;
    const hSpacing = compact ? nodeW + 10 : nodeW + 20;
    const vSpacing = compact ? 80 : 120;

    const treeLayout = d3.tree<TreeNode>()
      .nodeSize([hSpacing, vSpacing])
      .separation((a, b) => {
        if (a.parent === b.parent) return 1.1;
        return 1.4;
      });

    treeLayout(root);

    // Compute bounds
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    root.each((d: any) => {
      if (d.x < minX) minX = d.x;
      if (d.x > maxX) maxX = d.x;
      if (d.y < minY) minY = d.y;
      if (d.y > maxY) maxY = d.y;
    });

    const treeW = maxX - minX + nodeW * 2;
    const treeH = maxY - minY + nodeH * 2;

    // Defs
    const defs = svg.append('defs');
    const glow = defs.append('filter').attr('id', 'glow-gold').attr('x', '-50%').attr('y', '-50%').attr('width', '200%').attr('height', '200%');
    glow.append('feGaussianBlur').attr('stdDeviation', '3').attr('result', 'blur');
    const merge = glow.append('feMerge');
    merge.append('feMergeNode').attr('in', 'blur');
    merge.append('feMergeNode').attr('in', 'SourceGraphic');

    // Links — vertical bezier curves (top-down)
    const linkGroup = g.append('g').attr('class', 'links');
    root.links().forEach(link => {
      const s = link.source as any;
      const t = link.target as any;
      const sx = s.x, sy = s.y;
      const tx = t.x, ty = t.y;
      const midY = (sy + ty) / 2;
      const targetNode = t.data as TreeNode;

      linkGroup.append('path')
        .attr('d', `M${sx},${sy + nodeH / 2} C${sx},${midY} ${tx},${midY} ${tx},${ty - nodeH / 2}`)
        .attr('fill', 'none')
        .attr('stroke', targetNode.isUserPath ? 'rgba(200,168,75,0.5)' : targetNode.isFriendPath && viewMode === 'friends' ? 'rgba(74,122,202,0.3)' : 'rgba(255,255,255,0.07)')
        .attr('stroke-width', targetNode.isUserPath ? 2 : 1)
        .attr('stroke-dasharray', targetNode.isFriendPath && viewMode === 'friends' ? '6,3' : 'none');
    });

    // Nodes
    const nodeGroup = g.append('g').attr('class', 'nodes');
    const nodes = root.descendants();

    const nodeSel = nodeGroup.selectAll('g.node')
      .data(nodes)
      .join('g')
      .attr('class', 'node')
      .attr('transform', (d: any) => `translate(${d.x},${d.y})`)
      .style('cursor', 'pointer')
      .on('click', (_event: any, d: any) => {
        const n = d.data as TreeNode;
        if (n.children || n._collapsed) {
          toggleCollapse(n.id);
        }
      });

    // Node pill
    nodeSel.append('rect')
      .attr('x', -nodeW / 2)
      .attr('y', -nodeH / 2)
      .attr('width', nodeW)
      .attr('height', nodeH)
      .attr('rx', nodeH / 2)
      .attr('fill', (d: any) => {
        const n = d.data as TreeNode;
        if (n.isUserPath) return 'rgba(200,168,75,0.12)';
        if (n.isFriendPath && viewMode === 'friends') return 'rgba(74,122,202,0.08)';
        return 'rgba(255,255,255,0.03)';
      })
      .attr('stroke', (d: any) => {
        const n = d.data as TreeNode;
        if (n.isUserPath) return '#C8A84B';
        if (n.isFriendPath && viewMode === 'friends') return '#4A7ACA';
        return 'rgba(255,255,255,0.12)';
      })
      .attr('stroke-width', (d: any) => {
        const n = d.data as TreeNode;
        return n.isUserPath ? 1.8 : n.level === 'root' ? 1.5 : 0.8;
      })
      .style('filter', (d: any) => (d.data as TreeNode).isUserPath ? 'url(#glow-gold)' : 'none');

    // Collapsed indicator
    nodeSel.filter((d: any) => !!(d.data as TreeNode)._collapsed)
      .append('text')
      .attr('x', nodeW / 2 - 8)
      .attr('y', 1)
      .attr('text-anchor', 'middle')
      .attr('fill', 'rgba(255,255,255,0.3)')
      .attr('font-size', '10px')
      .text('+');

    // Node label
    nodeSel.append('text')
      .text((d: any) => {
        const n = d.data as TreeNode;
        const max = compact ? 10 : 14;
        return n.label.length > max ? n.label.slice(0, max) + '…' : n.label;
      })
      .attr('dy', '0.35em')
      .attr('text-anchor', 'middle')
      .attr('fill', (d: any) => {
        const n = d.data as TreeNode;
        if (n.isUserPath) return '#C8A84B';
        if (n.isFriendPath && viewMode === 'friends') return '#7AAEEA';
        if (n.level === 'root') return '#C8A84B';
        return 'rgba(255,255,255,0.5)';
      })
      .attr('font-size', (d: any) => {
        const n = d.data as TreeNode;
        if (n.level === 'root') return compact ? '11px' : '13px';
        if (n.level === 'zhuz') return compact ? '10px' : '12px';
        return compact ? '8px' : '10px';
      })
      .attr('font-weight', (d: any) => {
        const n = d.data as TreeNode;
        return n.isUserPath || n.level === 'root' || n.level === 'zhuz' ? '700' : '500';
      })
      .attr('font-family', 'system-ui, sans-serif')
      .style('pointer-events', 'none');

    // Level labels for user ancestor nodes
    nodeSel.filter((d: any) => (d.data as TreeNode).level === 'person')
      .append('circle')
      .attr('cx', -nodeW / 2 + 12)
      .attr('cy', 0)
      .attr('r', 3)
      .attr('fill', '#C8A84B');

    // Center view on user's active path or root instead of zooming way out to fit everything
    // Find deep user node to center on
    let focusX = (minX + maxX) / 2;
    let focusY = minY;
    let foundUserPath = false;
    
    root.each((d: any) => {
      const n = d.data as TreeNode;
      if (n.isUserPath) {
        focusX = d.x;
        // Don't focus fully at the very bottom, just center horizontally
        foundUserPath = true;
      }
    });

    const maxScale = compact ? 1 : 0.9;
    const minScale = compact ? 0.5 : 0.6; // Don't squash to unreadable sizes!

    const autoScale = Math.min(
      (size.width - 40) / (treeW + 80),
      (size.height - 40) / (treeH + 80)
    );
    
    // Clamp the scale so it doesn't become a tiny strip line
    const initScale = Math.max(minScale, Math.min(autoScale, maxScale));
    
    const cx = size.width / 2;
    const cy = compact ? 30 : 60;
    
    const initTransform = d3.zoomIdentity
      .translate(cx - focusX * initScale, cy - minY * initScale + nodeH)
      .scale(initScale);
      
    svg.call(zoom.transform as any, initTransform);

  }, [filteredTree, size, compact, lang, t, viewMode, toggleCollapse]);

  const zoomBy = (factor: number) => {
    if (!svgRef.current || !zoomRef.current) return;
    d3.select(svgRef.current).transition().duration(200).call(zoomRef.current.scaleBy as any, factor);
  };

  const resetZoom = () => {
    if (!svgRef.current || !zoomRef.current) return;
    const scale = 0.6;
    const cx = size.width / 2;
    const cy = 50;
    const transform = d3.zoomIdentity.translate(cx * (1 - scale), cy).scale(scale);
    d3.select(svgRef.current).transition().duration(300).call(zoomRef.current.transform as any, transform);
  };

  const containerHeight = compact ? 'h-[350px]' : 'h-[85vh] min-h-[600px]';

  return (
    <div className="w-full flex flex-col">
      <div ref={containerRef} className={`w-full ${containerHeight} bg-[#0A0A0A] rounded-2xl border border-white/10 overflow-hidden relative`}>
        {/* Title */}
        {!compact && (
          <div className="absolute top-4 left-4 z-20">
            <div className="bg-black/60 backdrop-blur-md px-4 py-2.5 rounded-xl border border-white/10">
              <h3 className="text-[#C8A84B] font-bold text-sm">{t("Менің Шежірем", "Моя родословная")}</h3>
              <p className="text-[10px] text-white/40">{t("Барлық рулар мен тайпалар", "Все рода и племена")}</p>
            </div>
          </div>
        )}

        {/* Legend */}
        <div className={`absolute ${compact ? 'bottom-2 left-2' : 'bottom-4 left-4'} z-20 flex flex-col gap-1.5 bg-black/50 backdrop-blur-xl border border-white/10 rounded-xl px-3 py-2`}>
          <div className="flex items-center gap-2 text-[10px] text-white/50">
            <div className="w-2.5 h-2.5 rounded-full bg-[#C8A84B]" />
            <span>{t("Менің тегім", "Моя линия")}</span>
          </div>
          {viewMode === 'friends' && (
            <div className="flex items-center gap-2 text-[10px] text-white/50">
              <div className="w-2.5 h-2.5 rounded-full bg-[#4A7ACA]" />
              <span>{t("Достар", "Друзья")}</span>
            </div>
          )}
          <div className="flex items-center gap-2 text-[10px] text-white/50">
            <div className="w-2.5 h-2.5 rounded-full bg-white/10 border border-white/20" />
            <span>{t("Басу — бұтақтар жиналады", "Клик — свернуть ветку")}</span>
          </div>
        </div>

        {/* Zoom controls */}
        {!compact && (
          <div className="absolute bottom-4 right-4 z-20 flex flex-col gap-2 bg-black/50 backdrop-blur-xl border border-white/10 rounded-xl p-2">
            <button onClick={() => zoomBy(1.3)} className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 text-white/60 hover:text-white transition-colors text-sm font-bold">+</button>
            <button onClick={() => zoomBy(1 / 1.3)} className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 text-white/60 hover:text-white transition-colors text-sm font-bold">−</button>
            <button onClick={resetZoom} className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 text-white/60 hover:text-white transition-colors text-sm">⟲</button>
          </div>
        )}

        <svg ref={svgRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      </div>

      {/* View mode buttons — below the tree */}
      {!compact && (
        <div className="flex justify-center mt-4 mb-2">
          <div className="bg-white/5 p-1.5 rounded-xl flex gap-1 border border-white/10">
            {([
              { mode: 'only7' as ViewMode, kaz: 'Тек 7 ата', rus: 'Только 7 предков' },
              { mode: 'common' as ViewMode, kaz: '7 + ортақ', rus: '7 + общие' },
              { mode: 'friends' as ViewMode, kaz: 'Достар', rus: 'Друзья' },
            ]).map(({ mode, kaz, rus }) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={viewMode === mode
                  ? 'px-5 py-2.5 rounded-lg text-xs font-black uppercase tracking-widest bg-[#C8A84B] text-black transition-all shadow-lg shadow-[#C8A84B]/20'
                  : 'px-5 py-2.5 rounded-lg text-xs font-black uppercase tracking-widest text-white/50 hover:text-white hover:bg-white/5 transition-all'}
              >
                {t(kaz, rus)}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
