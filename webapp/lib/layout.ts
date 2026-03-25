export type LayoutSlot = "left" | "right" | "bottom";

export type WidgetId = "leftSidebar" | "rightSidebar";

export const WIDGET_IDS: WidgetId[] = ["leftSidebar", "rightSidebar"];

export type WidgetLayout = {
  slot: LayoutSlot;
  order: number;
  visible: boolean;
};

export type LayoutConfig = Record<WidgetId, WidgetLayout>;

export const WIDGET_LABELS: Record<WidgetId, string> = {
  leftSidebar: "Painel Workspace",
  rightSidebar: "Painel Utilitarios",
};

export const DEFAULT_LAYOUT_CONFIG: LayoutConfig = {
  leftSidebar: { slot: "left", order: 1, visible: true },
  rightSidebar: { slot: "right", order: 1, visible: true },
};
