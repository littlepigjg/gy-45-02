import { useMemo, useState } from 'react';
import { ZoomIn, AlertTriangle } from 'lucide-react';
import type { IconFeatures, SimilarityPair } from '@/types';
import { getSimilarityColor } from '@/services/similarityDetector';
import { cn } from '@/utils';

interface IconGridProps {
  icons: IconFeatures[];
  similarPairs: SimilarityPair[];
  onSelectPair: (pair: SimilarityPair) => void;
}

export default function IconGrid({ icons, similarPairs, onSelectPair }: IconGridProps) {
  const [hoveredIconId, setHoveredIconId] = useState<string | null>(null);

  const iconMaxSimilarity = useMemo(() => {
    const map: Record<string, number> = {};
    similarPairs.forEach((p) => {
      map[p.iconAId] = Math.max(map[p.iconAId] || 0, p.similarity);
      map[p.iconBId] = Math.max(map[p.iconBId] || 0, p.similarity);
    });
    return map;
  }, [similarPairs]);

  const connectedIds = useMemo(() => {
    if (!hoveredIconId) return new Set<string>();
    const ids = new Set<string>([hoveredIconId]);
    similarPairs.forEach((p) => {
      if (p.iconAId === hoveredIconId) ids.add(p.iconBId);
      if (p.iconBId === hoveredIconId) ids.add(p.iconAId);
    });
    return ids;
  }, [hoveredIconId, similarPairs]);

  if (icons.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-slate-500">
        <ZoomIn className="w-16 h-16 mb-4 opacity-30" />
        <p className="text-sm">请先上传或导入图标</p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto scrollbar-thin p-6">
      {similarPairs.length > 0 && (
        <div className="mb-5 p-4 rounded-xl bg-neon-rose/10 border border-neon-rose/30 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-neon-rose shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-neon-rose">
              检测到 {similarPairs.length} 对相似图标
            </p>
            <p className="text-xs text-slate-400 mt-1">
              鼠标悬停图标可高亮显示其相似图标，点击相似图标对可查看详情
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8 gap-4">
        {icons.map((icon) => {
          const maxSim = iconMaxSimilarity[icon.iconId] || 0;
          const isConnected = hoveredIconId ? connectedIds.has(icon.iconId) : true;
          const isHovered = hoveredIconId === icon.iconId;

          return (
            <div
              key={icon.iconId}
              onMouseEnter={() => setHoveredIconId(icon.iconId)}
              onMouseLeave={() => setHoveredIconId(null)}
              className={cn(
                'group relative rounded-xl overflow-hidden transition-all duration-300',
                isConnected ? 'opacity-100 scale-100' : 'opacity-30 scale-95',
                isHovered && 'z-10 scale-105'
              )}
              style={{
                border: `2px solid ${maxSim > 0 ? getSimilarityColor(maxSim) : 'transparent'}`,
                boxShadow: maxSim > 0 && isHovered
                  ? `0 0 20px ${getSimilarityColor(maxSim)}40`
                  : 'none',
              }}
            >
              {maxSim > 0 && (
                <div
                  className="absolute top-2 right-2 z-10 px-2 py-0.5 rounded text-[10px] font-mono font-semibold"
                  style={{
                    backgroundColor: `${getSimilarityColor(maxSim)}20`,
                    color: getSimilarityColor(maxSim),
                    backdropFilter: 'blur(8px)',
                  }}
                >
                  {Math.round(maxSim * 100)}%
                </div>
              )}

              <div className="aspect-square checkerboard p-3 flex items-center justify-center bg-ink-800/60">
                <img
                  src={icon.dataUrl}
                  alt={icon.name}
                  className="max-w-full max-h-full object-contain pointer-events-none"
                  draggable={false}
                />
              </div>

              <div className="px-2.5 py-2 bg-ink-900/80 border-t border-ink-700/30">
                <div className="text-[11px] text-slate-300 truncate font-mono">
                  {icon.name}
                </div>
                <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                  {icon.width}×{icon.height}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {similarPairs.length > 0 && (
        <div className="mt-8 pt-6 border-t border-ink-700/50">
          <h4 className="text-sm font-semibold text-slate-300 mb-4">
            相似图标对 ({similarPairs.length})
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {similarPairs.slice(0, 12).map((pair, idx) => {
              const iconA = icons.find((i) => i.iconId === pair.iconAId);
              const iconB = icons.find((i) => i.iconId === pair.iconBId);
              if (!iconA || !iconB) return null;
              const color = getSimilarityColor(pair.similarity);

              return (
                <button
                  key={idx}
                  onClick={() => onSelectPair(pair)}
                  className="p-3 rounded-xl bg-ink-800/50 border border-ink-600/50 hover:border-ink-500 transition-all flex items-center gap-3 text-left group"
                >
                  <div className="relative flex items-center -space-x-2">
                    <div className="w-12 h-12 rounded-lg checkerboard overflow-hidden border-2 border-ink-700">
                      <img src={iconA.dataUrl} alt="" className="w-full h-full object-contain p-1" />
                    </div>
                    <div className="w-12 h-12 rounded-lg checkerboard overflow-hidden border-2 border-ink-700">
                      <img src={iconB.dataUrl} alt="" className="w-full h-full object-contain p-1" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-slate-400 truncate">
                      {iconA.name}
                    </div>
                    <div className="text-xs text-slate-400 truncate mt-0.5">
                      {iconB.name}
                    </div>
                  </div>
                  <div
                    className="font-mono text-sm font-semibold px-2 py-1 rounded shrink-0"
                    style={{ backgroundColor: `${color}20`, color }}
                  >
                    {Math.round(pair.similarity * 100)}%
                  </div>
                </button>
              );
            })}
            {similarPairs.length > 12 && (
              <div className="p-3 rounded-xl bg-ink-800/30 border border-dashed border-ink-600/50 flex items-center justify-center text-xs text-slate-500">
                +{similarPairs.length - 12} 更多
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
