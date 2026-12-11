import { Boxes, ClipboardList, LayoutDashboard, Mail, MessageSquare, Settings, Shapes, Users } from "lucide-react";

export type AdminSection =
  | "overview"
  | "orders"
  | "products"
  | "catalog"
  | "customers"
  | "messages"
  | "subscribers"
  | "settings";

export const NAV_GROUPS: { label: string; items: { id: AdminSection; label: string; icon: React.ElementType; description: string }[] }[] = [
  {
    label: "Store",
    items: [
      { id: "overview", label: "Overview", icon: LayoutDashboard, description: "How the store is doing at a glance" },
      { id: "orders", label: "Orders", icon: ClipboardList, description: "Fulfil orders and track payments" },
      { id: "products", label: "Products", icon: Boxes, description: "Add, edit and stock your pieces" },
      { id: "catalog", label: "Categories & collections", icon: Shapes, description: "Organise how shoppers browse" },
    ],
  },
  {
    label: "People",
    items: [
      { id: "customers", label: "Customers", icon: Users, description: "Accounts and guest buyers" },
      { id: "messages", label: "Messages", icon: MessageSquare, description: "Questions from the contact page" },
      { id: "subscribers", label: "Subscribers", icon: Mail, description: "Newsletter sign-ups" },
    ],
  },
  {
    label: "System",
    items: [{ id: "settings", label: "Settings", icon: Settings, description: "Store details, shipping, promos and security" }],
  },
];

export const ALL_SECTIONS = NAV_GROUPS.flatMap((g) => g.items);
