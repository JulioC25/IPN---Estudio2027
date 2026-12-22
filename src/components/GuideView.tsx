import { ExternalLink, FileText } from 'lucide-react';
import {
  ADJUSTMENT_RULES,
  ADMIN_MILESTONES,
  GUIDE_PAGE_MAP_NOTES,
  PDF_PLAN_URL,
  SPACED_REPETITION_STEPS,
  STUDY_AREAS,
} from '../data/planData';
import { type AdminMilestoneState } from '../types/study';

interface GuideViewProps {
  adminMilestones: Record<string, AdminMilestoneState>;
  isSignedIn: boolean;
  onToggleMilestone: (milestoneId: string) => Promise<void>;
  onOpenArea: (areaId: string) => void;
  onRequireSignIn: () => void;
}

export function GuideView({
  adminMilestones,
  isSignedIn,
  onToggleMilestone,
  onOpenArea,
  onRequireSignIn,
}: GuideViewProps) {
  const doneCount = ADMIN_MILESTONES.filter((m) => adminMilestones[m.id]?.done).length;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Encabezado y enlace al PDF fuente */}
      <section className="bg-white border border-[#E2E6EC] rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#647084]">
            Documento base verificado · 20-dic-2026
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1A1F2B]">
            Guía, hitos administrativos y reglas
          </h1>
          <p className="text-sm text-[#4E5869] max-w-[65ch]">
            Consulta las páginas exactas de tu Guía de Estudio IPN 2026 (158 imágenes), los trámites clave de convocatoria y las reglas de repaso espaciado y ajuste.
          </p>
        </div>
        <a
          href={PDF_PLAN_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#6C1D45] hover:bg-[#541536] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <FileText className="w-4 h-4" aria-hidden="true" />
          Abrir PDF original
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </section>

      {/* Checklist de Hitos Administrativos (Sección 9) */}
      <section className="bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-[#1A1F2B]">
              Hitos administrativos (fuera del plan académico)
            </h2>
            <p className="text-xs text-[#647084] mt-0.5">
              Trámites críticos de admision.ipn.mx y requisitos para el examen en línea.
            </p>
          </div>
          <span className="font-mono tabular-nums text-xs text-[#4E5869]">
            {doneCount}/{ADMIN_MILESTONES.length} listos
          </span>
        </div>

        <div className="divide-y divide-[#E2E6EC] border border-[#E2E6EC] rounded-lg">
          {ADMIN_MILESTONES.map((item) => {
            const done = Boolean(adminMilestones[item.id]?.done);
            return (
              <label
                key={item.id}
                className={`flex items-start gap-3 p-4 cursor-pointer transition-colors ${
                  done ? 'bg-[#EBF7F5]/60' : 'hover:bg-[#F7F8FA]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={done}
                  onChange={() => {
                    if (!isSignedIn) {
                      onRequireSignIn();
                      return;
                    }
                    onToggleMilestone(item.id);
                  }}
                  className="mt-0.5 w-4 h-4 accent-[#0F766E] rounded cursor-pointer"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-xs font-mono font-medium text-[#6C1D45]">
                      {item.when}
                    </span>
                    <span
                      className={`text-sm font-semibold ${
                        done ? 'text-[#0F766E] line-through' : 'text-[#1A1F2B]'
                      }`}
                    >
                      {item.what}
                    </span>
                  </div>
                  <p className="text-xs text-[#4E5869] mt-1 leading-relaxed">{item.note}</p>
                </div>
              </label>
            );
          })}
        </div>
      </section>

      {/* Sistema de repasos espaciados + Reglas de ajuste */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-semibold text-[#1A1F2B]">
            Sistema de repasos espaciados (Sección 7)
          </h2>
          <ol className="divide-y divide-[#E2E6EC]">
            {SPACED_REPETITION_STEPS.map((step) => (
              <li key={step.day} className="py-3 flex gap-4">
                <span className="font-mono text-xs font-semibold text-[#1D5B9E] w-16 shrink-0 pt-0.5">
                  {step.day}
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#1A1F2B]">{step.title}</p>
                  <p className="text-xs text-[#4E5869] mt-0.5 leading-relaxed">
                    {step.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-semibold text-[#1A1F2B]">
            Reglas de ajuste y mantenimiento (Sección 11)
          </h2>
          <ul className="divide-y divide-[#E2E6EC]">
            {ADJUSTMENT_RULES.map((r) => (
              <li key={r.title} className="py-3">
                <p className="text-sm font-semibold text-[#1A1F2B]">{r.title}</p>
                <p className="text-xs text-[#4E5869] mt-0.5 leading-relaxed">{r.rule}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Mapa de páginas de la Guía 2026 */}
      <section className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
        <div className="p-6 border-b border-[#E2E6EC]">
          <h2 className="text-lg font-semibold text-[#1A1F2B]">
            Mapa de páginas de la Guía IPN 2026 (PDF de 158 imágenes)
          </h2>
          <p className="text-xs text-[#647084] mt-0.5">
            Cada página es doble. Los conteos de reactivos de Matemáticas son aproximados (por OCR); los demás se verificaron en las claves RC.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="bg-[#F7F8FA] border-b border-[#E2E6EC] text-xs font-semibold text-[#4E5869]">
                <th className="py-2.5 px-4">ID</th>
                <th className="py-2.5 px-3">Área</th>
                <th className="py-2.5 px-3 text-right">Temario (lista)</th>
                <th className="py-2.5 px-3 text-right">Ejercicios y claves (RC)</th>
                <th className="py-2.5 px-3 text-right">Reactivos</th>
                <th className="py-2.5 px-4 text-right">Horas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E6EC] text-sm">
              {STUDY_AREAS.map((a) => (
                <tr
                  key={a.id}
                  onClick={() => onOpenArea(a.id)}
                  className="hover:bg-[#F7F8FA] cursor-pointer transition-colors"
                >
                  <td className="py-2.5 px-4 font-mono text-xs font-semibold text-[#6C1D45]">
                    {a.id}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-[#1A1F2B]">{a.name}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-xs text-right text-[#4E5869]">
                    p. {a.temarioPage}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-xs text-right text-[#4E5869]">
                    pp. {a.rcPages}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-xs text-right text-[#4E5869]">
                    {a.estimatedItems}
                  </td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-xs text-right text-[#1A1F2B]">
                    {a.hours} h
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-6 border-t border-[#E2E6EC] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 bg-[#F7F8FA]/60">
          {GUIDE_PAGE_MAP_NOTES.map((n) => (
            <div key={n.label}>
              <p className="text-xs font-mono font-semibold text-[#6C1D45]">{n.pages}</p>
              <p className="text-sm font-semibold text-[#1A1F2B] mt-0.5">{n.label}</p>
              <p className="text-xs text-[#4E5869] mt-0.5 leading-relaxed">{n.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
