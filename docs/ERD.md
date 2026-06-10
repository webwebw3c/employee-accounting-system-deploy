# ER-диаграмма (Mermaid)

```mermaid
erDiagram
  roles ||--o{ users : "assigns"
  departments ||--o{ employees : "contains"
  positions ||--o{ employees : "assigns"
  employee_statuses ||--o{ employees : "status"
  schedules ||--o{ employees : "schedule"

  employees ||--o{ employment_history : "history"
  users ||--o{ employment_history : "changed_by"
  departments ||--o{ employment_history : "from/to"
  positions ||--o{ employment_history : "from/to"
  employee_statuses ||--o{ employment_history : "from/to"

  absence_types ||--o{ vacations : "type"
  employees ||--o{ vacations : "has"
  users ||--o{ vacations : "approved_by"

  users ||--o{ audit_logs : "actor"
  users ||--o{ reports_meta : "generated_by"
```
