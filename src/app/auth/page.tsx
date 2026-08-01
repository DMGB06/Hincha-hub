import { redirect } from "next/navigation";

/** Compatibilidad: la ruta /auth apunta al flujo de perfil local. */
export default function AuthPage() {
  redirect("/perfil/activar");
}
