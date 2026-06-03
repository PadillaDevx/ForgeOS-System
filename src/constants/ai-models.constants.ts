/**
 * @file ai-models.constants.ts
 *
 * Catálogo de modelos disponibles por proveedor de IA.
 * Usado por el Chat PLAN para permitir al usuario intercambiar modelos.
 */

export interface AIModelOption {
    /** ID del modelo enviado a la API. */
    id: string
    /** Nombre legible mostrado en la UI. */
    label: string
    /** Etiqueta corta opcional (ej. "Rápido", "Razonamiento"). */
    badge?: string
}

export const CLAUDE_MODELS: AIModelOption[] = [
    { id: 'claude-opus-4-5', label: 'Claude Opus 4.5', badge: 'Top' },
    { id: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5', badge: 'Equilibrado' },
    { id: 'claude-haiku-4-5', label: 'Claude Haiku 4.5', badge: 'Rápido' },
    { id: 'claude-3-5-sonnet-20241022', label: 'Claude 3.5 Sonnet (legacy)' },
    { id: 'claude-3-5-haiku-20241022', label: 'Claude 3.5 Haiku (legacy)' },
]

export const CHATGPT_MODELS: AIModelOption[] = [
    { id: 'gpt-4o', label: 'GPT-4o', badge: 'Multimodal' },
    { id: 'gpt-4o-mini', label: 'GPT-4o mini', badge: 'Económico' },
    { id: 'gpt-4.1', label: 'GPT-4.1' },
    { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini' },
    { id: 'o3-mini', label: 'o3-mini', badge: 'Razonamiento' },
    { id: 'o4-mini', label: 'o4-mini', badge: 'Razonamiento' },
]

export const GEMINI_MODELS: AIModelOption[] = [
    { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', badge: 'Top' },
    { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', badge: 'Rápido' },
    { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash Lite', badge: 'Económico' },
    { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
    { id: 'gemini-2.0-flash-lite', label: 'Gemini 2.0 Flash Lite' },
    { id: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro (legacy)' },
]

export const AI_MODELS: Record<'claude' | 'chatgpt' | 'gemini', AIModelOption[]> = {
    claude: CLAUDE_MODELS,
    chatgpt: CHATGPT_MODELS,
    gemini: GEMINI_MODELS,
}

/** Modelo por defecto para cada proveedor. */
export const DEFAULT_AI_MODELS: Record<'claude' | 'chatgpt' | 'gemini', string> = {
    claude: 'claude-sonnet-4-5',
    chatgpt: 'gpt-4o',
    gemini: 'gemini-2.5-flash',
}
