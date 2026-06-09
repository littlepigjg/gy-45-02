import type { IconFeatures, SimilarityPair } from '@/types';
import { getSimilarityColor, getAlgorithmLabel } from '@/services/similarityDetector';
import { ArrowRight } from 'lucide-react';

interface SimilarityListProps {
  icons: IconFeatures[];
  pairs: SimilarityPair[];
  onSelectPair: (pair: SimilarityPair) => void;
}

export default function SimilarityList({ icons, pairs, onSelectPair }: SimilarityListProps) {
  if (pairs.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-slate-500 px-8 text-center">
        <div className="w-20 h-20 rounded-2xl bg-ink-800/50 border border-ink-700 flex items-center justify-center mb-4">
          <ArrowRight className="w-10 h-10 opacity-30" />
        </div>
        <p className="text-sm font-medium text-slate-300">没有找到相似图标对</p>
        <p className="text-xs text-slate-500 mt-2 max-w-sm">
          请降低相似度阈值或添加更多图标进行对比检测
        </p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto scrollbar-thin p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h4 className="text-sm font-semibold text-white">相似图标对列表</h4>
          <p className="text-xs text-slate-500 mt-0.5">
            共 {pairs.length} 对，按相似度降序排列
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {pairs.map((pair, idx) => {
          const iconA = icons.find((i) => i.iconId === pair.iconAId);
          const iconB = icons.find((i) => i.iconId === pair.iconBId);
          if (!iconA || !iconB) return null;

          const color = getSimilarityColor(pair.similarity);
          const simPercent = Math.round(pair.similarity * 100);

          return (
            <button
              key={idx}
              onClick={() => onSelectPair(pair)}
              className="w-full p-4 rounded-xl bg-ink-800/50 border border-ink-600/50 hover:border-ink-500 hover:bg-ink-800/70 transition-all flex items-center gap-4 text-left group"
            >
              <div className="flex items-center gap-4">
                <div className="flex flex-col items-center">
                  <div className="w-16 h-16 rounded-lg checkerboard overflow-hidden border border-ink-600 bg-ink-900">
                    <img src={iconA.dataUrl} alt={iconA.name} className="w-full h-full object-contain p-2" />
                  </div>
                  <span className="mt-1.5 text-[11px] text-slate-400 font-mono max-w-[72px] truncate">
                    {iconA.name}
                  </span>
                </div>

                <div className="flex flex-col items-center text-slate-500">
                  <ArrowRight className="w-5 h-5" />
                </div>

                <div className="flex flex-col items-center">
                  <div className="w-16 h-16 rounded-lg checkerboard overflow-hidden border border-ink-600 bg-ink-900">
                    <img src={iconB.dataUrl} alt={iconB.name} className="w-full h-full object-contain p-2" />
                  </div>
                  <span className="mt-1.5 text-[11px] text-slate-400 font-mono max-w-[72px] truncate">
                    {iconB.name}
                  </span>
                </div>
              </div>

              <div className="flex-1 min-w-0 ml-4">
                <div className="flex items-center gap-3 mb-2">
                  <div
                    className="px-2.5 py-1 rounded-md font-mono text-sm font-bold"
                    style={{
                      backgroundColor: `${color}20`,
                      color: color,
                      boxShadow: `0 0 12px ${color}30`,
                    }}
                  >
                    {simPercent}%
                  </div>
                  <span className="text-[11px] text-slate-500 chip bg-ink-700/50 text-slate-400 border border-ink-600/50">
                    {getAlgorithmLabel(pair.algorithm)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-ink-700/50 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${simPercent}%`,
                      backgroundColor: color,
                      boxShadow: `0 0 8px ${color}80`,
                    }}
                  />
                </div>
                <div className="flex items-center gap-4 mt-2 text-[11px] text-slate-500">
                  <span>{iconA.width}×{iconA.height}</span>
                  <span>vs</span>
                  <span>{iconB.width}×{iconB.height}</span>
                </div>
              </div>

              <div className="text-slate-500 group-hover:text-neon-cyan transition-colors text-sm">
                查看详情 →
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
