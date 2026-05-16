/**
 * ProjectsPage.tsx
 *
 * Página de lista de proyectos — orquesta carga, filtros, modales y vista en grid/lista.
 */

import React from 'react'
import { useNavigate } from 'react-router-dom'
import { PlusIcon, FolderIcon } from 'lucide-react'
import { useTranslation } from '../../hooks/useTranslation'
import { EmptyState } from '../../components/EmptyState'
import { ProjectCard } from '../../components/ProjectCard'
import { Button } from '../../components/ui/Button'
import { Spinner } from '../../components/ui/Spinner'
import { ROUTES } from '../../constants/routes.constants'
import { ProjectListItem } from './ProjectListItem'
import { ImportGitHubModal } from './ImportGitHubModal'
import { GitHubProjectsSection } from './GitHubProjectsSection'
import { CreateProjectModal } from './CreateProjectModal'
import { DeleteProjectDialog } from './DeleteProjectDialog'
import { useProjectsList } from './useProjectsList'

/**
 * Página de lista de proyectos locales y de GitHub.
 */
export default function ProjectsPage(): React.JSX.Element {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const {
        projects, loading, creating,
        showCreateModal, setShowCreateModal,
        activeFilter, setActiveFilter,
        error, setError,
        confirmDeleteId, setConfirmDeleteId,
        viewMode, setViewMode,
        showImportModal, setShowImportModal,
        pageTab, setPageTab,
        filteredProjects, filterTabs,
        handleCreate, handleDelete, handleDeleteConfirm,
        DEFAULT_PROJECT_COLOR, DEFAULT_PROJECT_ICON,
    } = useProjectsList()

    return (
        <div className="flex h-full flex-col overflow-hidden bg-background">
            {/* Cabecera */}
            <header className="sticky top-0 z-30 flex justify-between items-center px-margin-desktop py-4 w-full bg-surface/80 backdrop-blur-md border-b border-outline-variant/10">
                <div className="flex items-center gap-3">
                    <h2 className="text-headline-md font-headline-md font-semibold text-primary">{t('projects.title')}</h2>
                    <div className="flex rounded-lg overflow-hidden border border-outline-variant/30 text-label-caps font-label-caps">
                        <button type="button" onClick={() => setPageTab('local')} className={`px-3 py-1.5 transition-colors ${pageTab === 'local' ? 'bg-primary/15 text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}>Local</button>
                        <button type="button" onClick={() => setPageTab('github')} className={`px-3 py-1.5 border-l border-outline-variant/30 transition-colors ${pageTab === 'github' ? 'bg-primary/15 text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}>GitHub</button>
                    </div>
                </div>
                {pageTab === 'local' && (
                    <div className="flex items-center gap-2">
                        <div className="flex rounded-lg overflow-hidden border border-outline-variant/30">
                            <button type="button" onClick={() => setViewMode('grid')} aria-label="Grid view" className={['px-2 py-1 transition-colors', viewMode === 'grid' ? 'bg-primary/15 text-primary' : 'text-on-surface-variant hover:text-on-surface'].join(' ')}><span className="material-symbols-outlined text-[18px]">grid_view</span></button>
                            <button type="button" onClick={() => setViewMode('list')} aria-label="List view" className={['px-2 py-1 transition-colors border-l border-outline-variant/30', viewMode === 'list' ? 'bg-primary/15 text-primary' : 'text-on-surface-variant hover:text-on-surface'].join(' ')}><span className="material-symbols-outlined text-[18px]">view_list</span></button>
                        </div>
                        <Button variant="secondary" size="sm" onClick={() => setShowImportModal(true)} className="gap-1.5"><span className="material-symbols-outlined text-[14px]">download</span>Import from GitHub</Button>
                        <Button variant="primary" size="sm" onClick={() => setShowCreateModal(true)} className="gap-1.5"><PlusIcon size={13} />{t('projects.newProject')}</Button>
                    </div>
                )}
            </header>

            {pageTab === 'github' && <GitHubProjectsSection />}

            {pageTab === 'local' && (
                <>
                    {/* Pestañas de filtro */}
                    <div className="flex gap-1 overflow-x-auto px-margin-desktop py-3 border-b border-outline-variant/10">
                        {filterTabs.map(({ key, label, count }) => {
                            const isActive = activeFilter === key
                            return (
                                <button key={key} type="button" onClick={() => setActiveFilter(key)} className={['flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-label-caps font-label-caps transition-colors focus:outline-none', isActive ? 'bg-secondary-container text-on-secondary-container' : 'text-on-surface-variant hover:text-on-surface'].join(' ')}>
                                    {label}
                                    {count > 0 && <span className={['rounded-full px-1.5 py-px text-[10px] font-medium', isActive ? 'bg-primary/20 text-primary' : 'bg-surface-container-highest text-on-surface-variant'].join(' ')}>{count}</span>}
                                </button>
                            )
                        })}
                    </div>

                    {error && (
                        <div role="alert" className="mx-margin-desktop mt-3 flex items-center gap-2 rounded-xl border border-error/30 bg-error/10 px-4 py-3">
                            <span className="material-symbols-outlined text-error text-[18px]">error_outline</span>
                            <span className="text-body-md text-error flex-1">{error}</span>
                            <button type="button" onClick={() => setError(null)} className="material-symbols-outlined text-error hover:text-on-surface transition-colors focus:outline-none" aria-label="Dismiss">close</button>
                        </div>
                    )}

                    <div className="flex-1 overflow-auto px-margin-desktop py-stack-lg">
                        {loading ? (
                            <div className="flex h-full items-center justify-center"><Spinner size="md" /></div>
                        ) : filteredProjects.length === 0 ? (
                            <EmptyState icon={<FolderIcon size={20} />} title={t('projects.empty')} subtitle={t('projects.emptyHint')} action={activeFilter === 'all' ? (<Button variant="primary" size="sm" onClick={() => setShowCreateModal(true)} className="mt-1 gap-1.5"><PlusIcon size={13} />{t('projects.newProject')}</Button>) : undefined} />
                        ) : viewMode === 'grid' ? (
                            <div className="grid gap-stack-md sm:grid-cols-2 lg:grid-cols-3">
                                {filteredProjects.map((project) => (<div key={project.id}><ProjectCard project={project} onClick={() => navigate(ROUTES.PROJECT_DETAIL.replace(':id', project.id))} onDelete={() => handleDelete(project.id)} /></div>))}
                            </div>
                        ) : (
                            <div className="flex flex-col gap-1.5">
                                {filteredProjects.map((project) => (<ProjectListItem key={project.id} project={project} onClick={() => navigate(ROUTES.PROJECT_DETAIL.replace(':id', project.id))} onDelete={() => handleDelete(project.id)} />))}
                            </div>
                        )}
                    </div>
                </>
            )}

            {showImportModal && (
                <ImportGitHubModal
                    existingRepoNames={projects.map((p) => p.repoName ?? '').filter(Boolean)}
                    onImport={(repo) => { setShowImportModal(false); void handleCreate({ name: repo.name, description: repo.description ?? '', color: DEFAULT_PROJECT_COLOR, icon: DEFAULT_PROJECT_ICON, tags: repo.language ? [repo.language] : [], repoName: repo.full_name }) }}
                    onCancel={() => setShowImportModal(false)}
                />
            )}
            {showCreateModal && <CreateProjectModal onConfirm={(input) => void handleCreate(input)} onCancel={() => setShowCreateModal(false)} creating={creating} />}
            {confirmDeleteId && <DeleteProjectDialog onConfirm={() => void handleDeleteConfirm()} onCancel={() => setConfirmDeleteId(null)} />}
        </div>
    )
}

