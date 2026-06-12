import { PageFrame } from "@/components/dashboard/page-frame";
import { DataImportPanel } from "@/components/import/data-import-panel";

export default function ImportPage() {
  return (
    <PageFrame
      title="Import"
      description="Upload audit history from CSV, Excel, or JSON (preview only)"
    >
      <DataImportPanel />
    </PageFrame>
  );
}
