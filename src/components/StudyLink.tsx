import { forwardRef, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { FEATURES } from "@/lib/features";
import { openQuickLog } from "@/lib/quick-log";

type Props = { skill?: string | null | undefined; topic?: string | null | undefined; className?: string | undefined; title?: string | undefined; children: ReactNode };

/**
 * Ação "estudar esta matéria/tópico".
 * Com a Arena ligada, abre a Arena no tópico; com ela escondida, abre o registro de estudo.
 */
export const StudyLink = forwardRef<HTMLAnchorElement & HTMLButtonElement, Props>(function StudyLink({ skill, topic, className, title, children, ...rest }, ref) {
  if (FEATURES.arena) {
    const search = { ...(skill ? { skill } : {}), ...(topic ? { topic } : {}) };
    return <Link ref={ref} to="/arena" search={search} className={className} title={title} {...rest}>{children}</Link>;
  }
  return <button ref={ref} type="button" onClick={openQuickLog} className={className} title={title} {...rest}>{children}</button>;
});

/** Texto do botão de estudo conforme a Arena esteja ligada ou não. */
export const studyLabel = (arena: string, log = "Registrar estudo") => (FEATURES.arena ? arena : log);
