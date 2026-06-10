import Link from "next/link";
import { PageFrame } from "@/components/dashboard/page-frame";
import { DEFAULT_TEMPLATE } from "@/lib/audit/seed-data";

const forms = [
  {
    id: DEFAULT_TEMPLATE.id,
    name: DEFAULT_TEMPLATE.name,
    description: DEFAULT_TEMPLATE.description ?? DEFAULT_TEMPLATE.name,
    href: "/forms/audit",
    type: DEFAULT_TEMPLATE.type,
  },
];

export default function FormsPage() {
  return (
    <PageFrame
      title="Forms"
      description="Select an audit template to begin scoring"
    >
      <div className="forms-picker">
        {forms.map((form) => (
          <Link key={form.id} href={form.href} className="forms-picker__item">
            <div className="forms-picker__main">
              <span className="forms-picker__name">{form.name}</span>
              <span className="forms-picker__type">{form.type}</span>
            </div>
            <p className="forms-picker__desc">{form.description}</p>
          </Link>
        ))}
      </div>
    </PageFrame>
  );
}
