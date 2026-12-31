import { getSettings } from "@/lib/settings";
import { SettingsForm } from "./settings-form";

export default async function SettingsAdmin() {
  const s = await getSettings();
  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Configurações</h1>
          <p>Contato, entrega, frete, descontos e banner da página inicial.</p>
        </div>
      </div>
      <SettingsForm s={s} />
    </>
  );
}
