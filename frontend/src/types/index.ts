export type FinalStatus = 'VERIFIED' | 'SUSPICIOUS' | 'UNABLE TO VERIFY';
export type MediaType = 'image' | 'video' | 'audio' | 'document';

export interface User {
  id: string;
  username: string;
  email: string;
  full_name: string;
  organization: string;
  role: string;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in_minutes: number;
  user: User;
}

export interface IndicatorItem {
  code: string;
  category: 'ai_detection' | 'manipulation' | 'metadata' | 'provenance' | 'integrity' | 'structure';
  severity: 'info' | 'low' | 'medium' | 'high';
  title: string;
  detail: string;
}

export interface AnalysisRecord {
  id: string;
  file_name: string;
  media_type: MediaType;
  mime_type: string;
  file_extension: string;
  file_size_bytes: number;
  sha256_hash: string;
  reference_sha256?: string | null;
  hash_match_status: string;
  final_status: FinalStatus;
  status_reason: string;
  ai_model_used: string;
  model_prediction: string;
  confidence_score?: number | null;
  inference_mode: string;
  metadata: Record<string, any>;
  credentials: Record<string, any>;
  indicators: IndicatorItem[];
  details: Record<string, any>;
  technical_explanation: string;
  limitations: string[];
  processing_time_ms: number;
  is_sample_demo: boolean;
  created_at: string;
}

export interface AnalysisSummary {
  id: string;
  file_name: string;
  media_type: MediaType;
  final_status: FinalStatus;
  ai_model_used: string;
  model_prediction: string;
  confidence_score?: number | null;
  inference_mode: string;
  is_sample_demo: boolean;
  created_at: string;
}

export interface DashboardStatistics {
  total_analyzed: number;
  verified_count: number;
  suspicious_count: number;
  unable_to_verify_count: number;
  contains_demo_samples: boolean;
  media_distribution: Array<{ category: string; key: string; count: number }>;
  status_distribution: Array<{ status: string; count: number }>;
  timeline: Array<{
    date: string;
    verified: number;
    suspicious: number;
    unable_to_verify: number;
    total: number;
  }>;
  recent_analyses: AnalysisSummary[];
}

export interface HealthStatus {
  status: string;
  app_name: string;
  version: string;
  models: Record<string, any>;
  tools: Record<string, any>;
}
