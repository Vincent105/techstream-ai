
import React, { useState, useEffect } from 'react';
import { GroupedArticles, ComprehensiveSummaryData } from '../types';
import { NewsItem } from './NewsItem';
import { ComprehensiveSummary } from './ComprehensiveSummary';
import { ChevronDownIcon, SparklesIcon } from './IconComponents';
import { SUMMARY_KEY } from '../constants';

interface NewsListProps {
  groupedArticles: GroupedArticles;
  activeSource: string;
  setActiveSource: (source: string) => void;
  sortedSources: string[];
  rawRssContent?: string;
  summaryData: ComprehensiveSummaryData | null;
  isGeneratingSummary: boolean;
  summaryError: string | null;
  onRegenerateSummary: () => void;
}

export const NewsList: React.FC<NewsListProps> = ({
  groupedArticles,
  activeSource,
  setActiveSource,
  sortedSources,
  rawRssContent,
  summaryData,
  isGeneratingSummary,
  summaryError,
  onRegenerateSummary
}) => {
  const [showRss, setShowRss] = useState(false);
  const [isPiscesAnalyzing, setIsPiscesAnalyzing] = useState(false);
  const [piscesResult, setPiscesResult] = useState<string | null>(null);
  const [piscesError, setPiscesError] = useState<string | null>(null);

  useEffect(() => {
    setShowRss(false);
  }, [activeSource]);

  const handlePiscesAnalysis = async () => {
    if (piscesResult) {
      // Toggle off if already showing
      setPiscesResult(null);
      return;
    }
    setIsPiscesAnalyzing(true);
    setPiscesError(null);
    try {
      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'zodiac_compatibility' })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to analyze');
      setPiscesResult(data.result);
    } catch (err: any) {
      console.error(err);
      setPiscesError('星座分析發生錯誤，可能是 API 金鑰未設定。');
    } finally {
      setIsPiscesAnalyzing(false);
    }
  };

  const renderContent = () => {
    if (piscesResult || piscesError || isPiscesAnalyzing) {
      return (
        <div className="p-6">
          {isPiscesAnalyzing && (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mb-4"></div>
              <p className="text-purple-600 font-medium tracking-wide animate-pulse">正在透過星圖數據與 MBTI 特質，深度分析雙魚座女(建築師)與處女座男(守衛者)的性格契合度...</p>
            </div>
          )}
          {piscesError && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-200">
              {piscesError}
            </div>
          )}
          {piscesResult && (
            <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-8 rounded-2xl border border-purple-100 shadow-sm">
              <h3 className="text-2xl font-bold text-purple-900 mb-6 flex items-center">
                <SparklesIcon className="w-6 h-6 mr-3 text-purple-500" />
                雙魚座女(MBTI是建築師) × 處女男(MBTI是守衛者) 感情合適度分析報告
              </h3>
              <div className="prose prose-purple max-w-none prose-p:leading-relaxed prose-p:text-gray-700 whitespace-pre-wrap">
                {piscesResult}
              </div>
            </div>
          )}
        </div>
      )
    }

    if (activeSource === SUMMARY_KEY) {
      return (
        <ComprehensiveSummary
          summaryData={summaryData}
          isLoading={isGeneratingSummary}
          error={summaryError}
          onRegenerate={onRegenerateSummary}
        />
      );
    }

    if (activeSource && groupedArticles[activeSource]) {
      return (
        <div className="p-4 md:p-6">
          {rawRssContent && (
            <div className="mb-6 border border-border-color rounded-lg shadow-sm">
              <button
                onClick={() => setShowRss(!showRss)}
                className="w-full text-left p-3 font-semibold text-text-primary bg-input rounded-t-lg hover:bg-border-color transition-colors flex justify-between items-center focus:outline-none focus:ring-2 focus:ring-accent/50"
                aria-expanded={showRss}
              >
                <span>查看原始 RSS 內容 ({activeSource})</span>
                <ChevronDownIcon className={`w-5 h-5 transition-transform duration-300 ${showRss ? 'rotate-180' : ''}`} />
              </button>
              {showRss && (
                <div className="p-4 bg-gray-800 text-gray-200 rounded-b-lg">
                  <pre className="whitespace-pre-wrap break-all text-xs max-h-80 overflow-auto font-mono">
                    <code>{rawRssContent}</code>
                  </pre>
                </div>
              )}
            </div>
          )}
          <div className="space-y-4">
            {groupedArticles[activeSource].map((article, index) => (
              <NewsItem key={article.id} article={article} canTranslate={index < 2} />
            ))}
          </div>
        </div>
      );
    }

    return <p className="text-center text-text-secondary py-8">請選擇一個新聞來源。</p>;
  };

  return (
    <div className="bg-secondary rounded-xl border border-border-color shadow-lg">
      <div className="border-b border-border-color p-4">
        <nav className="flex flex-wrap items-center gap-4">
          {sortedSources.map((source) => {
            if (source === SUMMARY_KEY) {
              return (
                <button
                  key={source}
                  onClick={() => setActiveSource(source)}
                  className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all duration-300 ease-in-out transform focus:outline-none focus:ring-2 focus:ring-accent2/50 flex items-center ${activeSource === source
                    ? 'bg-accent2 text-white shadow-xl scale-105'
                    : 'text-text-secondary hover:bg-accent2/10 hover:text-accent2 hover:shadow-lg hover:-translate-y-1'
                    }`}
                  aria-pressed={activeSource === source}
                >
                  <SparklesIcon className="w-4 h-4 mr-2" />
                  綜合彙整
                </button>
              );
            }
            return (
              <React.Fragment key={source}>
                <button
                  onClick={() => setActiveSource(source)}
                  className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all duration-300 ease-in-out transform focus:outline-none focus:ring-2 focus:ring-accent/50 ${activeSource === source
                    ? 'bg-accent text-white shadow-xl scale-105'
                    : 'text-text-secondary hover:bg-accent/10 hover:text-accent hover:shadow-lg hover:-translate-y-1'
                    }`}
                  aria-pressed={activeSource === source}
                >
                  {source}
                </button>
                {source === 'VentureBeat' && (
                  <button
                    onClick={handlePiscesAnalysis}
                    disabled={isPiscesAnalyzing}
                    className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all duration-300 ease-in-out transform focus:outline-none focus:ring-2 focus:ring-purple-500/50 flex items-center ${isPiscesAnalyzing || piscesResult ? 'bg-purple-500 text-white shadow-xl scale-105' : 'text-purple-600 hover:bg-purple-100 hover:shadow-lg hover:-translate-y-1 border border-purple-200'
                      }`}
                  >
                    <SparklesIcon className="w-4 h-4 mr-2" />
                    {isPiscesAnalyzing ? '分析中...' : '雙魚座'}
                  </button>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </div>
      {renderContent()}
    </div>
  );
};
