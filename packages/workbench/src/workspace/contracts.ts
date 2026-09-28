import type { Dispatch, ReactNode, SetStateAction } from "react";
import type { ExecutionPlan } from "../../../contracts/src/execution";
import type { HoneypointCatalogItem } from "../../../contracts/src/network";
import type { Job } from "../task/state/taskModel";
import type { Asset, Page, Snapshot, Edge, Geometry } from "../types";
export type GraphDecorations = {
  markers: { host: string }[];
  activeCount?: number;
  previewHost?: string;
  recommendations: string[];
  eligible: string[];
  acceptedDropTypes: string[];
};
export const emptyDecorations: GraphDecorations = {
  markers: [],
  recommendations: [],
  eligible: [],
  acceptedDropTypes: [],
};
export type WorkspaceContext = {
  taskId: string;
  isDeploymentTask: boolean;
  sourceTitle?: string;
  page: Page;
  topology: {
    snapshot: Snapshot;
    selected: string;
    setSelected: Dispatch<SetStateAction<string>>;
    edge: Edge | null;
    setEdge: Dispatch<SetStateAction<Edge | null>>;
    count: number;
    scanning: boolean;
    startScan: () => void;
    observed: boolean;
    layoutMode: string;
    setLayoutMode: Dispatch<SetStateAction<string>>;
    filter: string;
    setFilter: Dispatch<SetStateAction<string>>;
    geometry: Geometry;
  };
  current: Asset;
  graphView: string;
  setGraphView: Dispatch<SetStateAction<string>>;
  displayedSnapshot: Snapshot;
  job: Job;
  plan: ExecutionPlan;
  sourceLabel: string;
  graphFooter: string;
  notify: (text: string) => void;
  navigate: (page: Page) => void;
  openDetails: () => void;
  ask: (text: string) => void;
  catalog: HoneypointCatalogItem[];
  setCatalog: Dispatch<SetStateAction<HoneypointCatalogItem[]>>;
  openWarehouse: () => void;
};
export type AssistantAction = {
  id: string;
  matches: (text: string) => boolean;
  run: (text: string) => string;
};
export type WorkspaceModule = {
  id: Page;
  title: string;
  eyebrow: string;
  summary: string;
  inspectorTitle: string;
  detailLabel: string;
  footer: string;
  footerHint: string;
  sidebar?: ReactNode;
  heading: ReactNode;
  workspace: ReactNode;
  inspector: ReactNode;
  modeLabel?: string;
  showJobPanel?: boolean;
  showTaskProgress?: boolean;
  showInspector?: boolean;
  inspectorTabs?: { id: string; label: string }[];
  workspaceTabs?: { id: string; label: string; selected: boolean; onSelect: () => void }[];
  taskStatus?: string;
  warehouse?: ReactNode;
  rightView: string;
  setRightView: (view: string) => void;
  assistant: {
    label: string;
    suggestions: string[];
    context: unknown;
    reply: () => string;
    actions: AssistantAction[];
  };
  commands?: Record<string, (payload: string) => void>;
  decorations?: GraphDecorations;
  reportSections?: string[];
  onDeactivate?: () => void;
  onActivate?: () => void;
  onDatasetReplaced?: (snapshot: Snapshot) => void;
};
