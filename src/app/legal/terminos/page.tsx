import { LegalSection, LegalShell } from "@/components/legal/LegalShell";

export const metadata = {
  title: "Términos — HINCHA HUB",
  description: "Términos de servicio de HINCHA HUB.",
};

export default function TermsPage() {
  const updated = "31 de julio de 2026";

  return (
    <LegalShell title="Términos de servicio">
      <p className="text-xs text-[var(--hh-muted)]">Última actualización: {updated}</p>

      <LegalSection id="aceptacion" title="1. Aceptación">
        <p className="text-[var(--hh-text)]">
          Al usar HINCHA HUB aceptás estos términos y la{" "}
          <a
            href="/legal/privacidad"
            className="text-[var(--hh-warm)] underline-offset-2 hover:underline"
          >
            Política de privacidad
          </a>
          . Si no estás de acuerdo, no uses el servicio.
        </p>
      </LegalSection>

      <LegalSection id="servicio" title="2. El servicio">
        <p>
          HINCHA HUB es un juego web de entretenimiento hecho por fans, sin
          afiliación a FIFA ni clubes. Se ofrece “tal cual”, pudiendo cambiar o
          interrumpirse.
        </p>
      </LegalSection>

      <LegalSection id="edad" title="3. Edad">
        <p>
          Debés tener al menos <strong className="text-[var(--hh-text)]">14 años</strong>.
          Al crear cuenta confirmás que cumplís ese requisito.
        </p>
      </LegalSection>

      <LegalSection id="cuenta" title="4. Cuenta y sesión">
        <ul className="list-disc space-y-1 pl-5">
          <li>Podés jugar como invitado o con usuario/contraseña.</li>
          <li>No pedimos email: si perdés la contraseña, no hay recuperación.</li>
          <li>Sos responsable de la actividad hecha con tu sesión o cuenta.</li>
          <li>
            Podés borrar tu cuenta desde el perfil; el alias público se
            anonimiza.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="uso" title="5. Uso aceptable">
        <p>No está permitido:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Abusar, saturar o atacar el servicio (DoS, scrapeo masivo, etc.).</li>
          <li>Hacer trampas, multi-cuenta abusiva o spoilear roles en mala fe.</li>
          <li>Usar nicks ofensivos, ilegales o que suplanten a terceros.</li>
          <li>Intentar acceder a datos o sistemas ajenos.</li>
          <li>Usar el servicio para fines ilegales.</li>
        </ul>
      </LegalSection>

      <LegalSection id="moderacion" title="6. Moderación y bloqueo">
        <p>
          El operador puede suspender, limitar o eliminar cuentas, sesiones o
          contenido (nicks, salas) que violen estos términos o pongan en riesgo
          el servicio u otros usuarios, sin obligación de aviso previo en casos
          graves.
        </p>
      </LegalSection>

      <LegalSection id="ip" title="7. Propiedad intelectual">
        <p>
          La marca HINCHA HUB, el código y el diseño del servicio pertenecen a
          sus titulares. El contenido de trivia es editorial; no se otorgan
          derechos sobre marcas de terceros mencionadas.
        </p>
      </LegalSection>

      <LegalSection id="responsabilidad" title="8. Limitación de responsabilidad">
        <p>
          En la máxima medida permitida por la ley aplicable, el servicio se
          ofrece sin garantías de disponibilidad continua ni de resultados. No
          somos responsables de daños indirectos, pérdida de datos de sesión o
          interrupciones fuera de nuestro control razonable.
        </p>
      </LegalSection>
    </LegalShell>
  );
}
