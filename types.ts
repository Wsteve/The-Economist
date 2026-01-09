
export interface NewsPoint {
  id: number;
  title: string;
  summary: string;
  imagePrompt: string;
  audioScript: string;
  articleUrl: string;
  imageUrl?: string;
  audioBlob?: string;
  status: 'pending' | 'generating' | 'ready' | 'error';
}

export interface BroadcastState {
  isSearching: boolean;
  isGeneratingPoints: boolean;
  isGeneratingAssets: boolean;
  currentStep: number;
  totalSteps: number;
}
