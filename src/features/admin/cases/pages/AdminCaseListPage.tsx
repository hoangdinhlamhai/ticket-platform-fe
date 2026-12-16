import { useMemo, useState } from "react";
import { filterAdminCases } from "../../helpers/filter-admin-records.ts";
import {
  adminStatusLabel as statusLabel,
  adminStatusTone as tone,
} from "../../helpers/admin-display.ts";
import type { AdminWorkspaceController } from "../../hooks/admin-workspace-controller.ts";
import type { AdminCaseSubjectType } from "../../types/admin-records.ts";
import { AdminDataTable } from "../../components/AdminDataTable.tsx";
import {
  AdminFilterToolbar,
  AdminPageHeader,
  AdminStatusBadge,
} from "../../components/AdminCommon.tsx";

const caseStatusOptions = [
  "open",
  "investigating",
  "waiting_for_information",
  "resolved",
  "dismissed",
].map((value) => ({ value, label: statusLabel(value) }));
import { AdminSelect } from "../../components/AdminSelect.tsx";

export function AdminCaseListPage({
  controller,
  navigate,
}: {
  readonly controller: AdminWorkspaceController;
  readonly navigate: (path: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [severity, setSeverity] = useState("");
  const [subjectType, setSubjectType] = useState("");
  const cases = useMemo(
    () =>
      filterAdminCases(controller.workspace.cases, {
        query,
        statuses: status ? [status] : [],
        severities: severity ? [severity] : [],
        subjectTypes: subjectType ? [subjectType as AdminCaseSubjectType] : [],
      }),
    [controller.workspace.cases, query, severity, status, subjectType],
  );
  const subjectTypes: readonly AdminCaseSubjectType[] = [
    "event",
    "organizer",
    "user",
    "order",
    "ticket",
    "refund",
    "payout",
  ];
  return (
    <div className="grid gap-6">
      <AdminPageHeader eyebrow="KIỂM DUYỆT" title="Báo cáo & vụ việc">
        Quản lý hàng đợi chung cho sự kiện, tài khoản và giao dịch.
      </AdminPageHeader>
      <AdminFilterToolbar
        query={query}
        status={status}
        statusOptions={caseStatusOptions}
        resultCount={cases.length}
        onQueryChange={setQuery}
        onStatusChange={setStatus}
      />
      <div className="grid gap-3 rounded-lg border border-line bg-surface p-4 sm:grid-cols-2">
        <AdminSelect
          label="Mức độ"
          value={severity}
          onChange={setSeverity}
          values={[
            { value: "", label: "Tất cả mức độ" },
            ...["low", "medium", "high", "critical"].map((value) => ({
              value,
              label: statusLabel(value),
            })),
          ]}
        />
        <AdminSelect
          label="Loại đối tượng"
          value={subjectType}
          onChange={setSubjectType}
          values={[
            { value: "", label: "Tất cả đối tượng" },
            ...subjectTypes.map((value) => ({ value, label: value })),
          ]}
        />
      </div>
      <AdminDataTable
        label="Danh sách vụ việc"
        headers={["Tóm tắt", "Đối tượng", "Mức độ", "Trạng thái"]}
        rows={cases.map((item) => ({
          key: item.id,
          cells: [
            item.summary,
            item.subjectType,
            <AdminStatusBadge
              key="severity"
              label={statusLabel(item.severity)}
              tone={tone(item.severity)}
            />,
            <AdminStatusBadge
              key="status"
              label={statusLabel(item.status)}
              tone={tone(item.status)}
            />,
          ],
          onOpen: () => navigate(`/admin/cases/${encodeURIComponent(item.id)}`),
        }))}
      />
    </div>
  );
}
