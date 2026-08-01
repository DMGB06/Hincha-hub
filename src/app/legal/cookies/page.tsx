import { LegalSection, LegalShell } from "@/components/legal/LegalShell";

export const metadata = {
  title: "Cookies — HINCHA HUB",
  description: "Política de cookies de HINCHA HUB.",
};

export default function CookiesPage() {
  const updated = "31 de julio de 2026";

  return (
    <LegalShell title="Política de cookies">
      <p className="text-xs text-[var(--hh-muted)]">Última actualización: {updated}</p>

      <LegalSection id="resumen" title="1. Resumen">
        <p className="text-[var(--hh-text)]">
          HINCHA HUB usa <strong>una sola cookie técnica esencial</strong> para
          que el juego funcione.{" "}
          <strong>No usamos Google Analytics, píxeles publicitarios ni
          rastreadores de marketing.</strong>
        </p>
      </LegalSection>

      <LegalSection id="tabla" title="2. Cookies que usamos">
        <div className="overflow-x-auto rounded-xl border border-[var(--hh-line)]">
          <table className="w-full min-w-[28rem] text-left text-xs">
            <thead className="bg-[var(--hh-surface)] text-[var(--hh-text)]">
              <tr>
                <th className="px-3 py-2">Nombre</th>
                <th className="px-3 py-2">Tipo</th>
                <th className="px-3 py-2">Duración</th>
                <th className="px-3 py-2">Finalidad</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-[var(--hh-line)]">
                <td className="px-3 py-2 font-mono text-[var(--hh-text)]">
                  hh_guest
                </td>
                <td className="px-3 py-2">Esencial / técnica</td>
                <td className="px-3 py-2">30 días</td>
                <td className="px-3 py-2">
                  Sesión firmada (HttpOnly, Secure en producción, SameSite=Lax)
                  para jugar Solo/mesas y asociar perfil local.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </LegalSection>

      <LegalSection id="base" title="3. Base y consentimiento">
        <p>
          Las cookies estrictamente necesarias para el servicio pueden
          utilizarse sin consentimiento previo según la normativa de
          ePrivacy, siempre con información clara. Por eso mostramos un aviso
          informativo (no un CMP de publicidad).
        </p>
        <p>
          Si en el futuro se añadieran analytics o marketing,{" "}
          <strong className="text-[var(--hh-text)]">
            no se cargarán sin consentimiento previo
          </strong>
          .
        </p>
      </LegalSection>

      <LegalSection id="local" title="4. Almacenamiento local">
        <p>
          También podemos usar <code className="text-[var(--hh-text)]">sessionStorage</code>{" "}
          / <code className="text-[var(--hh-text)]">localStorage</code> del
          navegador para estado de partida o recordar que viste el aviso de
          cookies. No son cookies HTTP y no se envían a servidores de
          publicidad.
        </p>
      </LegalSection>

      <LegalSection id="gestion" title="5. Cómo gestionarlas">
        <p>
          Podés borrar cookies desde la configuración de tu navegador. Si
          eliminás <code className="text-[var(--hh-text)]">hh_guest</code>,
          perderás la sesión y el vínculo con el perfil en ese dispositivo.
        </p>
        <p>
          Para saber qué datos tratamos y por qué, mirá la{" "}
          <a
            href="/legal/privacidad"
            className="text-[var(--hh-warm)] underline-offset-2 hover:underline"
          >
            Política de privacidad
          </a>
          .
        </p>
      </LegalSection>
    </LegalShell>
  );
}
