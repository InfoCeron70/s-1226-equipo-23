import { BookOpen, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { RoleBadge } from '../../components/ui';
import { useAppStore } from '../../store/useAppStore';

export function AdminView() {
  const currentUser = useAppStore((state) => state.currentUser);

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-violet-500/40 bg-violet-500/15 text-violet-300 shadow-[0_0_16px_rgb(168_85_247_/_0.2)]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
              Panel de Administración
            </h1>
            <p className="text-sm text-zinc-300 sm:text-base">
              Área reservada para gestión de tutoriales y moderación de la comunidad
            </p>
          </div>
        </div>

        <RoleBadge role={currentUser.role} />
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <article className="daw-panel space-y-3 p-5">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-cyan-400" />
            <h2 className="text-base font-semibold text-zinc-100">
              Gestión de Tutoriales
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-zinc-300">
            Estructura lista para crear, editar y publicar lecciones de live coding musical cuando el backend exponga los endpoints administrativos.
          </p>
          <Link
            to="/tutorials"
            className="inline-flex items-center text-sm font-semibold text-cyan-300 hover:text-cyan-200"
          >
            Ir a Tutoriales →
          </Link>
        </article>

        <article className="daw-panel space-y-3 p-5">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-violet-400" />
            <h2 className="text-base font-semibold text-zinc-100">
              Moderación de Comunidad
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-zinc-300">
            Como administrador tienes permisos habilitados para editar o eliminar cualquier proyecto publicado en Code Jams.
          </p>
          <Link
            to="/community"
            className="inline-flex items-center text-sm font-semibold text-violet-300 hover:text-violet-200"
          >
            Moderar Comunidad →
          </Link>
        </article>
      </div>
    </section>
  );
}
