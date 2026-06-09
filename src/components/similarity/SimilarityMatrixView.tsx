import { useState, useMemo } from 'react';
import type { SimilarityMatrixData, SimilarityPair } from '@/types';
import { getSimilarityColor } from '@/services/similarityDetector';

interface SimilarityMatrixProps {
  matrixData: SimilarityMatrixData | null;
  onSelectPair: (pair: SimilarityPair) => void;
}

export default function SimilarityMatrix({ matrixData, onSelectPair }: SimilarityMatrixProps) {
  const [hoveredCell, setHoveredCell] = useState<{ row: number; col: number } | null>(null);
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number } | null>(null);

  const cellSize = useMemo(() => {
    if (!matrixData) return 40;
    const n = matrixData.icons.length;
    if (n <= 10) return 56;
    if (n <= 20) return 40;
    if (n <= 40) return 28;
    return 20;
  }, [matrixData]);

  if (!matrixData || matrixData.icons.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-slate-500">
        <div className="w-20 h-20 rounded-2xl bg-ink-800/50 border border-ink-700 flex items-center justify-center mb-4">
          <div className="grid grid-cols-3 gap-1">
            {Array.from({ length: 9 }).map((_, i) => (
              <div
                key={i}
                className="w-3 h-3 rounded-sm opacity-30"
                style={{
                  backgroundColor: i === 0 || i === 4 || i === 8 ? '#22d3ee' : '#3b3875',
                }}
              />
            ))}
          </div>
        </div>
        <p className="text-sm">请先上传或导入图标</p>
        <p className="text-xs text-slate-600 mt-1">矩阵热力图将展示所有图标两两相似度</p>
      </div>
    );
  }

  const { icons, matrix, algorithm } = matrixData;
  const n = icons.length;

  const handleCellClick = (row: number, col: number) => {
    if (row === col) return;
    setSelectedCell({ row, col });
    const pair: SimilarityPair = {
      iconAId: icons[row].iconId,
      iconBId: icons[col].iconId,
      similarity: matrix[row][col],
      algorithm,
    };
    onSelectPair(pair);
  };

  const hoveredInfo = hoveredCell
    ? {
        iconA: icons[hoveredCell.row],
        iconB: icons[hoveredCell.col],
        similarity: matrix[hoveredCell.row][hoveredCell.col],
      }
    : null;

  return (
    <div className="h-full flex flex-col">
      <div className="px-6 py-4 border-b border-ink-700/50 flex items-center justify-between">
        <div>
          <h4 className="text-sm font-semibold text-white">相似度矩阵热力图</h4>
          <p className="text-xs text-slate-500 mt-0.5">
            {n} × {n} 矩阵 · 点击交叉点查看详情
          </p>
        </div>
        {hoveredInfo && hoveredInfo.iconA.iconId !== hoveredInfo.iconB.iconId && (
          <div className="flex items-center gap-3 px-3 py-1.5 rounded-lg bg-ink-800/80 border border-ink-600/50">
            <img src={hoveredInfo.iconA.dataUrl} className="w-6 h-6 object-contain" alt="" />
            <span className="text-xs text-slate-400">vs</span>
            <img src={hoveredInfo.iconB.dataUrl} className="w-6 h-6 object-contain" alt="" />
            <span
              className="font-mono text-sm font-semibold"
              style={{ color: getSimilarityColor(hoveredInfo.similarity) }}
            >
              {Math.round(hoveredInfo.similarity * 100)}%
            </span>
          </div>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-auto p-6">
        <div className="inline-block">
          <div className="flex" style={{ paddingLeft: cellSize + 8 }}>
            {icons.map((icon, i) => (
              <div
                key={i}
                className="flex items-end justify-center overflow-hidden"
                style={{
                  width: cellSize,
                  height: cellSize,
                  paddingBottom: 2,
                }}
                title={icon.name}
              >
                <img
                  src={icon.dataUrl}
                  alt={icon.name}
                  className="max-w-full max-h-full object-contain opacity-70 hover:opacity-100 transition-opacity"
                  style={{ maxHeight: cellSize - 8 }}
                />
              </div>
            ))}
          </div>

          {icons.map((iconA, row) => (
            <div key={row} className="flex items-center">
              <div
                className="flex items-center justify-end overflow-hidden pr-2"
                style={{ width: cellSize + 8, height: cellSize }}
                title={iconA.name}
              >
                <img
                  src={iconA.dataUrl}
                  alt={iconA.name}
                  className="max-w-full max-h-full object-contain opacity-70 hover:opacity-100 transition-opacity"
                  style={{ maxHeight: cellSize - 8 }}
                />
              </div>
              {icons.map((_, col) => {
                const sim = matrix[row][col];
                const color = getSimilarityColor(sim);
                const isHovered =
                  hoveredCell && hoveredCell.row === row && hoveredCell.col === col;
                const isDiagonal = row === col;
                const isSelected =
                  selectedCell &&
                  ((selectedCell.row === row && selectedCell.col === col) ||
                    (selectedCell.row === col && selectedCell.col === row));
                const inHoveredRowOrCol =
                  hoveredCell && (hoveredCell.row === row || hoveredCell.col === col);

                return (
                  <button
                    key={col}
                    onClick={() => handleCellClick(row, col)}
                    onMouseEnter={() => setHoveredCell({ row, col })}
                    onMouseLeave={() => setHoveredCell(null)}
                    disabled={isDiagonal}
                    className="relative transition-all duration-150 border border-ink-950/50"
                    style={{
                      width: cellSize,
                      height: cellSize,
                      backgroundColor: isDiagonal
                        ? 'rgba(34, 211, 238, 0.05)'
                        : `${color}${Math.round(sim * 180).toString(16).padStart(2, '0')}`,
                      opacity: hoveredCell && !inHoveredRowOrCol ? 0.4 : 1,
                      transform: isHovered && !isDiagonal ? 'scale(1.15)' : 'scale(1)',
                      zIndex: isHovered ? 10 : isSelected ? 5 : 1,
                      boxShadow: isSelected
                        ? `0 0 0 2px ${color}, 0 0 12px ${color}60`
                        : isHovered && !isDiagonal
                          ? `0 0 0 1px ${color}`
                          : 'none',
                      cursor: isDiagonal ? 'default' : 'pointer',
                    }}
                  >
                    {cellSize >= 32 && !isDiagonal && sim > 0.6 && (
                      <span
                        className="absolute inset-0 flex items-center justify-center font-mono text-[10px] font-semibold"
                        style={{
                          color: sim > 0.8 ? '#0a0a1a' : '#e2e8f0',
                          textShadow: sim > 0.8 ? 'none' : '0 1px 2px rgba(0,0,0,0.5)',
                        }}
                      >
                        {Math.round(sim * 100)}
                      </span>
                    )}
                    {isDiagonal && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-1.5 h-1.5 rounded-full bg-neon-cyan/30" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="px-6 py-3 border-t border-ink-700/50">
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500">低</span>
          <div className="flex h-3 rounded overflow-hidden">
            {['#3b3875', '#0891b2', '#22d3ee', '#f59e0b', '#f43f5e'].map((c, i) => (
              <div key={i} className="w-12" style={{ backgroundColor: c }} />
            ))}
          </div>
          <span className="text-xs text-slate-500">高</span>
          <div className="flex-1" />
          <span className="text-[11px] text-slate-500 font-mono">
            对角线上的点为自身比较 (100%)
          </span>
        </div>
      </div>
    </div>
  );
}
