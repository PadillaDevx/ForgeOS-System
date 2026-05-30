/**
 * @file translations.ts
 * @description Application translations for Spanish (default) and English.
 */

export type Language = 'es' | 'en'

export type TranslationKey =
    // Auth
    | 'auth.title'
    | 'auth.subtitle'
    | 'auth.connect'
    | 'auth.connecting'
    | 'auth.waitingCode'
    | 'auth.openGitHub'
    | 'auth.copyCode'
    | 'auth.copied'
    | 'auth.cancel'
    | 'auth.error'
    | 'auth.retry'
    | 'auth.howToConnect'
    | 'auth.timeout'
    | 'auth.helpTitle'
    | 'auth.helpClose'
    | 'auth.helpStep1'
    | 'auth.helpStep2'
    | 'auth.helpStep3'
    | 'auth.helpStep4'
    | 'auth.savedAccounts'
    | 'auth.switchProfile'
    | 'auth.deleteProfile'
    | 'auth.addAccount'
    | 'auth.description'
    | 'auth.enterCode'
    | 'auth.waiting'
    // Nav
    | 'nav.repos'
    | 'nav.session'
    | 'nav.history'
    | 'nav.metrics'
    | 'nav.logout'
    | 'nav.projects'
    // Repos
    | 'repos.title'
    | 'repos.search'
    | 'repos.empty'
    | 'repos.loading'
    | 'repos.error'
    // Issues
    | 'issues.title'
    | 'issues.back'
    | 'issues.empty'
    | 'issues.loading'
    | 'issues.start'
    | 'issues.open'
    | 'issues.closed'
    // Session
    | 'session.title'
    | 'session.pause'
    | 'session.resume'
    | 'session.end'
    | 'session.checklist'
    | 'session.addItem'
    | 'session.notes'
    | 'session.notesPlaceholder'
    | 'session.endModal.title'
    | 'session.endModal.resultLabel'
    | 'session.endModal.resultPlaceholder'
    | 'session.endModal.confirm'
    | 'session.endModal.cancel'
    | 'session.noActive'
    | 'session.goToRepos'
    | 'session.project'
    | 'session.noProject'
    | 'session.modal.accept'
    // History
    | 'history.title'
    | 'history.empty'
    | 'history.allRepos'
    | 'history.sessions'
    | 'history.session'
    | 'history.paused'
    | 'history.loading'
    | 'history.error'
    | 'history.deleteSession'
    | 'history.clearAll'
    | 'history.clearAllConfirm'
    | 'session.recentSessions'
    | 'session.viewAll'
    // Metrics
    | 'metrics.title'
    | 'metrics.subtitle'
    | 'metrics.totalTime'
    | 'metrics.today'
    | 'metrics.activeRepos'
    | 'metrics.checklistRate'
    | 'metrics.weeklyActivity'
    | 'metrics.timeByRepo'
    | 'metrics.repositories'
    | 'metrics.loading'
    | 'metrics.noData'
    | 'metrics.timeInvested'
    | 'metrics.sessions'
    | 'metrics.dailyProgress'
    | 'metrics.unstableModules'
    | 'metrics.noActivity'
    | 'metrics.allStable'
    // Common
    | 'common.loading'
    | 'common.error'
    | 'common.retry'
    | 'common.noData'
    | 'common.total'
    // Projects
    | 'projects.title'
    | 'projects.newProject'
    | 'projects.empty'
    | 'projects.emptyHint'
    | 'projects.create'
    | 'projects.name'
    | 'projects.namePlaceholder'
    | 'projects.description'
    | 'projects.descriptionPlaceholder'
    | 'projects.typeGithub'
    | 'projects.typeLocal'
    | 'projects.selectRepo'
    | 'projects.searchRepo'
    | 'projects.delete'
    | 'projects.created'
    | 'projects.updated'
    | 'projects.archive'
    | 'projects.edit'
    | 'projects.save'
    | 'projects.cancel'
    | 'projects.color'
    | 'projects.icon'
    | 'projects.tags'
    | 'projects.tagsPlaceholder'
    | 'projects.repo'
    | 'projects.status'
    | 'projects.status.active'
    | 'projects.status.paused'
    | 'projects.status.completed'
    | 'projects.status.archived'
    | 'projects.filter.all'
    | 'projects.validationProgress'
    | 'projects.tagsHelp'
    | 'projects.optional'
    | 'projects.deleteConfirm.title'
    | 'projects.deleteConfirm.message'
    | 'projects.deleteConfirm.confirm'
    | 'projects.errorLoad'
    | 'projects.errorCreate'
    | 'projects.errorDelete'
    | 'projects.errorUpdate'
    | 'projects.tabs.general'
    | 'projects.tabs.github'
    | 'projects.tabs.issues'
    | 'projects.tabs.sessions'
    | 'projects.tabs.validation'
    | 'projects.notFound'
    | 'projects.notFoundHint'
    | 'projects.backToProjects'
    | 'projects.back'
    | 'projects.createdAt'
    | 'projects.updatedAt'
    | 'projects.archiveSection'
    | 'projects.archiveConfirm'
    | 'projects.archiveCancel'
    | 'projects.archiveDo'
    | 'projects.noRepo'
    | 'projects.noRepoHint'
    | 'projects.goToGeneral'
    | 'projects.openInGitHub'
    | 'projects.stars'
    | 'projects.openIssues'
    | 'projects.lastUpdated'
    | 'projects.noSessions'
    | 'projects.noSessionsHint'
    | 'projects.totalTime'
    | 'projects.startSession'
    | 'projects.comingSoon'
    | 'projects.comingSoonHint'
    | 'projects.sessionsLoadError'
    // Validation
    | 'validation.status.pending'
    | 'validation.status.ok'
    | 'validation.status.broken'
    | 'validation.status.partial'
    | 'validation.status.unvalidated'
    | 'validation.criticality.critical'
    | 'validation.criticality.high'
    | 'validation.criticality.normal'
    | 'validation.criticality.low'
    | 'validation.addPhase'
    | 'validation.addItem'
    | 'validation.importJson'
    | 'validation.loadTemplate'
    | 'validation.emptyPhases'
    | 'validation.emptyPhasesHint'
    | 'validation.deletePhase'
    | 'validation.deleteItem'
    | 'validation.removeFromPhase'
    | 'validation.total'
    | 'validation.completed'
    | 'validation.progress'
    | 'validation.criticalPending'
    | 'validation.notes'
    | 'validation.notesPlaceholder'
    | 'validation.phaseNamePlaceholder'
    | 'validation.itemTextPlaceholder'
    | 'validation.importPreview'
    | 'validation.importAppend'
    | 'validation.importReplace'
    | 'validation.importConfirm'
    | 'validation.importError'
    | 'validation.templates'
    | 'validation.saveAsTemplate'
    | 'validation.templateName'
    | 'validation.templateNamePlaceholder'
    | 'validation.templateDescription'
    | 'validation.templateDescriptionPlaceholder'
    | 'validation.templateApplied'
    | 'validation.templateSaved'
    | 'validation.noTemplates'
    | 'validation.noTemplatesHint'
    | 'validation.deleteTemplate'
    | 'validation.applyTemplate'
    | 'validation.phaseCount'
    | 'validation.itemCount'
    | 'validation.appendMode'
    | 'validation.replaceMode'
    // TopBar
    | 'topbar.searchPlaceholder'
    // Dashboard
    | 'nav.dashboard'
    | 'dashboard.greetingMorning'
    | 'dashboard.greetingAfternoon'
    | 'dashboard.greetingEvening'
    | 'dashboard.subtitle'
    | 'dashboard.timeToday'
    | 'dashboard.completedSessions'
    | 'dashboard.focusScore'
    | 'dashboard.validations'
    | 'dashboard.activeRepos'
    | 'dashboard.viewAll'
    | 'dashboard.recentIssues'
    | 'dashboard.viewAllIssues'
    | 'dashboard.noErrors'
    | 'dashboard.todayCount'
    | 'dashboard.startSession'
    | 'dashboard.priority.high'
    | 'dashboard.priority.medium'
    | 'dashboard.priority.low'
    // Repos filters
    | 'repos.filter.language'
    | 'repos.filter.lastPush'
    | 'repos.filter.mostRecent'
    | 'repos.filter.openIssues'
    | 'repos.filter.stars'
    | 'repos.filter.all'
    // Session timer
    | 'session.timerLabel'
    | 'session.startSession'
    | 'session.endValidate'
    // Nav AI
    | 'nav.ai'
    // AI Command Center
    | 'ai.title'
    | 'ai.subtitle'
    | 'ai.syncAll'
    | 'ai.configure'
    | 'ai.sync'
    | 'ai.connected'
    | 'ai.disconnected'
    | 'ai.connectionError'
    | 'ai.comingSoon'
    | 'ai.viewDashboard'
    | 'ai.activeProviders'
    | 'ai.comingSoonProviders'
    | 'ai.configModal.title'
    | 'ai.configModal.apiKey'
    | 'ai.configModal.apiKeyPlaceholder'
    | 'ai.configModal.save'
    | 'ai.configModal.delete'
    | 'ai.provider.minimax.description'
    | 'ai.provider.copilot.description'
    | 'ai.provider.codex.description'
    | 'ai.provider.claudeCode.description'
    | 'ai.usage.used'
    | 'ai.usage.limit'
    | 'ai.usage.remaining'
    | 'ai.usage.resetDate'
    | 'ai.usage.estimatedCost'
    | 'ai.usage.lastSync'
    | 'ai.usage.noData'
    | 'ai.usage.notConfigured'
    | 'ai.provider.openai.description'
    | 'ai.configModal.monthlyBudget'
    | 'ai.configModal.monthlyBudgetPlaceholder'
    | 'ai.configModal.monthlyBudgetHint'
    | 'ai.usage.currentCost'
    | 'ai.usage.monthlyBudget'
    | 'ai.usage.totalTokens'
    // Notifications
    | 'notifications.title'
    | 'notifications.empty'
    | 'notifications.markAllRead'
    | 'notifications.loading'
    | 'notifications.viewOnGitHub'

export const translations: Record<Language, Record<TranslationKey, string>> = {
    es: {
        // Auth
        'auth.title': 'Bienvenido a DevTrack',
        'auth.subtitle': 'Conecta tu cuenta de GitHub para comenzar',
        'auth.connect': 'Conectar con GitHub',
        'auth.connecting': 'Conectando…',
        'auth.waitingCode': 'Ingresa el código en GitHub',
        'auth.openGitHub': 'Abrir github.com/login/device',
        'auth.copyCode': 'Copiar código',
        'auth.copied': '¡Copiado!',
        'auth.cancel': 'Cancelar',
        'auth.error': 'Error de autenticación',
        'auth.retry': 'Reintentar',
        'auth.howToConnect': '¿Cómo conectar mi GitHub?',
        'auth.timeout': 'El código expiró. Por favor, intenta de nuevo.',
        'auth.helpTitle': 'Cómo conectar tu GitHub',
        'auth.helpClose': 'Entendido',
        'auth.helpStep1': 'Haz clic en "Conectar con GitHub"',
        'auth.helpStep2': 'Se generará un código único (ej: ABCD-1234)',
        'auth.helpStep3': 'Copia el código y ábrelo en github.com/login/device',
        'auth.helpStep4': 'Autoriza DevTrack y serás autenticado automáticamente',
        'auth.savedAccounts': 'Cuentas guardadas',
        'auth.switchProfile': 'Entrar',
        'auth.deleteProfile': 'Eliminar cuenta',
        'auth.addAccount': '+ Agregar otra cuenta',
        'auth.description': 'Conecta tu cuenta de GitHub para rastrear tu actividad de desarrollo.',
        'auth.enterCode': 'Ingresa el código en',
        'auth.waiting': 'Esperando autorización…',
        // Nav
        'nav.repos': 'Repositorios',
        'nav.session': 'Sesión activa',
        'nav.history': 'Historial',
        'nav.metrics': 'Métricas',
        'nav.logout': 'Cerrar sesión',
        'nav.projects': 'Proyectos',
        // Repos
        'repos.title': 'Repositorios',
        'repos.search': 'Buscar repositorios…',
        'repos.empty': 'No se encontraron repositorios',
        'repos.loading': 'Cargando repositorios…',
        'repos.error': 'Error al cargar repositorios',
        // Issues
        'issues.title': 'Issues',
        'issues.back': 'Volver',
        'issues.empty': 'No hay issues abiertos',
        'issues.loading': 'Cargando issues…',
        'issues.start': 'Iniciar',
        'issues.open': 'Abierto',
        'issues.closed': 'Cerrado',
        // Session
        'session.title': 'Sesión activa',
        'session.pause': 'Pausar',
        'session.resume': 'Reanudar',
        'session.end': 'Finalizar sesión',
        'session.checklist': 'Lista de tareas',
        'session.addItem': 'Agregar tarea…',
        'session.notes': 'Notas',
        'session.notesPlaceholder': 'Escribe tus notas aquí…',
        'session.endModal.title': '¿Finalizar sesión?',
        'session.endModal.resultLabel': 'Resultado (opcional)',
        'session.endModal.resultPlaceholder': '¿Qué lograste en esta sesión?',
        'session.endModal.confirm': 'Finalizar',
        'session.endModal.cancel': 'Cancelar',
        'session.noActive': 'No hay sesión activa',
        'session.goToRepos': 'Ir a repositorios',
        'session.project': 'Proyecto',
        'session.noProject': 'Sin proyecto',
        'session.modal.accept': 'Aceptar',
        // History
        'history.title': 'Historial',
        'history.empty': 'No hay sesiones aún — ¡empieza a trabajar!',
        'history.allRepos': 'Todos los repositorios',
        'history.sessions': 'sesiones',
        'history.session': 'sesión',
        'history.paused': 'Pausada',
        'history.loading': 'Cargando historial…',
        'history.error': 'Error al cargar el historial',
        'history.deleteSession': 'Eliminar sesión',
        'history.clearAll': 'Borrar historial',
        'history.clearAllConfirm': '¿Borrar todo el historial de sesiones? Esta acción no se puede deshacer.',
        'session.recentSessions': 'Sesiones recientes',
        'session.viewAll': 'Ver historial completo',
        // Metrics
        'metrics.title': 'Métricas',
        'metrics.subtitle': 'Tu actividad de desarrollo',
        'metrics.totalTime': 'Tiempo total',
        'metrics.today': 'Hoy',
        'metrics.activeRepos': 'Repos activos',
        'metrics.checklistRate': 'Tareas completadas',
        'metrics.weeklyActivity': 'Actividad semanal',
        'metrics.timeByRepo': 'Tiempo por repositorio',
        'metrics.repositories': 'Repositorios',
        'metrics.loading': 'Cargando métricas…',
        'metrics.noData': 'Sin datos disponibles',
        'metrics.timeInvested': 'Tiempo invertido',
        'metrics.sessions': 'Sesiones',
        'metrics.dailyProgress': 'Progreso diario de validación',
        'metrics.unstableModules': 'Módulos inestables',
        'metrics.noActivity': 'Sin actividad registrada',
        'metrics.allStable': '¡Todas las fases se ven estables!',
        // Common
        'common.loading': 'Cargando…',
        'common.error': 'Ocurrió un error',
        'common.retry': 'Reintentar',
        'common.noData': 'Sin datos',
        'common.total': 'total',
        // Projects
        'projects.title': 'Proyectos',
        'projects.newProject': 'Nuevo proyecto',
        'projects.empty': 'No tienes proyectos aún',
        'projects.emptyHint': 'Crea tu primer proyecto',
        'projects.create': 'Crear proyecto',
        'projects.name': 'Nombre',
        'projects.namePlaceholder': 'Mi proyecto',
        'projects.description': 'Descripción',
        'projects.descriptionPlaceholder': 'Descripción opcional...',
        'projects.typeGithub': 'GitHub',
        'projects.typeLocal': 'Local',
        'projects.selectRepo': 'Seleccionar repositorio',
        'projects.searchRepo': 'Buscar repositorio...',
        'projects.delete': 'Eliminar',
        'projects.created': 'Creado',
        'projects.updated': 'Actualizado',
        'projects.archive': 'Archivar',
        'projects.edit': 'Editar',
        'projects.save': 'Guardar',
        'projects.cancel': 'Cancelar',
        'projects.color': 'Color',
        'projects.icon': 'Icono',
        'projects.tags': 'Etiquetas',
        'projects.tagsPlaceholder': 'Añadir etiqueta…',
        'projects.repo': 'Repositorio',
        'projects.status': 'Estado',
        'projects.status.active': 'Activo',
        'projects.status.paused': 'Pausado',
        'projects.status.completed': 'Completado',
        'projects.status.archived': 'Archivado',
        'projects.filter.all': 'Todos',
        'projects.validationProgress': 'Progreso',
        'projects.tagsHelp': 'Separa las etiquetas con comas',
        'projects.optional': '(opcional)',
        'projects.deleteConfirm.title': '¿Eliminar proyecto?',
        'projects.deleteConfirm.message': 'Esta acción no se puede deshacer.',
        'projects.deleteConfirm.confirm': 'Eliminar',
        'projects.errorLoad': 'Error al cargar los proyectos',
        'projects.errorCreate': 'Error al crear el proyecto',
        'projects.errorDelete': 'Error al eliminar el proyecto',
        'projects.errorUpdate': 'Error al guardar los cambios',
        'projects.tabs.general': 'General',
        'projects.tabs.github': 'GitHub',
        'projects.tabs.issues': 'Issues',
        'projects.tabs.sessions': 'Sesiones',
        'projects.tabs.validation': 'Validación',
        'projects.notFound': 'Proyecto no encontrado',
        'projects.notFoundHint': 'El proyecto que buscas no existe o fue eliminado.',
        'projects.backToProjects': 'Volver a proyectos',
        'projects.back': 'Volver',
        'projects.createdAt': 'Creado',
        'projects.updatedAt': 'Actualizado',
        'projects.archiveSection': 'Zona peligrosa',
        'projects.archiveConfirm': '¿Archivar este proyecto?',
        'projects.archiveCancel': 'Cancelar',
        'projects.archiveDo': 'Archivar proyecto',
        'projects.noRepo': 'Sin repositorio vinculado',
        'projects.noRepoHint': 'Vincula un repositorio de GitHub para ver información en tiempo real.',
        'projects.goToGeneral': 'Ir a General',
        'projects.openInGitHub': 'Abrir en GitHub',
        'projects.stars': 'Estrellas',
        'projects.openIssues': 'Issues abiertos',
        'projects.lastUpdated': 'Última actualización',
        'projects.noSessions': 'Sin sesiones de trabajo',
        'projects.noSessionsHint': 'Las sesiones de trabajo vinculadas a este proyecto aparecerán aquí.',
        'projects.totalTime': 'Tiempo total',
        'projects.startSession': 'Iniciar sesión',
        'projects.comingSoon': 'Próximamente',
        'projects.comingSoonHint': 'La pestaña de Validación estará disponible en la Feature 5.',
        'projects.sessionsLoadError': 'Error al cargar sesiones',
        // Validation
        'validation.status.pending': 'Pendiente',
        'validation.status.ok': 'OK',
        'validation.status.broken': 'Roto',
        'validation.status.partial': 'Parcial',
        'validation.status.unvalidated': 'Sin validar',
        'validation.criticality.critical': 'Crítico',
        'validation.criticality.high': 'Alto',
        'validation.criticality.normal': 'Normal',
        'validation.criticality.low': 'Bajo',
        'validation.addPhase': 'Añadir fase',
        'validation.addItem': 'Añadir ítem',
        'validation.importJson': 'Importar JSON',
        'validation.loadTemplate': 'Cargar plantilla',
        'validation.emptyPhases': 'Sin fases de validación',
        'validation.emptyPhasesHint': 'Agrega una fase para empezar a rastrear puntos de validación.',
        'validation.deletePhase': 'Eliminar fase',
        'validation.deleteItem': 'Eliminar ítem',
        'validation.removeFromPhase': 'Quitar de la fase',
        'validation.total': 'Total',
        'validation.completed': 'Completados',
        'validation.progress': 'Progreso',
        'validation.criticalPending': 'Críticos pendientes',
        'validation.notes': 'Notas',
        'validation.notesPlaceholder': 'Añade notas…',
        'validation.phaseNamePlaceholder': 'Nombre de la fase…',
        'validation.itemTextPlaceholder': 'Texto del ítem…',
        'validation.importPreview': 'Vista previa de importación',
        'validation.importAppend': 'Agregar a existentes',
        'validation.importReplace': 'Reemplazar todas las fases',
        'validation.importConfirm': 'Importar',
        'validation.importError': 'Archivo JSON inválido',
        'validation.templates': 'Plantillas',
        'validation.saveAsTemplate': 'Guardar como plantilla',
        'validation.templateName': 'Nombre de la plantilla',
        'validation.templateNamePlaceholder': 'Mi plantilla…',
        'validation.templateDescription': 'Descripción (opcional)',
        'validation.templateDescriptionPlaceholder': 'Descripción de la plantilla…',
        'validation.templateApplied': 'Plantilla aplicada',
        'validation.templateSaved': 'Plantilla guardada',
        'validation.noTemplates': 'Sin plantillas guardadas',
        'validation.noTemplatesHint': 'Guarda la configuración actual como plantilla para reutilizarla.',
        'validation.deleteTemplate': 'Eliminar plantilla',
        'validation.applyTemplate': 'Aplicar',
        'validation.phaseCount': 'fases',
        'validation.itemCount': 'ítems',
        'validation.appendMode': 'Agregar a existentes',
        'validation.replaceMode': 'Reemplazar todo',
        'topbar.searchPlaceholder': 'Buscar…',
        'nav.dashboard': 'Dashboard',
        'dashboard.greetingMorning': 'Buenos días,',
        'dashboard.greetingAfternoon': 'Buenas tardes,',
        'dashboard.greetingEvening': 'Buenas noches,',
        'dashboard.subtitle': '¿Qué vamos a construir hoy? Tu código te espera.',
        'dashboard.timeToday': 'Tiempo hoy',
        'dashboard.completedSessions': 'Sesiones completadas',
        'dashboard.focusScore': 'Focus score',
        'dashboard.validations': 'Validaciones',
        'dashboard.activeRepos': 'Repositorios activos',
        'dashboard.viewAll': 'Ver todos',
        'dashboard.recentIssues': 'Issues recientes',
        'dashboard.viewAllIssues': 'Ver todos los issues',
        'dashboard.noErrors': 'Sin errores',
        'dashboard.todayCount': 'hoy',
        'dashboard.startSession': 'Start session',
        'dashboard.priority.high': 'Alta',
        'dashboard.priority.medium': 'Media',
        'dashboard.priority.low': 'Baja',
        'repos.filter.language': 'Lenguaje',
        'repos.filter.lastPush': 'Último push',
        'repos.filter.mostRecent': 'Más recientes',
        'repos.filter.openIssues': 'Open Issues',
        'repos.filter.stars': 'Estrellas',
        'repos.filter.all': 'Todos',
        'session.timerLabel': 'Tiempo de sesión',
        'session.startSession': 'Iniciar sesión',
        'session.endValidate': 'Finalizar y validar',
        // AI Command Center
        'nav.ai': 'IA',
        'ai.title': 'Centro de IA',
        'ai.subtitle': 'Monitorea el uso de tus proveedores de IA',
        'ai.syncAll': 'Sincronizar todo',
        'ai.configure': 'Configurar',
        'ai.sync': 'Sincronizar',
        'ai.connected': 'Conectado',
        'ai.disconnected': 'Desconectado',
        'ai.connectionError': 'Error de conexión',
        'ai.comingSoon': 'Próximamente',
        'ai.viewDashboard': 'Abrir dashboard oficial',
        'ai.activeProviders': 'Proveedores activos',
        'ai.comingSoonProviders': 'Próximamente',
        'ai.configModal.title': 'Configurar proveedor',
        'ai.configModal.apiKey': 'API Key',
        'ai.configModal.apiKeyPlaceholder': 'Pega tu API key aquí',
        'ai.configModal.save': 'Guardar',
        'ai.configModal.delete': 'Eliminar key',
        'ai.provider.minimax.description': 'Plataforma de modelos de lenguaje con plan de tokens',
        'ai.provider.copilot.description': 'Premium requests de GitHub Copilot',
        'ai.provider.codex.description': 'Asistente de programación de OpenAI',
        'ai.provider.claudeCode.description': 'Asistente CLI de Anthropic para programación',
        'ai.usage.used': 'Usado',
        'ai.usage.limit': 'Límite',
        'ai.usage.remaining': 'Restante',
        'ai.usage.resetDate': 'Reinicio',
        'ai.usage.estimatedCost': 'Costo estimado',
        'ai.usage.lastSync': 'Última sync',
        'ai.usage.noData': 'Sin datos — sincroniza para ver el uso',
        'ai.usage.notConfigured': 'Configura tu API key para empezar',
        'ai.provider.openai.description': 'Solo disponible para cuentas empresariales de OpenAI',
        'ai.configModal.monthlyBudget': 'Presupuesto mensual (USD)',
        'ai.configModal.monthlyBudgetPlaceholder': 'ej. 10',
        'ai.configModal.monthlyBudgetHint': 'ForgeOS calcula el % de uso comparando los costos reales con este límite',
        'ai.usage.currentCost': 'Costo actual',
        'ai.usage.monthlyBudget': 'Presupuesto',
        'ai.usage.totalTokens': 'Tokens',
        // Notifications
        'notifications.title': 'Notificaciones',
        'notifications.empty': 'Todo al día — no hay notificaciones nuevas.',
        'notifications.markAllRead': 'Marcar todas como leídas',
        'notifications.loading': 'Cargando notificaciones…',
        'notifications.viewOnGitHub': 'Ver en GitHub',
    },
    en: {
        // Auth
        'auth.title': 'Welcome to DevTrack',
        'auth.subtitle': 'Connect your GitHub account to get started',
        'auth.connect': 'Connect with GitHub',
        'auth.connecting': 'Connecting…',
        'auth.waitingCode': 'Enter the code on GitHub',
        'auth.openGitHub': 'Open github.com/login/device',
        'auth.copyCode': 'Copy code',
        'auth.copied': 'Copied!',
        'auth.cancel': 'Cancel',
        'auth.error': 'Authentication error',
        'auth.retry': 'Retry',
        'auth.howToConnect': 'How to connect my GitHub?',
        'auth.timeout': 'The code expired. Please try again.',
        'auth.helpTitle': 'How to connect your GitHub',
        'auth.helpClose': 'Got it',
        'auth.helpStep1': 'Click "Connect with GitHub"',
        'auth.helpStep2': 'A unique code will be generated (e.g. ABCD-1234)',
        'auth.helpStep3': 'Copy the code and open github.com/login/device',
        'auth.helpStep4': 'Authorize DevTrack and you will be authenticated automatically',
        'auth.savedAccounts': 'Saved accounts',
        'auth.switchProfile': 'Sign in',
        'auth.deleteProfile': 'Remove account',
        'auth.addAccount': '+ Add another account',
        'auth.description': 'Connect your GitHub account to track your development activity.',
        'auth.enterCode': 'Enter the code at',
        'auth.waiting': 'Waiting for authorization…',
        // Nav
        'nav.repos': 'Repositories',
        'nav.session': 'Active Session',
        'nav.history': 'History',
        'nav.metrics': 'Metrics',
        'nav.logout': 'Log out',
        'nav.projects': 'Projects',
        // Repos
        'repos.title': 'Repositories',
        'repos.search': 'Search repositories…',
        'repos.empty': 'No repositories found',
        'repos.loading': 'Loading repositories…',
        'repos.error': 'Error loading repositories',
        // Issues
        'issues.title': 'Issues',
        'issues.back': 'Back',
        'issues.empty': 'No open issues',
        'issues.loading': 'Loading issues…',
        'issues.start': 'Start',
        'issues.open': 'Open',
        'issues.closed': 'Closed',
        // Session
        'session.title': 'Active Session',
        'session.pause': 'Pause',
        'session.resume': 'Resume',
        'session.end': 'End session',
        'session.checklist': 'Task checklist',
        'session.addItem': 'Add task…',
        'session.notes': 'Notes',
        'session.notesPlaceholder': 'Write your notes here…',
        'session.endModal.title': 'End session?',
        'session.endModal.resultLabel': 'Result (optional)',
        'session.endModal.resultPlaceholder': 'What did you accomplish in this session?',
        'session.endModal.confirm': 'End session',
        'session.endModal.cancel': 'Cancel',
        'session.noActive': 'No active session',
        'session.goToRepos': 'Go to repositories',
        'session.project': 'Project',
        'session.noProject': 'No project',
        'session.modal.accept': 'Accept',
        // History
        'history.title': 'History',
        'history.empty': 'No sessions yet — start working!',
        'history.allRepos': 'All repositories',
        'history.sessions': 'sessions',
        'history.session': 'session',
        'history.paused': 'Paused',
        'history.loading': 'Loading history…',
        'history.error': 'Error loading history',
        'history.deleteSession': 'Delete session',
        'history.clearAll': 'Clear history',
        'history.clearAllConfirm': 'Clear all session history? This action cannot be undone.',
        'session.recentSessions': 'Recent sessions',
        'session.viewAll': 'View full history',
        // Metrics
        'metrics.title': 'Metrics',
        'metrics.subtitle': 'Your development activity',
        'metrics.totalTime': 'Total time',
        'metrics.today': 'Today',
        'metrics.activeRepos': 'Active repos',
        'metrics.checklistRate': 'Checklist rate',
        'metrics.weeklyActivity': 'Weekly Activity',
        'metrics.timeByRepo': 'Time by Repository',
        'metrics.repositories': 'Repositories',
        'metrics.loading': 'Loading metrics…',
        'metrics.noData': 'No data available',
        'metrics.timeInvested': 'Time invested',
        'metrics.sessions': 'Sessions',
        'metrics.dailyProgress': 'Daily validation progress',
        'metrics.unstableModules': 'Unstable modules',
        'metrics.noActivity': 'No activity recorded yet',
        'metrics.allStable': 'All phases look stable!',
        // Common
        'common.loading': 'Loading…',
        'common.error': 'An error occurred',
        'common.retry': 'Retry',
        'common.noData': 'No data',
        'common.total': 'total',
        // Projects
        'projects.title': 'Projects',
        'projects.newProject': 'New project',
        'projects.empty': 'No projects yet',
        'projects.emptyHint': 'Create your first project',
        'projects.create': 'Create project',
        'projects.name': 'Name',
        'projects.namePlaceholder': 'My project',
        'projects.description': 'Description',
        'projects.descriptionPlaceholder': 'Optional description...',
        'projects.typeGithub': 'GitHub',
        'projects.typeLocal': 'Local',
        'projects.selectRepo': 'Select repository',
        'projects.searchRepo': 'Search repository...',
        'projects.delete': 'Delete',
        'projects.created': 'Created',
        'projects.updated': 'Updated',
        'projects.archive': 'Archive',
        'projects.edit': 'Edit',
        'projects.save': 'Save',
        'projects.cancel': 'Cancel',
        'projects.color': 'Color',
        'projects.icon': 'Icon',
        'projects.tags': 'Tags',
        'projects.tagsPlaceholder': 'Add tag…',
        'projects.repo': 'Repository',
        'projects.status': 'Status',
        'projects.status.active': 'Active',
        'projects.status.paused': 'Paused',
        'projects.status.completed': 'Completed',
        'projects.status.archived': 'Archived',
        'projects.filter.all': 'All',
        'projects.validationProgress': 'Progress',
        'projects.tagsHelp': 'Separate tags with commas',
        'projects.optional': '(optional)',
        'projects.deleteConfirm.title': 'Delete project?',
        'projects.deleteConfirm.message': 'This action cannot be undone.',
        'projects.deleteConfirm.confirm': 'Delete',
        'projects.errorLoad': 'Failed to load projects',
        'projects.errorCreate': 'Failed to create project',
        'projects.errorDelete': 'Failed to delete project',
        'projects.errorUpdate': 'Failed to save changes',
        'projects.tabs.general': 'General',
        'projects.tabs.github': 'GitHub',
        'projects.tabs.issues': 'Issues',
        'projects.tabs.sessions': 'Sessions',
        'projects.tabs.validation': 'Validation',
        'projects.notFound': 'Project not found',
        'projects.notFoundHint': 'The project you are looking for does not exist or was deleted.',
        'projects.backToProjects': 'Back to projects',
        'projects.back': 'Back',
        'projects.createdAt': 'Created',
        'projects.updatedAt': 'Updated',
        'projects.archiveSection': 'Danger zone',
        'projects.archiveConfirm': 'Archive this project?',
        'projects.archiveCancel': 'Cancel',
        'projects.archiveDo': 'Archive project',
        'projects.noRepo': 'No repository linked',
        'projects.noRepoHint': 'Link a GitHub repository to see real-time information.',
        'projects.goToGeneral': 'Go to General',
        'projects.openInGitHub': 'Open in GitHub',
        'projects.stars': 'Stars',
        'projects.openIssues': 'Open issues',
        'projects.lastUpdated': 'Last updated',
        'projects.noSessions': 'No work sessions',
        'projects.noSessionsHint': 'Work sessions linked to this project will appear here.',
        'projects.totalTime': 'Total time',
        'projects.startSession': 'Start session',
        'projects.comingSoon': 'Coming soon',
        'projects.comingSoonHint': 'The Validation tab will be available in Feature 5.',
        'projects.sessionsLoadError': 'Error loading sessions',
        // Validation
        'validation.status.pending': 'Pending',
        'validation.status.ok': 'OK',
        'validation.status.broken': 'Broken',
        'validation.status.partial': 'Partial',
        'validation.status.unvalidated': 'Unvalidated',
        'validation.criticality.critical': 'Critical',
        'validation.criticality.high': 'High',
        'validation.criticality.normal': 'Normal',
        'validation.criticality.low': 'Low',
        'validation.addPhase': 'Add Phase',
        'validation.addItem': 'Add Item',
        'validation.importJson': 'Import JSON',
        'validation.loadTemplate': 'Load Template',
        'validation.emptyPhases': 'No validation phases yet',
        'validation.emptyPhasesHint': 'Add a phase to start tracking validation checkpoints.',
        'validation.deletePhase': 'Delete phase',
        'validation.deleteItem': 'Delete item',
        'validation.removeFromPhase': 'Remove from phase',
        'validation.total': 'Total',
        'validation.completed': 'Completed',
        'validation.progress': 'Progress',
        'validation.criticalPending': 'Critical pending',
        'validation.notes': 'Notes',
        'validation.notesPlaceholder': 'Add notes…',
        'validation.phaseNamePlaceholder': 'Phase name…',
        'validation.itemTextPlaceholder': 'Item text…',
        'validation.importPreview': 'Import Preview',
        'validation.importAppend': 'Append to existing',
        'validation.importReplace': 'Replace all phases',
        'validation.importConfirm': 'Import',
        'validation.importError': 'Invalid JSON file',
        'validation.templates': 'Templates',
        'validation.saveAsTemplate': 'Save as Template',
        'validation.templateName': 'Template name',
        'validation.templateNamePlaceholder': 'My template…',
        'validation.templateDescription': 'Description (optional)',
        'validation.templateDescriptionPlaceholder': 'Template description…',
        'validation.templateApplied': 'Template applied',
        'validation.templateSaved': 'Template saved',
        'validation.noTemplates': 'No templates saved yet',
        'validation.noTemplatesHint': 'Save your current setup as a template to reuse it.',
        'validation.deleteTemplate': 'Delete template',
        'validation.applyTemplate': 'Apply',
        'validation.phaseCount': 'phases',
        'validation.itemCount': 'items',
        'validation.appendMode': 'Append to existing',
        'validation.replaceMode': 'Replace all',
        'topbar.searchPlaceholder': 'Search…',
        'nav.dashboard': 'Dashboard',
        'dashboard.greetingMorning': 'Good morning,',
        'dashboard.greetingAfternoon': 'Good afternoon,',
        'dashboard.greetingEvening': 'Good evening,',
        'dashboard.subtitle': "What are we building today? Your code is waiting.",
        'dashboard.timeToday': 'Time today',
        'dashboard.completedSessions': 'Completed sessions',
        'dashboard.focusScore': 'Focus score',
        'dashboard.validations': 'Validations',
        'dashboard.activeRepos': 'Active repos',
        'dashboard.viewAll': 'View all',
        'dashboard.recentIssues': 'Recent issues',
        'dashboard.viewAllIssues': 'View all issues',
        'dashboard.noErrors': 'No errors',
        'dashboard.todayCount': 'today',
        'dashboard.startSession': 'Start session',
        'dashboard.priority.high': 'High',
        'dashboard.priority.medium': 'Medium',
        'dashboard.priority.low': 'Low',
        'repos.filter.language': 'Language',
        'repos.filter.lastPush': 'Last push',
        'repos.filter.mostRecent': 'Most recent',
        'repos.filter.openIssues': 'Open issues',
        'repos.filter.stars': 'Stars',
        'repos.filter.all': 'All',
        'session.timerLabel': 'Session time',
        'session.startSession': 'Start session',
        'session.endValidate': 'End & validate',
        // AI Command Center
        'nav.ai': 'AI',
        'ai.title': 'AI Command Center',
        'ai.subtitle': 'Monitor your AI provider usage',
        'ai.syncAll': 'Sync all',
        'ai.configure': 'Configure',
        'ai.sync': 'Sync',
        'ai.connected': 'Connected',
        'ai.disconnected': 'Disconnected',
        'ai.connectionError': 'Connection error',
        'ai.comingSoon': 'Coming soon',
        'ai.viewDashboard': 'Open official dashboard',
        'ai.activeProviders': 'Active providers',
        'ai.comingSoonProviders': 'Coming soon',
        'ai.configModal.title': 'Configure provider',
        'ai.configModal.apiKey': 'API Key',
        'ai.configModal.apiKeyPlaceholder': 'Paste your API key here',
        'ai.configModal.save': 'Save',
        'ai.configModal.delete': 'Delete key',
        'ai.provider.minimax.description': 'Language model platform with token plan',
        'ai.provider.copilot.description': 'GitHub Copilot premium requests',
        'ai.provider.codex.description': 'OpenAI coding assistant (ChatGPT Codex)',
        'ai.provider.claudeCode.description': 'Anthropic CLI coding assistant',
        'ai.usage.used': 'Used',
        'ai.usage.limit': 'Limit',
        'ai.usage.remaining': 'Remaining',
        'ai.usage.resetDate': 'Reset date',
        'ai.usage.estimatedCost': 'Estimated cost',
        'ai.usage.lastSync': 'Last sync',
        'ai.usage.noData': 'No data — sync to see usage',
        'ai.usage.notConfigured': 'Configure your API key to get started',
        'ai.provider.openai.description': 'Only available for OpenAI business accounts',
        'ai.configModal.monthlyBudget': 'Monthly budget (USD)',
        'ai.configModal.monthlyBudgetPlaceholder': 'e.g. 10',
        'ai.configModal.monthlyBudgetHint': 'ForgeOS calculates usage % by comparing real costs against this limit',
        'ai.usage.currentCost': 'Current cost',
        'ai.usage.monthlyBudget': 'Budget',
        'ai.usage.totalTokens': 'Tokens',
        // Notifications
        'notifications.title': 'Notifications',
        'notifications.empty': 'All caught up — no new notifications.',
        'notifications.markAllRead': 'Mark all as read',
        'notifications.loading': 'Loading notifications…',
        'notifications.viewOnGitHub': 'View on GitHub',
    },
}
