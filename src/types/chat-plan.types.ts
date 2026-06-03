/**
 * @file chat-plan.types.ts
 *
 * Tipos para el módulo Chat PLAN — sala de arquitectura virtual
 * donde el usuario puede mencionar IAs para debatir ideas y generar planes.
 */

/** Participantes válidos en el chat PLAN. */
export type ChatParticipant = 'user' | 'claude' | 'chatgpt' | 'gemini'

/** Subset de participantes que son proveedores de IA reales (excluye 'user'). */
export type ChatProviderId = Exclude<ChatParticipant, 'user'>

/**
 * Un mensaje individual en el chat.
 */
export interface ChatMessage {
    /** ID único del mensaje. */
    id: string
    /** Quién escribe este mensaje. */
    participant: ChatParticipant
    /** Contenido de texto del mensaje. */
    content: string
    /** Timestamp ISO de creación. */
    timestamp: Date
    /** Si true, la burbuja muestra estado de loading (puntos animados). */
    isLoading?: boolean
    /** Mensaje de error si la llamada a la IA falló. */
    error?: string
}

/**
 * Contexto del repo activo que se inyecta como system prompt base.
 */
export interface RepoContext {
    /** Nombre del repositorio. */
    repoName: string
    /** Descripción del proyecto. */
    description: string
    /** Stack tecnológico detectado (lenguajes/frameworks). */
    stack: string[]
    /** Número de issues abiertos. */
    openIssues: number
    /** Número de PRs abiertos. */
    openPRs: number
}

/**
 * Un plan generado por una IA a partir del historial.
 */
export interface GeneratedPlan {
    /** Contenido markdown del plan. */
    content: string
    /** IA que generó el plan. */
    generatedBy: ChatParticipant
    /** Timestamp ISO de generación. */
    generatedAt: Date
}

/**
 * Una sesión de chat PLAN.
 */
export interface ChatSession {
    /** ID único de la sesión. */
    id: string
    /** Timestamp ISO de creación. */
    createdAt: Date
    /** Título para mostrar en el historial (primeros caracteres del primer mensaje). */
    title: string
    /** Contexto del repo activo, o null si no hay ninguno. */
    repoContext: RepoContext | null
    /** Mensajes de la conversación. */
    messages: ChatMessage[]
    /** Plan generado, o null si aún no se generó. */
    plan: GeneratedPlan | null
}