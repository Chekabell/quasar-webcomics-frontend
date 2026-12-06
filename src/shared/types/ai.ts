/** Статус AI-слоя: GET /api/ai/status. */
export interface AiStatus {
  enabled: boolean;
  provider: 'none' | 'hybrid';
}

export type AiAutotagRunStatus = 'pending' | 'running' | 'ready' | 'failed';

export type AiSuggestionSource = 'embedding' | 'llm' | 'hybrid';

export type AiSuggestionStatus = 'pending' | 'accepted' | 'rejected';

/** Предложенный тег: элемент data в GET /comics/{id}/tag-suggestions. */
export interface TagSuggestion {
  id: number;
  tag_id: number;
  tag_title: string;
  confidence: number;
  reason: string;
  source: AiSuggestionSource;
  status: AiSuggestionStatus;
}

/** Статус последнего прогона автотегирования. */
export interface AiAutotagRun {
  id: number;
  status: AiAutotagRunStatus;
  error: string;
  updated_at: string;
}

/** Ответ GET /comics/{id}/tag-suggestions. */
export interface TagSuggestionsResponse {
  data: Array<TagSuggestion>;
  meta: {
    run: AiAutotagRun | null;
  };
}

/** Ответ POST /comics/{id}/autotag (202). */
export interface AutotagStart {
  run_id: number;
  status: AiAutotagRunStatus;
}

/** Ответ accept: подсказка и созданная/найденная связь с тегом. */
export interface AcceptedTagSuggestion {
  suggestion: TagSuggestion;
  tag: {
    id: number;
    title: string;
  };
}
