
import React, { useState, useEffect, useCallback } from 'react';
import { 
  searchLatestEconomistArticles, 
  summarizeTo10Points, 
  generateNewsImage, 
  generateNewsAudio 
} from './services/geminiService';
import { NewsPoint, BroadcastState } from './types';
import NewsCard from './components/NewsCard';
import BroadcastOverlay from './components/BroadcastOverlay';

const App: React.FC = () => {
  const [points, setPoints] = useState<NewsPoint[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [state, setState] = useState<BroadcastState>({
    isSearching: false,
    isGeneratingPoints: false,
    isGeneratingAssets: false,
    currentStep: 0,
    totalSteps: 0,
  });
  const [activeBroadcastIndex, setActiveBroadcastIndex] = useState<number | null>(null);

  const startBroadcasting = async () => {
    try {
      setErrorMessage(null);
      setPoints([]);
      setState(prev => ({ ...prev, isSearching: true, currentStep: 1, totalSteps: 4 }));
      
      const searchResults = await searchLatestEconomistArticles(selectedDate);
      
      setState(prev => ({ ...prev, isSearching: false, isGeneratingPoints: true, currentStep: 2 }));
      const newsData = await summarizeTo10Points(searchResults);
      
      const initializedPoints: NewsPoint[] = newsData.map((d: any, idx: number) => ({
        ...d,
        id: idx + 1,
        status: 'pending',
      }));
      setPoints(initializedPoints);

      setState(prev => ({ ...prev, isGeneratingPoints: false, isGeneratingAssets: true, currentStep: 3 }));
      
      for (let i = 0; i < initializedPoints.length; i++) {
        setPoints(current => current.map((p, idx) => 
          idx === i ? { ...p, status: 'generating' } : p
        ));

        try {
          const [imageUrl, audioBlob] = await Promise.all([
            generateNewsImage(initializedPoints[i].imagePrompt),
            generateNewsAudio(initializedPoints[i].audioScript)
          ]);

          setPoints(current => current.map((p, idx) => 
            idx === i ? { ...p, imageUrl: imageUrl || undefined, audioBlob: audioBlob || undefined, status: 'ready' } : p
          ));
        } catch (assetError) {
          console.error(`Asset generation failed for point ${i + 1}`, assetError);
          setPoints(current => current.map((p, idx) => 
            idx === i ? { ...p, status: 'error' } : p
          ));
        }
      }

      setState(prev => ({ ...prev, isGeneratingAssets: false, currentStep: 4 }));
    } catch (err: any) {
      console.error("Broadcast Pipeline Failed", err);
      setErrorMessage(err.message || "An unexpected network error occurred. Please try again or select a different date.");
      setState({
        isSearching: false,
        isGeneratingPoints: false,
        isGeneratingAssets: false,
        currentStep: 0,
        totalSteps: 0,
      });
    }
  };

  const handlePlayOne = (point: NewsPoint) => {
    setActiveBroadcastIndex(point.id - 1);
  };

  return (
    <div className="min-h-screen bg-[#f4f4f4] text-gray-900 pb-20 overflow-x-hidden selection:bg-[#e3120b] selection:text-white">
      {/* Header */}
      <nav className="sticky top-0 z-40 bg-white border-b-4 border-[#e3120b] py-4 px-6 mb-8 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="bg-[#e3120b] px-3 py-1">
              <span className="text-white font-serif font-black text-2xl italic tracking-tighter uppercase">The Economist</span>
            </div>
            <div className="hidden lg:block">
              <h1 className="font-serif font-bold text-lg tracking-tight leading-none uppercase text-gray-800">Intelligence Daily</h1>
              <p className="text-[10px] text-gray-500 font-bold tracking-widest uppercase mt-0.5">Automated Global Briefing</p>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
            <div className="flex items-center gap-2 bg-gray-100 p-1 rounded border border-gray-200 w-full sm:w-auto">
              <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 pl-2">Date:</span>
              <input 
                type="date" 
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent text-sm font-bold text-gray-700 outline-none px-2 py-1 cursor-pointer"
              />
            </div>
            <button 
              onClick={startBroadcasting}
              disabled={state.isSearching || state.isGeneratingPoints || state.isGeneratingAssets}
              className={`w-full sm:w-auto px-8 py-2.5 rounded shadow-md font-bold transition-all flex items-center justify-center gap-3 border ${
                state.isSearching || state.isGeneratingPoints || state.isGeneratingAssets
                  ? 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed'
                  : 'bg-[#e3120b] border-[#e3120b] text-white hover:bg-red-700 active:scale-95'
              }`}
            >
              {state.isSearching || state.isGeneratingPoints || state.isGeneratingAssets ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 7.5h1.5m-1.5 3h1.5m-7.5 3h7.5m-7.5 3h7.5m3-9h3.375c.621 0 1.125.504 1.125 1.125V18a2.25 2.25 0 01-2.25 2.25M16.5 7.5V18a2.25 2.25 0 002.25 2.25M16.5 7.5V4.875c0-.621-.504-1.125-1.125-1.125H4.125C3.504 3.75 3 4.254 3 4.875V18a2.25 2.25 0 002.25 2.25h13.5M6 7.5h3v3H6v-3z" />
                  </svg>
                  生成简报
                </>
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* Hero / Hero Progress */}
      <main className="max-w-7xl mx-auto px-6">
        {errorMessage && (
          <div className="mb-8 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center gap-3">
             <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
               <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
             </svg>
             <div className="text-sm font-medium">{errorMessage}</div>
          </div>
        )}

        {points.length === 0 && !state.isSearching && (
          <div className="py-24 flex flex-col items-center text-center space-y-8">
            <div className="p-8 bg-white border border-gray-200 rounded-lg shadow-xl max-w-2xl">
              <div className="inline-block px-4 py-1 bg-[#e3120b] text-white text-xs font-bold uppercase tracking-widest mb-6">World in Brief</div>
              <h2 className="text-4xl md:text-5xl font-serif font-bold text-gray-900 tracking-tight leading-tight">洞察全球局势，<br/>只需一个简报的时间。</h2>
              <p className="mt-6 text-gray-600 text-lg leading-relaxed">
                选择一个日期，我们的 AI 将为您深度分析该日《经济学人》的核心内容，为您提供 10 条地缘政治与经济核心摘要。
              </p>
            </div>
          </div>
        )}

        {/* Progress Tracker */}
        {(state.isSearching || state.isGeneratingPoints || state.isGeneratingAssets) && (
          <div className="mb-12 space-y-5 max-w-4xl mx-auto bg-white p-8 rounded border border-gray-200 shadow-sm">
            <div className="flex justify-between text-[11px] font-black uppercase tracking-widest text-gray-400">
              <span className={state.currentStep >= 1 ? 'text-[#e3120b]' : ''}>Fetching News</span>
              <span className={state.currentStep >= 2 ? 'text-[#e3120b]' : ''}>Analyzing Data</span>
              <span className={state.currentStep >= 3 ? 'text-[#e3120b]' : ''}>Crafting Assets</span>
              <span className={state.currentStep >= 4 ? 'text-[#e3120b]' : ''}>Finalizing</span>
            </div>
            <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden border border-gray-200">
              <div 
                className="h-full bg-[#e3120b] transition-all duration-1000 ease-out" 
                style={{ width: `${(state.currentStep / state.totalSteps) * 100}%` }}
              />
            </div>
            <p className="text-center text-xs font-serif italic text-gray-500">
              {state.isSearching && `正在检索 ${selectedDate} 前后的经济学人核心终端数据...`}
              {state.isGeneratingPoints && "正在通过经济模型解析核心变量..."}
              {state.isGeneratingAssets && "正在生成社论级插图与播报音频..."}
            </p>
          </div>
        )}

        {/* News Grid */}
        {points.length > 0 && (
          <div className="space-y-12 animate-in fade-in duration-1000">
            <div className="flex items-center justify-between border-b-2 border-gray-200 pb-4">
               <h2 className="text-2xl font-serif font-bold flex items-center gap-3">
                 <span className="w-1.5 h-8 bg-[#e3120b]" />
                 {selectedDate} 全球要闻
               </h2>
               <button 
                 onClick={() => setActiveBroadcastIndex(0)}
                 className="text-xs font-bold bg-black text-white px-6 py-2 rounded shadow-sm hover:bg-gray-800 transition-all uppercase tracking-widest"
               >
                 播放完整简报
               </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
              {points.map((point) => (
                <NewsCard 
                  key={point.id} 
                  point={point} 
                  isActive={activeBroadcastIndex === point.id - 1} 
                  onPlay={handlePlayOne}
                />
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Broadcast Overlay */}
      {activeBroadcastIndex !== null && (
        <BroadcastOverlay 
          points={points}
          currentIndex={activeBroadcastIndex}
          onClose={() => setActiveBroadcastIndex(null)}
          onNext={() => setActiveBroadcastIndex(idx => (idx !== null && idx < points.length - 1) ? idx + 1 : null)}
        />
      )}

      {/* Footer Branding */}
      <footer className="mt-20 py-12 border-t border-gray-200 text-center">
        <div className="inline-block bg-[#e3120b] px-3 py-1 mb-4">
          <span className="text-white font-serif font-black text-sm italic tracking-tighter uppercase">The Economist</span>
        </div>
        <p className="text-gray-400 text-[10px] font-mono tracking-widest uppercase">
          Digital Intelligence Engine • Editorial AI System • {selectedDate} Archive
        </p>
      </footer>
    </div>
  );
};

export default App;
