import { useState, useRef, useMemo, useCallback } from 'react';
import {
  Upload,
  FolderKanban,
  Loader2,
  Download,
  Trash2,
  FolderOpen,
  AlertCircle,
  CopyPlus,
} from 'lucide-react';
import JSZip from 'jszip';
import ControlPanel from '@/components/similarity/ControlPanel';
import IconGrid from '@/components/similarity/IconGrid';
import SimilarityMatrixView from '@/components/similarity/SimilarityMatrixView';
import SimilarityList from '@/components/similarity/SimilarityList';
import PairComparison from '@/components/similarity/PairComparison';
import { useAppStore } from '@/store/useAppStore';
import { useToast } from '@/components/Toast';
import { createIconItemsFromFiles, cn } from '@/utils';
import type {
  IconItem,
  IconFeatures,
  SimilarityAlgorithm,
  SimilarityPair,
  ViewMode,
  SimilarityMatrixData,
  SimilarityReport,
  Project,
} from '@/types';
import {
  extractFeatures,
  computeSimilarityMatrix,
  getSimilarPairs,
  getAlgorithmLabel,
} from '@/services/similarityDetector';

export default function Similarity() {
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { projects, getIconsInProject } = useAppStore();

  const [icons, setIcons] = useState<IconItem[]>([]);
  const [features, setFeatures] = useState<IconFeatures[]>([]);
  const [algorithm, setAlgorithm] = useState<SimilarityAlgorithm>('combined');
  const [threshold, setThreshold] = useState(0.7);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [selectedPair, setSelectedPair] = useState<SimilarityPair | null>(null);
  const [showProjectPicker, setShowProjectPicker] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const matrixData = useMemo<SimilarityMatrixData | null>(() => {
    if (features.length < 2) return null;
    return computeSimilarityMatrix(features, algorithm, (c, t) => {
      if (t > 50) setProgress({ current: c, total: t });
    });
  }, [features, algorithm]);

  const similarPairs = useMemo(() => {
    if (!matrixData) return [];
    return getSimilarPairs(matrixData, threshold);
  }, [matrixData, threshold]);

  const totalPairs = useMemo(() => {
    const n = features.length;
    return (n * (n - 1)) / 2;
  }, [features.length]);

  const processIcons = useCallback(async (newIcons: IconItem[]) => {
    if (newIcons.length === 0) return;

    setIsProcessing(true);
    setProgress(null);

    try {
      const allIcons = [...icons, ...newIcons];
      setIcons(allIcons);

      const newFeatures: IconFeatures[] = [];
      for (let i = 0; i < newIcons.length; i++) {
        setProgress({ current: i, total: newIcons.length });
        const feat = await extractFeatures(newIcons[i]);
        newFeatures.push(feat);
      }
      setFeatures((prev) => [...prev, ...newFeatures]);
      toast.showSuccess(`已分析 ${newIcons.length} 个图标`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : '未知错误';
      toast.showError(`分析失败：${msg}`);
    } finally {
      setIsProcessing(false);
      setProgress(null);
    }
  }, [icons, toast]);

  const handleFileUpload = async (files: FileList | File[]) => {
    const newIcons = await createIconItemsFromFiles(files);
    if (newIcons.length === 0) {
      toast.showWarning('未选择有效的图片文件');
      return;
    }
    await processIcons(newIcons);
  };

  const handleImportFromProject = async (project: Project) => {
    setShowProjectPicker(false);
    setIsProcessing(true);
    setProgress(null);

    try {
      const result = await getIconsInProject(project.id);
      if (result.items.length === 0) {
        toast.showWarning('该项目中没有图标');
        return;
      }
      await processIcons(result.items);
    } catch {
      toast.showError('从项目导入失败');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files);
    }
  };

  const handleClear = () => {
    if (icons.length === 0) return;
    if (!confirm(`确定要清空所有 ${icons.length} 个图标？`)) return;
    setIcons([]);
    setFeatures([]);
    setSelectedPair(null);
  };

  const handleExportReport = async () => {
    if (similarPairs.length === 0) {
      toast.showWarning('没有相似图标对可导出');
      return;
    }

    setIsProcessing(true);
    try {
      const report: SimilarityReport = {
        generatedAt: Date.now(),
        algorithm,
        threshold,
        totalIcons: features.length,
        similarPairs: similarPairs.map((p) => {
          const a = features.find((f) => f.iconId === p.iconAId)!;
          const b = features.find((f) => f.iconId === p.iconBId)!;
          return {
            iconAName: a.name,
            iconBName: b.name,
            similarity: p.similarity,
            iconADataUrl: a.dataUrl,
            iconBDataUrl: b.dataUrl,
          };
        }),
      };

      const zip = new JSZip();
      const reportText = JSON.stringify(report, null, 2);
      zip.file('similarity-report.json', reportText);

      const csvLines = ['图标A,图标B,相似度(%),算法'];
      similarPairs.forEach((p) => {
        const a = features.find((f) => f.iconId === p.iconAId)!;
        const b = features.find((f) => f.iconId === p.iconBId)!;
        csvLines.push(`"${a.name}","${b.name}",${(p.similarity * 100).toFixed(2)},${getAlgorithmLabel(p.algorithm)}`);
      });
      zip.file('similarity-pairs.csv', csvLines.join('\n'));

      const pairFolder = zip.folder('similar-icons');
      await Promise.all(
        similarPairs.slice(0, 50).map(async (p, idx) => {
          const a = features.find((f) => f.iconId === p.iconAId)!;
          const b = features.find((f) => f.iconId === p.iconBId)!;
          const simPct = Math.round(p.similarity * 100);
          const prefix = `${idx + 1}-${simPct}pct`;
          const aBase64 = a.dataUrl.split(',')[1];
          const bBase64 = b.dataUrl.split(',')[1];
          pairFolder?.file(`${prefix}-${a.name}.png`, aBase64, { base64: true });
          pairFolder?.file(`${prefix}-${b.name}.png`, bBase64, { base64: true });
        })
      );

      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `similarity-report-${Date.now()}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.showSuccess('报告已导出');
    } catch {
      toast.showError('导出失败');
    } finally {
      setIsProcessing(false);
    }
  };

  const renderContent = () => {
    if (features.length === 0) {
      return (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={cn(
            'h-full m-6 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all',
            isDragging
              ? 'border-neon-cyan bg-neon-cyan/5 shadow-glow-cyan'
              : 'border-ink-600 hover:border-neon-cyan/40 hover:bg-white/[0.02]'
          )}
        >
          <div className="w-20 h-20 rounded-2xl bg-ink-800/60 border border-ink-600 flex items-center justify-center mb-5">
            <Upload className="w-10 h-10 text-neon-cyan opacity-80" />
          </div>
          <p className="text-base font-medium text-slate-200">
            {isDragging ? '释放以上传图标' : '拖拽图标到此处或点击上传'}
          </p>
          <p className="text-sm text-slate-500 mt-2">
            支持 PNG / JPG / SVG / WEBP，可批量上传
          </p>
          <div className="flex items-center gap-3 mt-6">
            <button
              onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}
              className="btn btn-primary"
            >
              <Upload className="w-4 h-4" />
              上传图标
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); setShowProjectPicker(true); }}
              className="btn btn-secondary"
            >
              <FolderKanban className="w-4 h-4" />
              从项目导入
            </button>
          </div>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="image/*"
            className="hidden"
            onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
          />
        </div>
      );
    }

    switch (viewMode) {
      case 'grid':
        return <IconGrid icons={features} similarPairs={similarPairs} onSelectPair={setSelectedPair} />;
      case 'matrix':
        return <SimilarityMatrixView matrixData={matrixData} onSelectPair={setSelectedPair} />;
      case 'list':
        return <SimilarityList icons={features} pairs={similarPairs} onSelectPair={setSelectedPair} />;
    }
  };

  return (
    <div className="h-full flex" onClick={() => setShowProjectPicker(false)}>
      <ControlPanel
        algorithm={algorithm}
        setAlgorithm={setAlgorithm}
        threshold={threshold}
        setThreshold={setThreshold}
        viewMode={viewMode}
        setViewMode={setViewMode}
        similarCount={similarPairs.length}
        totalPairs={totalPairs}
      />

      <div className="flex-1 min-w-0 flex flex-col h-full">
        <header className="shrink-0 px-6 py-4 border-b border-ink-700/50 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">图标相似度检测</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              自动分析图标视觉特征，识别重复或近似设计
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isProcessing && progress && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-ink-800/80 border border-ink-600/50">
                <Loader2 className="w-4 h-4 text-neon-cyan animate-spin" />
                <span className="text-xs text-slate-300 font-mono">
                  处理中 {progress.current + 1}/{progress.total}
                </span>
              </div>
            )}
            {icons.length > 0 && (
              <>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="btn btn-secondary !py-1.5 text-xs"
                  disabled={isProcessing}
                >
                  <CopyPlus className="w-3.5 h-3.5" />
                  追加图标
                </button>
                <button
                  onClick={() => setShowProjectPicker(true)}
                  className="btn btn-secondary !py-1.5 text-xs"
                  disabled={isProcessing}
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  从项目导入
                </button>
                {similarPairs.length > 0 && (
                  <button
                    onClick={handleExportReport}
                    className="btn btn-primary !py-1.5 text-xs"
                    disabled={isProcessing}
                  >
                    <Download className="w-3.5 h-3.5" />
                    导出报告
                  </button>
                )}
                <button
                  onClick={handleClear}
                  className="btn btn-danger !py-1.5 text-xs"
                  disabled={isProcessing}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  清空
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
                />
              </>
            )}
          </div>
        </header>

        <div className="flex-1 min-h-0 overflow-hidden">
          {renderContent()}
        </div>
      </div>

      {showProjectPicker && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-ink-950/80 backdrop-blur-sm"
          onClick={() => setShowProjectPicker(false)}
        >
          <div
            className="w-full max-w-md card overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-ink-700/50">
              <h3 className="text-base font-semibold text-white">从图标库项目导入</h3>
              <p className="text-xs text-slate-500 mt-0.5">选择要分析的项目</p>
            </div>
            <div className="max-h-96 overflow-y-auto scrollbar-thin p-2">
              {projects.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-sm">
                  <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  暂无项目，先去图标库创建
                </div>
              ) : (
                <div className="space-y-1">
                  {projects.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => handleImportFromProject(p)}
                      className="w-full p-3 rounded-lg flex items-center gap-3 text-left hover:bg-ink-800 transition-colors group"
                    >
                      <div className="w-10 h-10 rounded-md bg-ink-700 flex items-center justify-center text-slate-400 group-hover:bg-neon-cyan/10 group-hover:text-neon-cyan transition-colors">
                        <FolderKanban className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-slate-200 truncate">
                          {p.name}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {p.iconIds.length} 个图标
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <PairComparison
        pair={selectedPair}
        icons={features}
        onClose={() => setSelectedPair(null)}
        onExportReport={handleExportReport}
      />
    </div>
  );
}
