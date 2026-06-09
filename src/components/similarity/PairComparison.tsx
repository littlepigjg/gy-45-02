import { X, Download } from 'lucide-react';
import type { IconFeatures, SimilarityPair, SimilarityAlgorithm } from '@/types';
import { getSimilarityColor, getAlgorithmLabel, computeSimilarity } from '@/services/similarityDetector';
import { downloadDataUrl } from '@/utils';

interface PairComparisonProps {
  pair: SimilarityPair | null;
  icons: IconFeatures[];
  onClose: () => void;
  onExportReport: () => void;
}

export default function PairComparison({ pair, icons, onClose, onExportReport }: PairComparisonProps) {
  if (!pair) return null;

  const iconA = icons.find((i) => i.iconId === pair.iconAId);
  const iconB = icons.find((i) => i.iconId === pair.iconBId);
  if (!iconA || !iconB) return null;

  const algorithms: SimilarityAlgorithm[] = ['phash', 'histogram', 'ssim', 'combined'];
  const allScores = algorithms.map((algo) => ({
    algorithm: algo,
    similarity: computeSimilarity(iconA, iconB, algo),
  }));

  const color = getSimilarityColor(pair.similarity);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-ink-950/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl card overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-ink-700/50">
          <div>
            <h3 className="text-lg font-semibold text-white">图标对比详情</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              使用 {getAlgorithmLabel(pair.algorithm)} 算法检测
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-[1fr_auto_1fr] gap-6 items-center">
            <div className="flex flex-col items-center">
              <div className="w-32 h-32 rounded-xl checkerboard overflow-hidden border-2 border-ink-600 bg-ink-900 flex items-center justify-center">
                <img src={iconA.dataUrl} alt={iconA.name} className="max-w-[80%] max-h-[80%] object-contain" />
              </div>
              <div className="mt-3 text-center">
                <div className="text-sm font-medium text-white font-mono">{iconA.name}</div>
                <div className="text-xs text-slate-500 mt-0.5 font-mono">
                  {iconA.width}×{iconA.height}px
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center gap-3">
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center font-mono text-xl font-bold"
                style={{
                  backgroundColor: `${color}20`,
                  color: color,
                  border: `2px solid ${color}60`,
                  boxShadow: `0 0 30px ${color}40`,
                }}
              >
                {Math.round(pair.similarity * 100)}%
              </div>
              <div className="text-xs text-slate-400">相似度</div>
            </div>

            <div className="flex flex-col items-center">
              <div className="w-32 h-32 rounded-xl checkerboard overflow-hidden border-2 border-ink-600 bg-ink-900 flex items-center justify-center">
                <img src={iconB.dataUrl} alt={iconB.name} className="max-w-[80%] max-h-[80%] object-contain" />
              </div>
              <div className="mt-3 text-center">
                <div className="text-sm font-medium text-white font-mono">{iconB.name}</div>
                <div className="text-xs text-slate-500 mt-0.5 font-mono">
                  {iconB.width}×{iconB.height}px
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-ink-700/50">
            <h4 className="text-sm font-semibold text-slate-300 mb-4">各算法对比分数</h4>
            <div className="space-y-3">
              {allScores.map(({ algorithm, similarity }) => {
                const c = getSimilarityColor(similarity);
                return (
                  <div key={algorithm} className="flex items-center gap-4">
                    <span className="text-xs text-slate-400 w-36 shrink-0">
                      {getAlgorithmLabel(algorithm)}
                    </span>
                    <div className="flex-1 h-2.5 rounded-full bg-ink-700/50 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${Math.round(similarity * 100)}%`,
                          backgroundColor: c,
                        }}
                      />
                    </div>
                    <span
                      className="font-mono text-sm font-semibold w-12 text-right"
                      style={{ color: c }}
                    >
                      {Math.round(similarity * 100)}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-ink-700/50 flex items-center gap-3 justify-end bg-ink-900/50">
          <button
            onClick={() => {
              downloadDataUrl(iconA.dataUrl, iconA.name + '.png');
            }}
            className="btn btn-secondary !py-1.5 text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            下载图标A
          </button>
          <button
            onClick={() => {
              downloadDataUrl(iconB.dataUrl, iconB.name + '.png');
            }}
            className="btn btn-secondary !py-1.5 text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            下载图标B
          </button>
          <button onClick={onExportReport} className="btn btn-primary !py-1.5 text-xs">
            <Download className="w-3.5 h-3.5" />
            导出检测报告
          </button>
        </div>
      </div>
    </div>
  );
}
