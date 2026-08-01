import { LegalSection, LegalShell } from "@/components/legal/LegalShell";

export const metadata = {
  title: "Privacidad — HINCHA HUB",
  description: "Política de privacidad de HINCHA HUB (RGPD).",
};

export default function PrivacyPage() {
  const updated = "31 de julio de 2026";

  return (
    <LegalShell title="Política de privacidad">
      <p className="text-xs text-[var(--hh-muted)]">Última actualización: {updated}</p>

      <LegalSection id="responsable" title="1. Responsable">
        <p className="text-[var(--hh-text)]">
          HINCHA HUB es un proyecto hecho por fans, con fines de
          entretenimiento. El responsable del tratamiento es quien opera el
          sitio. Como no pedimos email ni datos de contacto, la gestión de tus
          datos se hace directamente desde tu cuenta (ver sección 7).
        </p>
      </LegalSection>

      <LegalSection id="datos" title="2. Qué datos tratamos">
        <p className="text-[var(--hh-text)]">
          <strong>No recopilamos email, teléfono ni nombre real.</strong>
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Identificador técnico de sesión (guest) en cookie firmada.</li>
          <li>Nick opcional de invitado y nick en mesas.</li>
          <li>
            Si creás cuenta: alias (usuario), hash de contraseña y avatar
            genérico.
          </li>
          <li>Puntuaciones, partidas e historial de juego.</li>
          <li>
            IP de forma efímera solo en memoria para rate-limit (no se guarda en
            base de datos).
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="finalidad" title="3. Finalidad y base legal">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Prestar el juego (sesión, mesas, rankings): ejecución del servicio /
            interés legítimo de funcionamiento.
          </li>
          <li>
            Seguridad (anti-abuso, rate limits): interés legítimo de proteger el
            servicio.
          </li>
          <li>
            Cuenta con usuario/contraseña: ejecución del contrato de uso al
            aceptarlo.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="cookies" title="4. Cookies y rastreadores">
        <p>
          Usamos únicamente la cookie técnica esencial{" "}
          <code className="text-[var(--hh-text)]">hh_guest</code> para mantener
          la sesión.{" "}
          <strong className="text-[var(--hh-text)]">
            No cargamos Google Analytics ni otros rastreadores de publicidad.
          </strong>{" "}
          Detalle en la{" "}
          <a href="/legal/cookies" className="text-[var(--hh-warm)] underline-offset-2 hover:underline">
            Política de cookies
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection id="encargados" title="5. Encargados / infraestructura">
        <p>
          Los datos se procesan con proveedores de hosting y base de datos
          (p. ej. Vercel, Supabase, PartyKit) como encargados o subencargados
          necesarios para operar el servicio. Pueden implicar transferencias
          internacionales con salvaguardas del proveedor.
        </p>
      </LegalSection>

      <LegalSection id="retencion" title="6. Conservación">
        <ul className="list-disc space-y-1 pl-5">
          <li>Cookie de sesión: hasta 30 días o hasta borrarla.</li>
          <li>
            Cuenta: mientras exista; al borrarla se anonimiza el alias público y
            se invalida el acceso.
          </li>
          <li>
            Guests inactivos pueden depurarse por mantenimiento (p. ej. sin
            perfil activo tras periodo de inactividad).
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="derechos" title="7. Tus derechos (RGPD)">
        <p>
          Tenés derecho de acceso, rectificación, supresión, limitación,
          oposición y portabilidad cuando aplique. Como el único dato que te
          identifica es tu alias, podés ejercerlos vos mismo desde{" "}
          <a href="/perfil" className="text-[var(--hh-warm)] underline-offset-2 hover:underline">
            Mi perfil
          </a>
          : al borrar tu cuenta se anonimiza el alias público y se invalida el
          acceso.
        </p>
        <p>
          También tenés derecho a reclamar ante la autoridad de protección de
          datos de tu país (en España, la AEPD).
        </p>
      </LegalSection>

      <LegalSection id="menores" title="8. Menores">
        <p>
          El servicio está pensado para <strong className="text-[var(--hh-text)]">mayores de 14 años</strong>.
          Si tenés menos, no lo uses.
        </p>
      </LegalSection>

      <LegalSection id="seguridad" title="9. Seguridad">
        <p>
          Aplicamos medidas técnicas razonables: cookies HttpOnly, contraseñas
          guardadas como hash, control de acceso en el servidor y acceso a base
          de datos cerrado por defecto. Ningún sistema es invulnerable, pero la
          poca información que guardamos limita mucho el impacto de cualquier
          incidente.
        </p>
      </LegalSection>
    </LegalShell>
  );
}
