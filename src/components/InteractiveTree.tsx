import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { UserProfile, ShejireData } from '../types';
import { SHEJIRE_DB } from '../constants';

interface InteractiveTreeProps {
  user: UserProfile;
  lang: 'kaz' | 'rus' | 'eng';
  t: (kaz: string, rus: string) => string;
  allShejires: ShejireData[];
  currentUserId?: string;
}

export default function InteractiveTree({ user, lang, t, allShejires, currentUserId }: InteractiveTreeProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    // Clear previous
    d3.select(svgRef.current).selectAll('*').remove();

    const svg = d3.select(svgRef.current)
      .attr('width', width)
      .attr('height', height);

    const g = svg.append('g');

    svg.call(d3.zoom<SVGSVGElement, unknown>().on('zoom', (event) => {
      g.attr('transform', event.transform);
    }));

    // Prepare hierarchical data
    // Root: Kazakh Shejire -> Zhuzes -> Tribes -> Clans -> Ancestors -> Me
    
    const buildHierarchy = () => {
      const normalize = (value: string) => value.trim().toLowerCase();
      const root: any = { name: t('Қазақ Шежіресі', 'Казахское Шежире'), children: [] };
      
      // Group by Zhuz
      const zhuzes = ['uly', 'orta', 'kishi', 'special'];
      const zhuzNames: any = {
        uly: t('Ұлы жүз', 'Старший жуз'),
        orta: t('Орта жүз', 'Средний жуз'),
        kishi: t('Кіші жүз', 'Младший жуз'),
        special: t('Ақсүйек / Төлеңгіт', 'Аксуйек / Толенгит')
      };

      zhuzes.forEach(zId => {
        const zhuzNode = { name: zhuzNames[zId], id: zId, type: 'zhuz', children: [] };
        
        // Find users in this Zhuz
        const zhuzUsers = allShejires.filter(s => s.zhuzId === zId);
        if (zhuzUsers.length === 0 && user.zhuzId !== zId) return;

        // Group by Tribe
        const tribes = Array.from(new Set([...zhuzUsers.map(s => s.tribeId), user.zhuzId === zId ? user.tribeId : null].filter(Boolean)));
        
        tribes.forEach(tId => {
          const zhuzMeta = SHEJIRE_DB.find(z => z.id === zId);
          const tribeMeta = zhuzMeta?.tribes.find(tr => tr.id === tId);
          const tribeName = tribeMeta ? (lang === 'kaz' ? tribeMeta.name_kaz : tribeMeta.name_rus) : tId;
          const tribeAliases = [tId, tribeMeta?.name_kaz, tribeMeta?.name_rus]
            .filter(Boolean)
            .map((name) => normalize(name as string));

          const tribeNode: any = { name: tribeName, id: tId, type: 'tribe', children: [] };
          
          // Group by Clan
          const clanUsers = zhuzUsers.filter(s => s.tribeId === tId);
          const clans = Array.from(new Set([...clanUsers.map(s => s.clanName), user.tribeId === tId ? user.clanName : null].filter(Boolean)));
          
          clans.forEach(cName => {
            const isDuplicateTribeClan = tribeAliases.includes(normalize(cName));
            const clanNode: any = isDuplicateTribeClan ? tribeNode : { name: cName, id: cName, type: 'clan', children: [] };
            
            // Add users and their ancestors
            const usersInClan = clanUsers.filter(s => s.clanName === cName);
            if (user.clanName === cName) {
              // Add me
              let current = clanNode;
              // Ancestors 7 down to 1
              for (let i = 6; i >= 0; i--) {
                const name = user.jetiAta[i]?.name;
                if (!name) continue;
                let ancestorNode = current.children.find((n: any) => n.name === name);
                if (!ancestorNode) {
                  ancestorNode = { name, type: 'ancestor', level: i + 1, children: [] };
                  current.children.push(ancestorNode);
                }
                current = ancestorNode;
              }
              current.children.push({ name: user.name, type: 'me', id: 'me' });
            }

            usersInClan.forEach(u => {
              if (u.userId === user.id) return;
              let current = clanNode;
              for (let i = 6; i >= 0; i--) {
                const name = u.ancestors[i];
                if (!name) continue;
                let ancestorNode = current.children.find((n: any) => n.name === name);
                if (!ancestorNode) {
                  ancestorNode = { name, type: 'ancestor', level: i + 1, children: [] };
                  current.children.push(ancestorNode);
                }
                current = ancestorNode;
              }
              current.children.push({ name: u.userName || u.userId, type: 'relative', id: u.userId });
            });

            if (!isDuplicateTribeClan && clanNode.children.length > 0) tribeNode.children.push(clanNode);
          });

          if (tribeNode.children.length > 0) zhuzNode.children.push(tribeNode);
        });

        if (zhuzNode.children.length > 0) root.children.push(zhuzNode);
      });

      return root;
    };

    const data = buildHierarchy();
    const root = d3.hierarchy(data);
    const treeLayout = d3.tree().size([width - 100, height - 200]);
    treeLayout(root);

    // Draw links (curves) with gradients
    const linkGroup = g.append('g').attr('class', 'links');
    
    linkGroup.selectAll('path')
      .data(root.links())
      .join('path')
      .attr('d', (d: any) => {
        const source = { x: d.source.x, y: height - 100 - d.source.y };
        const target = { x: d.target.x, y: height - 100 - d.target.y };
        
        const midY = (source.y + target.y) / 2;
        // Add a bit of random offset for organic feel
        const offsetX = (Math.random() - 0.5) * 10;
        return `M${source.x},${source.y} C${source.x + offsetX},${midY} ${target.x},${midY} ${target.x},${target.y}`;
      })
      .attr('fill', 'none')
      .attr('stroke', (d: any) => {
        const depth = d.source.depth;
        if (depth === 0) return '#C8A84B';
        if (depth === 1) return 'rgba(200, 168, 75, 0.6)';
        return 'rgba(200, 168, 75, 0.2)';
      })
      .attr('stroke-width', (d: any) => {
        const depth = d.source.depth;
        return Math.max(1, 10 - depth * 2);
      })
      .attr('stroke-dasharray', (d: any) => d.target.data.type === 'relative' ? '5,5' : 'none')
      .attr('stroke-linecap', 'round')
      .style('filter', 'blur(0.5px)');

    // Draw nodes
    const nodeGroup = g.append('g').attr('class', 'nodes');
    const node = nodeGroup.selectAll('g')
      .data(root.descendants())
      .join('g')
      .attr('transform', (d: any) => `translate(${d.x},${height - 100 - d.y})`);

    // Node shapes
    node.append('path')
      .attr('d', (d: any) => {
        if (d.data.type === 'zhuz') {
          // Large root/trunk base
          return "M-20,0 Q0,-40 20,0 Q0,40 -20,0";
        }
        if (d.data.type === 'tribe') {
          // Branch node
          return d3.symbol().type(d3.symbolDiamond).size(150)();
        }
        if (d.data.type === 'me' || d.data.type === 'relative') {
          // Leaf shape
          return "M-8,0 C-8,-15 8,-15 8,0 C8,15 -8,15 -8,0";
        }
        // Small circle for ancestors
        return d3.symbol().type(d3.symbolCircle).size(60)();
      })
      .attr('fill', (d: any) => {
        if (d.data.type === 'me') return '#C8A84B';
        if (d.data.type === 'relative') return '#3B82F6';
        if (d.data.type === 'zhuz') return '#1E3A8A';
        if (d.data.type === 'tribe') return '#C8A84B';
        if (d.data.type === 'clan') return '#B45309';
        return '#151921';
      })
      .attr('stroke', (d: any) => d.data.type === 'me' ? '#fff' : '#C8A84B')
      .attr('stroke-width', (d: any) => d.data.type === 'me' ? 2 : 1)
      .style('filter', (d: any) => d.data.type === 'me' ? 'drop-shadow(0 0 10px rgba(200,168,75,0.8))' : 'none')
      .attr('class', 'cursor-pointer transition-all hover:scale-150');

    // Labels with better styling
    node.append('text')
      .attr('dy', '0.31em')
      .attr('x', (d: any) => d.children ? -15 : 15)
      .attr('text-anchor', (d: any) => d.children ? 'end' : 'start')
      .text((d: any) => d.data.name)
      .attr('fill', (d: any) => d.data.type === 'me' ? '#C8A84B' : '#fff')
      .attr('font-size', (d: any) => {
        if (d.data.type === 'zhuz') return '16px';
        if (d.data.type === 'tribe') return '14px';
        if (d.data.type === 'me') return '13px';
        return '11px';
      })
      .attr('font-weight', (d: any) => d.data.type === 'me' || d.data.type === 'zhuz' ? 'bold' : 'normal')
      .attr('font-family', 'serif')
      .style('pointer-events', 'none')
      .clone(true).lower()
      .attr('stroke', '#000')
      .attr('stroke-width', 4)
      .attr('stroke-opacity', 0.8);

    // Pulse animation for "me" node
    node.filter((d: any) => d.data.type === 'me')
      .append('circle')
      .attr('r', 20)
      .attr('fill', 'none')
      .attr('stroke', '#C8A84B')
      .attr('stroke-width', 1)
      .attr('opacity', 0.5)
      .append('animate')
      .attr('attributeName', 'r')
      .attr('values', '15;25;15')
      .attr('dur', '2s')
      .attr('repeatCount', 'indefinite');

    return () => {
      // Cleanup
    };
  }, [user, lang, t, allShejires]);

  return (
    <div className="w-full h-[600px] bg-[#0A0A0A] rounded-2xl border border-white/10 overflow-hidden relative" ref={containerRef}>
      <div className="absolute top-4 left-4 z-10 bg-black/50 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10">
        <h3 className="text-[#C8A84B] font-serif font-bold">{t("Менің Шежірем", "Мое Шежире")}</h3>
        <p className="text-xs text-white/60">{t("Туыстық байланыстар мен ортақ аталар", "Родственные связи и общие предки")}</p>
      </div>
      <div className="absolute bottom-4 right-4 z-10 flex flex-col gap-2">
        <div className="flex items-center gap-2 text-[10px] text-white/60">
          <div className="w-3 h-3 rounded-full bg-[#C8A84B]"></div>
          <span>{t("Мен", "Я")}</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-white/60">
          <div className="w-3 h-3 rounded-full bg-[#1E3A8A]"></div>
          <span>{t("Басқа қолданушылар", "Другие пользователи")}</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-white/60">
          <div className="w-3 h-3 rounded-full bg-[#151921] border border-[#C8A84B]"></div>
          <span>{t("Ортақ аталар", "Общие предки")}</span>
        </div>
      </div>
      <svg ref={svgRef} className="w-full h-full cursor-grab active:cursor-grabbing"></svg>
    </div>
  );
}
