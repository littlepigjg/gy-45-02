import { Sliders, Grid3X3, Table2, List, ChevronDown } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import type { SimilarityAlgorithm, ViewMode } from '@/types';
import { getAlgorithmLabel, getSimilarityColor } from '@/services/similarityDetector';
import { cn } from '@/utils';

interface ControlPanelProps {
  algorithm: SimilarityAlgorithm;
  setAlgorithm: (algo: SimilarityAlgorithm) => void;
  threshold: number;
  setThreshold: (t: number) => void;
  viewMode: ViewMode;
  setViewMode: (v: ViewMode) => void;
  similarCount: number;
  totalPairs: number;
}

const algorithms: SimilarityAlgorithm[] = ['phash', 'histogram', 'ssim', 'combined'];
const viewModes: { mode: ViewMode; icon: typeof Grid3X3; label: string }[] = [
  { mode: 'grid', icon: Grid3X3, label: '网格' },
  { mode: 'matrix', icon: Table2, label: '矩阵' },
  { mode: 'list', icon: List, label: '列表' },
];

export default function ControlPanel({
  algorithm,
  setAlgorithm,
  threshold,
  setThreshold,
  viewMode,
  setViewMode,
  similarCount,
  totalPairs,
}: ControlPanelProps) {
  const [algoOpen, setAlgoOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setAlgoOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="w-72 shrink-0 h-full bg-ink-900/80 backdrop-blur-xl border-r border-ink-700/50 flex flex-col">
      <div className="p-5 border-b border-ink-700/50">
        <h3 className="font-semibold text-white flex items-center gap-2">
          <Sliders className="w-4 h-4 text-neon-cyan" />
          检测控制
        </h3>
        <p className="text-xs text-slate-500 mt-1">调节参数实时查看结果</p>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin p-5 space-y-6">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            相似度算法
          </label>
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setAlgoOpen(!algoOpen)}
              className="w-full input flex items-center justify-between"
            >
              <span>{getAlgorithmLabel(algorithm)}</span>
              <ChevronDown className={cn(
                'w-4 h-4 text-slate-400 transition-transform',
                algoOpen && 'rotate-180'
              )} />
            </button>
            {algoOpen && (
              <div className="absolute top-full left-0 right-0 mt-1 card py-1 z-20">
                {algorithms.map((algo) => (
                  <button
                    key={algo}
                    onClick={() => { setAlgorithm(algo); setAlgoOpen(false); }}
                    className={cn(
                      'w-full px-3 py-2 text-left text-sm transition-colors',
                      algorithm === algo
                        ? 'text-neon-cyan bg-neon-cyan/10'
                        : 'text-slate-300 hover:bg-white/5'
                    )}
                  >
                    {getAlgorithmLabel(algo)}
                  </button>
                ))}
              </div>
            )}
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
            {algorithm === 'phash' && '基于感知哈希，对形状和布局敏感，适合图标对比'}
            {algorithm === 'histogram' && '基于颜色分布，对色彩变化敏感，适合彩色图标'}
            {algorithm === 'ssim' && '基于结构相似性，对亮度、对比度、结构综合评估'}
            {algorithm === 'combined' && '综合三种算法加权，平衡形状、颜色和结构特征'}
          </p>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-slate-300">
              相似度阈值
            </label>
            <span
              className="font-mono text-sm font-semibold px-2 py-0.5 rounded"
              style={{
                color: getSimilarityColor(threshold),
                backgroundColor: `${getSimilarityColor(threshold)}15`,
              }}
            >
              {Math.round(threshold * 100)}%
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={threshold}
            onChange={(e) => setThreshold(parseFloat(e.target.value))}
            className="w-full h-2 rounded-full appearance-none cursor-pointer"
            style={{
              background: `linear-gradient(to right, #3b3875 0%, #0891b2 40%, #22d3ee 60%, #f59e0b 80%, #f43f5e 100%)`,
            }}
          />
          <div className="flex justify-between mt-1 text-[10px] text-slate-500 font-mono">
            <span>0%</span>
            <span>50%</span>
            <span>100%</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            仅显示相似度 ≥ 此阈值的图标对
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            视图模式
          </label>
          <div className="grid grid-cols-3 gap-1 p-1 bg-ink-800 rounded-lg border border-ink-600/50">
            {viewModes.map(({ mode, icon: Icon, label }) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={cn(
                  'flex flex-col items-center gap-1 py-2 rounded-md text-xs font-medium transition-all',
                  viewMode === mode
                    ? 'bg-neon-cyan/15 text-neon-cyan shadow-glow-cyan'
                    : 'text-slate-400 hover:text-slate-200'
                )}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-ink-700/50">
          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            统计信息
          </h4>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-400">图标总数</span>
              <span className="font-mono text-sm text-white">{totalPairs > 0 ? Math.ceil((1 + Math.sqrt(1 + 8 * totalPairs)) / 2) : 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-400">比对总数</span>
              <span className="font-mono text-sm text-white">{totalPairs}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-400">相似图标对</span>
              <span
                className="font-mono text-sm font-semibold"
                style={{
                  color: similarCount > 0 ? '#f43f5e' : '#22d3ee',
                }}
              >
                {similarCount}
              </span>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-ink-700/50">
          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            相似度图例
          </h4>
          <div className="space-y-2">
            {[
              { label: '极高 ≥ 90%', color: '#f43f5e' },
              { label: '较高 ≥ 75%', color: '#f59e0b' },
              { label: '中等 ≥ 60%', color: '#22d3ee' },
              { label: '较低 ≥ 40%', color: '#0891b2' },
              { label: '低 < 40%', color: '#3b3875' },
            ].map(({ label, color }) => (
              <div key={label} className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-sm"
                  style={{ backgroundColor: color }}
                />
                <span className="text-xs text-slate-400">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
