import { Attribution } from "@/components/features/attribution";
import { BackupPanel } from "@/components/features/backup-panel";
import { SettingsForm } from "@/components/features/settings-form";
import { SystemCheck } from "@/components/features/system-check";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <SettingsForm />
      <BackupPanel />
      <SystemCheck />
      <Attribution />
    </div>
  );
}
