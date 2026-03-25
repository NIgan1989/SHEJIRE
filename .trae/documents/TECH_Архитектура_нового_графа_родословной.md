## 1.Architecture design
```mermaid
graph TD
  A["Пользователь в браузере"] --> B["React (Vite) UI"]
  B --> C["Модуль построения графа (nodes/edges)"]
  C --> D["Модуль рендера/интеракций (D3 + SVG)"]
  B --> E["Supabase SDK"]
  E --> F["Supabase (Auth + Postgres)"]

  subgraph "Frontend Layer"
    B
    C
    D
    E
  end

  subgraph "Service Layer (Provided by Supabase)"
    F
  end
```

## 2.Technology Description
- Frontend: React@19 + TypeScript + vite@6 + tailwindcss@4
- Визуализация: d3@7 (layout/zoom/selection), SVG
- Backend: Supabase (Auth + Postgres) через @supabase/supabase-js

## 3.Route definitions
| Route | Purpose |
|-------|---------|
| /tree | Главная страница: интерактивное дерево с зум/пан/выбором и правилами 7 предков/общих предков |
| /person/:id | (Опционально) отдельная страница профиля персоны, если карточку нельзя уместить в сайд-панель |

## 6.Data model(if applicable)
### 6.1 Data model definition
Минимальная модель для поддержки устойчивого объединения «общих предков» и детерминированного рендера графа:
- `persons`: реальные персоны (в т.ч. пользователь) — стабильный `person_id`.
- `ancestor_refs`: справочник предков для объединения (если нет полноценной генеалогической базы): `scope_id` (например, clan/tree), `generation` (1..7), `display_name`, `normalized_name`.
- `person_ancestors`: привязка персоны к предкам на каждом поколении: `person_id`, `generation`, (`ancestor_ref_id` или сырой `raw_name`).

Ключевое правило объединения общих предков:
- если есть `ancestor_ref_id` — объединять по нему;
- иначе объединять по `scope_id + generation + normalized_name`.

### 6.2 Data Definition Language
persons
```
CREATE TABLE persons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_persons_scope_id ON persons(scope_id);
```

ancestor_refs
```
CREATE TABLE ancestor_refs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope_id TEXT NOT NULL,
  generation INT NOT NULL CHECK (generation BETWEEN 1 AND 7),
  display_name TEXT NOT NULL,
  normalized_name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_ancestor_refs_key ON ancestor_refs(scope_id, generation, normalized_name);
```

person_ancestors
```
CREATE TABLE person_ancestors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope_id TEXT NOT NULL,
  person_id UUID NOT NULL,
  generation INT NOT NULL CHECK (generation BETWEEN 1 AND 7),
  ancestor_ref_id UUID NULL,
  raw_name TEXT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_person_ancestors_person ON person_ancestors(person_id);
CREATE INDEX idx_person_ancestors_lookup ON person_ancestors(scope_id, generation);
```

Права (минимально):
```
GRANT SELECT ON persons TO anon;
GRANT SELECT ON ancestor_refs TO anon;
GRANT SELECT ON person_ancestors TO anon;

GRANT ALL PRIVILEGES ON persons TO authenticated;
GRANT ALL PRIVILEGES ON ancestor_refs TO authenticated;
GRANT ALL PRIVILEGES ON person_ancestors TO authenticated;
```

### Внутренние типы (TypeScript)
```ts
export type GraphNodeKind = 'me' | 'person' | 'ancestor' | 'common_ancestor' | 'placeholder';

export type GraphNode = {
  id: string;
  kind: GraphNodeKind;
  label: string;
  scopeId: string;
  generation?: number; // 1..7
  personId?: string;
  ancestorRefId?: string;
  isPossibleDuplicate?: boolean;
  sharedDescendantCount?: number;
};

export type GraphEdgeKind = 'lineage' | 'link_to_person';

export type GraphEdge = {
  id: string;
  kind: GraphEdgeKind;
  source: string; // nodeId
  target: string; // nodeId
};
```
