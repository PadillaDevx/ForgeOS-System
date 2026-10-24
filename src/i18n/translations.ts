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
    | 'auth.copyCode'
    | 'auth.copied'
    | 'auth.cancel'
    | 'auth.error'
    | 'auth.retry'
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
    | 'nav.about'
    // About
    | 'about.title'
    | 'about.tagline'
    | 'about.version'
    | 'about.builtBy'
    | 'about.checkUpdates'
    | 'about.checking'
    | 'about.available'
    | 'about.downloading'
    | 'about.downloaded'
    | 'about.upToDate'
    | 'about.errorCheck'
    | 'about.devNotice'
    | 'about.restartNow'
    | 'about.openRepo'
    // Repos
    | 'repos.title'
    | 'repos.search'
    | 'repos.empty'
    | 'repos.loading'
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
    | 'common.close'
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
    | 'projects.tabs.notes'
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
    | 'ai.provider.codex.description'
    | 'ai.provider.claude.description'
    | 'ai.provider.chatgpt.description'
    | 'ai.provider.gemini.description'
    | 'ai.configModal.inferredInfo'
    | 'ai.configModal.keySourceHint'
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
    | 'ai.usage.session5h'
    | 'ai.usage.weekly'
    | 'ai.usage.resetsIn'
    | 'ai.usage.totalQuota'
    // AI Provider Status
    | 'ai.status.available'
    | 'ai.status.saturated'
    | 'ai.status.error'
    | 'ai.status.unverified'
    | 'ai.addApiKey'
    | 'ai.lastResponse'
    | 'ai.lastError'
    | 'ai.availableAgain'
    | 'ai.syncing'
    | 'ai.viewMore'
    | 'ai.reset'
    | 'ai.resetTooltip'
    | 'ai.spent'
    | 'ai.claude.session'
    | 'ai.claude.weekly'
    | 'ai.claude.resetsIn'
    | 'ai.claude.windowReset'
    | 'ai.claude.stale'
    | 'ai.claude.noData'
    | 'ai.claude.noDataShort'
    | 'ai.claude.apiSpend'
    | 'ai.claude.totalQuota'
    | 'ai.claude.used'
    | 'ai.claude.openShort'
    | 'ai.claude.refreshHint'
    | 'ai.of'
    | 'ai.request'
    | 'ai.requests'
    | 'ai.tokensIn'
    | 'ai.tokensOut'
    | 'ai.totalSuffix'
    | 'ai.verify'
    | 'ai.verifying'
    | 'ai.statusDetail.unknown'
    | 'ai.statusDetail.successCount'
    | 'ai.statusDetail.failureCount'
    | 'session.checklistTitle'
    | 'session.notesTitle'
    | 'session.notesMetaLine'
    | 'session.notesMetaEncoding'
    | 'session.notesMetaFormat'
    | 'metrics.idleAlertTitle'
    | 'metrics.idleAlertDescription'
    | 'metrics.repoDistribution'
    | 'metrics.productivityMap'
    | 'metrics.minutesPerDay'
    | 'metrics.productive'
    | 'metrics.minutesSeries'
    | 'history.loadError'
    | 'projects.openTab'
    | 'projects.closedTab'
    | 'projects.newGitHubProject'
    | 'projects.emptyOpen'
    | 'projects.emptyClosed'
    | 'projects.refresh'
    | 'chat.newConversation'
    | 'chat.emptyConversations'
    | 'chat.deleteConfirm'
    | 'chat.delete'
    | 'chat.relativeNow'
    | 'chat.relativeYesterday'
    | 'chat.generatePlan'
    | 'chat.generatePlanQuestion'
    | 'chat.generatePlanTooltip'
    | 'chat.cancel'
    | 'chat.inputPlaceholder'
    | 'chat.inputHintBase'
    | 'chat.inputHintSuffix'
    | 'chat.send'
    | 'chat.sendTooltip'
    | 'chat.attachFile'
    | 'chat.loadingFile'
    | 'chat.filesReady'
    | 'chat.filesWithError'
    | 'chat.fileStatusLoading'
    | 'chat.fileStatusReady'
    | 'chat.fileStatusError'
    | 'chat.fileErrorGeneric'
    | 'chat.removeFile'
    | 'chat.noReadableFiles'
    | 'chat.waitForFilesTooltip'
    | 'sidebar.tagline'
    | 'common.expand'
    | 'common.collapse'
    | 'common.workspace'
    // AI Status Detail Modal
    | 'ai.statusDetail.title'
    | 'ai.statusDetail.currentStatus'
    | 'ai.statusDetail.availableAt'
    | 'ai.statusDetail.activity'
    | 'ai.statusDetail.lastSuccess'
    | 'ai.statusDetail.lastFailure'
    | 'ai.statusDetail.never'
    | 'ai.statusDetail.requests'
    | 'ai.statusDetail.totalRequests'
    | 'ai.statusDetail.history'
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
        'auth.copyCode': 'Copiar código',
        'auth.copied': '¡Copiado!',
        'auth.cancel': 'Cancelar',
        'auth.error': 'Error de autenticación',
        'auth.retry': 'Reintentar',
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
        'nav.about': 'Acerca de',
        'about.title': 'Acerca de Forge OS',
        'about.tagline': 'Trazabilidad personal para desarrolladores',
        'about.version': 'Versión {{version}}',
        'about.builtBy': 'Desarrollado por',
        'about.checkUpdates': 'Buscar actualizaciones',
        'about.checking': 'Buscando actualizaciones…',
        'about.available': 'Actualización disponible (v{{version}}). Descargando…',
        'about.downloading': 'Descargando… {{percent}}%',
        'about.downloaded': 'v{{version}} lista. Reinicia para instalar.',
        'about.upToDate': 'Estás en la última versión.',
        'about.errorCheck': 'No se pudo comprobar: {{message}}',
        'about.devNotice': 'El auto-update solo está activo en la app empaquetada.',
        'about.restartNow': 'Reiniciar e instalar',
        'about.openRepo': 'Ver releases en GitHub',
        // Repos
        'repos.title': 'Repositorios',
        'repos.search': 'Buscar repositorios…',
        'repos.empty': 'No se encontraron repositorios',
        'repos.loading': 'Cargando repositorios…',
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
        'common.close': 'Cerrar',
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
        'projects.tabs.notes': 'Notas',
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
        'dashboard.startSession': 'Iniciar sesión',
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
        'ai.provider.codex.description': 'Asistente de programación de OpenAI',
        'ai.provider.claude.description': 'Modelo de lenguaje de Anthropic',
        'ai.provider.chatgpt.description': 'Modelo de lenguaje de OpenAI para conversación y asistencia',
        'ai.provider.gemini.description': 'Modelo de lenguaje multimodal de Google',
        'ai.configModal.inferredInfo': 'Este proveedor no requiere API key. ForgeOS actualiza su estado automáticamente cuando realizas llamadas a través de herramientas como Claude, ChatGPT o Gemini.',
        'ai.configModal.keySourceHint': 'Esta clave se obtiene en:',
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
        'ai.usage.session5h': 'Límite 5h',
        'ai.usage.weekly': 'Límite semanal',
        'ai.usage.resetsIn': 'Se reinicia en',
        'ai.usage.totalQuota': 'Cupo total',
        // AI Provider Status
        'ai.status.available': 'Disponible',
        'ai.status.saturated': 'Saturado',
        'ai.status.error': 'Error',
        'ai.status.unverified': 'Sin verificar',
        'ai.addApiKey': 'Añadir API key',
        'ai.lastResponse': 'Última respuesta',
        'ai.lastError': 'Último error',
        'ai.availableAgain': 'Disponible nuevamente',
        'ai.syncing': 'Sincronizando…',
        'ai.viewMore': 'Ver más',
        'ai.reset': 'Resetear',
        'ai.resetTooltip': 'Resetear gasto acumulado',
        'ai.spent': 'gastado',
        'ai.claude.session': 'Límite 5h',
        'ai.claude.weekly': 'Límite semanal',
        'ai.claude.resetsIn': 'Se reinicia en',
        'ai.claude.windowReset': 'Ventana reiniciada · esperando datos',
        'ai.claude.stale': 'Desactualizado',
        'ai.claude.noData': 'Sin datos de uso. Configura la status line de Claude Code (ver scripts/claude-statusline/README.md).',
        'ai.claude.noDataShort': 'Sin datos',
        'ai.claude.apiSpend': 'Gasto API (ForgeOS)',
        'ai.claude.totalQuota': 'Cupo total',
        'ai.claude.used': 'Usado',
        'ai.claude.openShort': 'Ver en claude.ai',
        'ai.claude.refreshHint': 'Claude Code envía el uso tras cada respuesta',
        'ai.of': 'de',
        'ai.request': 'solicitud',
        'ai.requests': 'solicitudes',
        'ai.tokensIn': 'entrada',
        'ai.tokensOut': 'salida',
        'ai.totalSuffix': 'total',
        'ai.verify': 'Verificar',
        'ai.verifying': 'Verificando…',
        'ai.statusDetail.unknown': 'Desconocido',
        'ai.statusDetail.successCount': 'exitosas',
        'ai.statusDetail.failureCount': 'fallidas',
        'session.checklistTitle': 'Checklist de validación técnica',
        'session.notesTitle': 'Notas rápidas de desarrollo',
        'session.notesMetaLine': 'Línea',
        'session.notesMetaEncoding': 'UTF-8',
        'session.notesMetaFormat': 'Markdown',
        'metrics.idleAlertTitle': 'Detección de tiempo improductivo',
        'metrics.idleAlertDescription': 'Revisa tus sesiones de baja intensidad para optimizar tu flujo.',
        'metrics.repoDistribution': 'Distribución por repositorio',
        'metrics.productivityMap': 'Mapa de productividad',
        'metrics.minutesPerDay': 'minutos/día',
        'metrics.productive': 'Productivo',
        'metrics.minutesSeries': 'Minutos',
        'history.loadError': 'No se pudieron cargar las sesiones',
        'projects.openTab': 'Abiertos',
        'projects.closedTab': 'Cerrados',
        'projects.newGitHubProject': 'Nuevo proyecto de GitHub',
        'projects.emptyOpen': 'Sin proyectos de GitHub abiertos',
        'projects.emptyClosed': 'Sin proyectos cerrados',
        'projects.refresh': 'Actualizar',
        'chat.newConversation': 'Nueva conversación',
        'chat.emptyConversations': 'Sin conversaciones aún',
        'chat.deleteConfirm': 'Confirmar eliminar',
        'chat.delete': 'Eliminar',
        'chat.relativeNow': 'Ahora',
        'chat.relativeYesterday': 'Ayer',
        'chat.generatePlan': 'Generar PLAN',
        'chat.generatePlanQuestion': '¿Qué IA debe sintetizar la conversación en un PLAN.md?',
        'chat.generatePlanTooltip': 'Generar PLAN a partir de la conversación',
        'chat.cancel': 'Cancelar',
        'chat.inputPlaceholder': 'Menciona una IA con @ para que responda…',
        'chat.inputHintBase': 'Escribe',
        'chat.inputHintSuffix': 'Enter para enviar, Shift+Enter para nueva línea',
        'chat.send': 'Enviar',
        'chat.sendTooltip': 'Enviar (Enter)',
        'chat.attachFile': 'Adjuntar archivo de texto',
        'chat.loadingFile': 'Cargando archivo…',
        'chat.filesReady': 'archivos listos',
        'chat.filesWithError': 'con error',
        'chat.fileStatusLoading': 'Cargando',
        'chat.fileStatusReady': 'Listo',
        'chat.fileStatusError': 'Error',
        'chat.fileErrorGeneric': 'No se pudo leer el archivo',
        'chat.removeFile': 'Quitar archivo',
        'chat.noReadableFiles': 'Ningún archivo adjunto se pudo leer. Quita los errores o adjunta otro archivo.',
        'chat.waitForFilesTooltip': 'Espera a que terminen de cargarse los archivos',
        'sidebar.tagline': 'Tu taller digital',
        'common.expand': 'Expandir',
        'common.collapse': 'Colapsar',
        'common.workspace': 'Espacio de trabajo',
        // AI Status Detail Modal
        'ai.statusDetail.title': 'Detalle',
        'ai.statusDetail.currentStatus': 'Estado actual',
        'ai.statusDetail.availableAt': 'Disponible a las',
        'ai.statusDetail.activity': 'Actividad',
        'ai.statusDetail.lastSuccess': 'Último éxito',
        'ai.statusDetail.lastFailure': 'Último fallo',
        'ai.statusDetail.never': 'Nunca',
        'ai.statusDetail.requests': 'Solicitudes totales',
        'ai.statusDetail.totalRequests': 'solicitudes',
        'ai.statusDetail.history': 'Historial reciente',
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
        'auth.copyCode': 'Copy code',
        'auth.copied': 'Copied!',
        'auth.cancel': 'Cancel',
        'auth.error': 'Authentication error',
        'auth.retry': 'Retry',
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
        'nav.about': 'About',
        'about.title': 'About Forge OS',
        'about.tagline': 'Personal traceability for developers',
        'about.version': 'Version {{version}}',
        'about.builtBy': 'Built by',
        'about.checkUpdates': 'Check for updates',
        'about.checking': 'Checking for updates…',
        'about.available': 'Update available (v{{version}}). Downloading…',
        'about.downloading': 'Downloading… {{percent}}%',
        'about.downloaded': 'v{{version}} ready. Restart to install.',
        'about.upToDate': 'You are on the latest version.',
        'about.errorCheck': 'Could not check: {{message}}',
        'about.devNotice': 'Auto-update only runs in the packaged app.',
        'about.restartNow': 'Restart and install',
        'about.openRepo': 'View releases on GitHub',
        // Repos
        'repos.title': 'Repositories',
        'repos.search': 'Search repositories…',
        'repos.empty': 'No repositories found',
        'repos.loading': 'Loading repositories…',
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
        'common.close': 'Close',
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
        'projects.tabs.notes': 'Notes',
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
        'ai.provider.codex.description': 'OpenAI coding assistant (ChatGPT Codex)',
        'ai.provider.claude.description': 'Anthropic language model',
        'ai.provider.chatgpt.description': 'OpenAI language model for conversation and assistance',
        'ai.provider.gemini.description': 'Google multimodal language model',
        'ai.configModal.inferredInfo': 'This provider does not require an API key. ForgeOS updates its status automatically when you make calls through tools like Claude, ChatGPT, or Gemini.',
        'ai.configModal.keySourceHint': 'Get this key at:',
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
        'ai.usage.session5h': '5h limit',
        'ai.usage.weekly': 'Weekly limit',
        'ai.usage.resetsIn': 'Resets in',
        'ai.usage.totalQuota': 'Total quota',
        // AI Provider Status
        'ai.status.available': 'Available',
        'ai.status.saturated': 'Saturated',
        'ai.status.error': 'Error',
        'ai.status.unverified': 'Unverified',
        'ai.addApiKey': 'Add API key',
        'ai.lastResponse': 'Last response',
        'ai.lastError': 'Last error',
        'ai.availableAgain': 'Available again',
        'ai.syncing': 'Syncing…',
        'ai.viewMore': 'View more',
        'ai.reset': 'Reset',
        'ai.resetTooltip': 'Reset accumulated spending',
        'ai.spent': 'spent',
        'ai.claude.session': 'Limit 5h',
        'ai.claude.weekly': 'Weekly limit',
        'ai.claude.resetsIn': 'Resets in',
        'ai.claude.windowReset': 'Window reset · waiting for data',
        'ai.claude.stale': 'Stale',
        'ai.claude.noData': 'No usage data yet. Set up the Claude Code status line (see scripts/claude-statusline/README.md).',
        'ai.claude.noDataShort': 'No data',
        'ai.claude.apiSpend': 'API spend (ForgeOS)',
        'ai.claude.totalQuota': 'Total quota',
        'ai.claude.used': 'Used',
        'ai.claude.openShort': 'View on claude.ai',
        'ai.claude.refreshHint': 'Claude Code sends usage after each response',
        'ai.of': 'of',
        'ai.request': 'request',
        'ai.requests': 'requests',
        'ai.tokensIn': 'in',
        'ai.tokensOut': 'out',
        'ai.totalSuffix': 'total',
        'ai.verify': 'Verify',
        'ai.verifying': 'Verifying…',
        'ai.statusDetail.unknown': 'Unknown',
        'ai.statusDetail.successCount': 'successful',
        'ai.statusDetail.failureCount': 'failed',
        'session.checklistTitle': 'Technical validation checklist',
        'session.notesTitle': 'Quick development notes',
        'session.notesMetaLine': 'Line',
        'session.notesMetaEncoding': 'UTF-8',
        'session.notesMetaFormat': 'Markdown',
        'metrics.idleAlertTitle': 'Idle time detection',
        'metrics.idleAlertDescription': 'Review your low-intensity sessions to optimize your flow.',
        'metrics.repoDistribution': 'Repository distribution',
        'metrics.productivityMap': 'Productivity map',
        'metrics.minutesPerDay': 'minutes/day',
        'metrics.productive': 'Productive',
        'metrics.minutesSeries': 'Minutes',
        'history.loadError': 'Could not load sessions',
        'projects.openTab': 'Open',
        'projects.closedTab': 'Closed',
        'projects.newGitHubProject': 'New GitHub project',
        'projects.emptyOpen': 'No open GitHub projects',
        'projects.emptyClosed': 'No closed projects',
        'projects.refresh': 'Refresh',
        'chat.newConversation': 'New conversation',
        'chat.emptyConversations': 'No conversations yet',
        'chat.deleteConfirm': 'Confirm delete',
        'chat.delete': 'Delete',
        'chat.relativeNow': 'Now',
        'chat.relativeYesterday': 'Yesterday',
        'chat.generatePlan': 'Generate PLAN',
        'chat.generatePlanQuestion': 'Which AI should synthesize the conversation into a PLAN.md?',
        'chat.generatePlanTooltip': 'Generate PLAN from the conversation',
        'chat.cancel': 'Cancel',
        'chat.inputPlaceholder': 'Mention an AI with @ so it replies…',
        'chat.inputHintBase': 'Type',
        'chat.inputHintSuffix': 'Enter to send, Shift+Enter for new line',
        'chat.send': 'Send',
        'chat.sendTooltip': 'Send (Enter)',
        'chat.attachFile': 'Attach text file',
        'chat.loadingFile': 'Loading file…',
        'chat.filesReady': 'files ready',
        'chat.filesWithError': 'with errors',
        'chat.fileStatusLoading': 'Loading',
        'chat.fileStatusReady': 'Ready',
        'chat.fileStatusError': 'Error',
        'chat.fileErrorGeneric': 'Could not read the file',
        'chat.removeFile': 'Remove file',
        'chat.noReadableFiles': 'No attached file could be read. Remove the errors or attach another file.',
        'chat.waitForFilesTooltip': 'Wait until the files finish loading',
        'sidebar.tagline': 'Your digital workshop',
        'common.expand': 'Expand',
        'common.collapse': 'Collapse',
        'common.workspace': 'Workspace',
        // AI Status Detail Modal
        'ai.statusDetail.title': 'Detail',
        'ai.statusDetail.currentStatus': 'Current status',
        'ai.statusDetail.availableAt': 'Available at',
        'ai.statusDetail.activity': 'Activity',
        'ai.statusDetail.lastSuccess': 'Last success',
        'ai.statusDetail.lastFailure': 'Last failure',
        'ai.statusDetail.never': 'Never',
        'ai.statusDetail.requests': 'Total requests',
        'ai.statusDetail.totalRequests': 'requests',
        'ai.statusDetail.history': 'Recent history',
        // Notifications
        'notifications.title': 'Notifications',
        'notifications.empty': 'All caught up — no new notifications.',
        'notifications.markAllRead': 'Mark all as read',
        'notifications.loading': 'Loading notifications…',
        'notifications.viewOnGitHub': 'View on GitHub',
    },
}
